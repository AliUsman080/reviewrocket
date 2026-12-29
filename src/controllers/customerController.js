/**
 * ReviewRocket Customer Management & Invite Dispatch Controller
 * Supports Multi-Tenant Isolation & SuperAdmin Global View
 */

const crypto = require('crypto');
const fs = require('fs');
const { Readable } = require('stream');
const csv = require('csv-parser');
const { getDb } = require('../db/database');
const { dispatchReviewInvite } = require('../services/notificationService');
const config = require('../config');

function generateToken() {
  return crypto.randomUUID();
}

/**
 * Normalize CSV row headers so Excel exports (BOM, spacing, casing,
 * alternate column names) import reliably.
 */
function normalizeCsvRow(rawRow = {}) {
  const normalized = {};

  for (const [rawKey, rawValue] of Object.entries(rawRow)) {
    const key = String(rawKey)
      .replace(/^\uFEFF/, '')
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, '');
    const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
    normalized[key] = value;
  }

  return {
    name: normalized.name || normalized.customername || normalized.customer || '',
    phone: normalized.phone || normalized.mobile || normalized.phonenumber || '',
    email: normalized.email || normalized.emailaddress || '',
    service: normalized.service || normalized.servicerendered || normalized.servicevisit || '',
    amount: normalized.amount || normalized.amountspent || normalized.total || '',
    channel: normalized.channel || normalized.requestchannel || normalized.dispatchchannel || 'SMS'
  };
}

/**
 * List Customers for Authenticated Business or Platform SuperAdmin
 */
function getCustomers(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const filterBizId = req.query.business_id ? parseInt(req.query.business_id, 10) : null;
    const businessId = (isAdmin && !filterBizId) ? null : (filterBizId || req.user.business_id);
    const { search, status, limit = 100, offset = 0 } = req.query;
    const db = getDb();

    let query = `
      SELECT c.*, b.name as business_name, b.slug as business_slug,
             r.rating, r.routed_to, r.sentiment_label, r.created_at as reviewed_at
      FROM customers c
      LEFT JOIN businesses b ON c.business_id = b.id
      LEFT JOIN reviews_and_feedback r ON c.id = r.customer_id
      WHERE 1=1
    `;
    const params = [];

    if (businessId) {
      query += ` AND c.business_id = ?`;
      params.push(businessId);
    }

    if (search) {
      query += ` AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ? OR c.service_rendered LIKE ? OR b.name LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }

    if (status) {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY c.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const customers = db.prepare(query).all(...params);

    let countQuery = 'SELECT COUNT(*) as count FROM customers WHERE 1=1';
    const countParams = [];
    if (businessId) {
      countQuery += ' AND business_id = ?';
      countParams.push(businessId);
    }
    const totalCount = db.prepare(countQuery).get(...countParams).count;

    const baseUrl = config.getBaseUrl(req);
    res.json({
      success: true,
      total: totalCount,
      customers: customers.map(c => ({
        ...c,
        inviteUrl: `${baseUrl}/review.html?token=${c.invite_token}`
      }))
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Create Customer and Dispatch Review Invite
 */
async function createCustomer(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const db = getDb();

    let businessId = req.user.business_id;
    if (isAdmin) {
      businessId = req.body.business_id || req.user.business_id;
      if (!businessId) {
        const firstBiz = db.prepare('SELECT id FROM businesses ORDER BY id ASC LIMIT 1').get();
        businessId = firstBiz ? firstBiz.id : null;
      }
    }

    if (!businessId) {
      return res.status(400).json({ success: false, error: 'A valid business tenant must be selected' });
    }

    const { name, phone, email, service_rendered, amount_spent, request_channel = 'SMS' } = req.body;
    const token = generateToken();

    const business = db.prepare(`
      SELECT id, name, slug, custom_sms_template, custom_email_template, google_place_id, google_review_url
      FROM businesses WHERE id = ?
    `).get(businessId);

    if (!business) {
      return res.status(404).json({ success: false, error: 'Target business tenant not found' });
    }

    // Insert customer record
    const insertCust = db.prepare(`
      INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
      VALUES (?, ?, ?, ?, ?, ?, 'SENT', ?, ?)
    `);

    const result = insertCust.run(
      businessId,
      name,
      phone || null,
      email || null,
      service_rendered || 'General Visit',
      amount_spent ? parseFloat(amount_spent) : 0.0,
      token,
      request_channel
    );

    const customerId = result.lastInsertRowid;

    // Record review request
    db.prepare(`
      INSERT INTO review_requests (business_id, customer_id, token, channel, status)
      VALUES (?, ?, ?, ?, 'SENT')
    `).run(businessId, customerId, token, request_channel);

    // Record analytics event
    db.prepare(`
      INSERT INTO analytics_events (business_id, event_type, metadata)
      VALUES (?, 'INVITE_SENT', ?)
    `).run(businessId, JSON.stringify({ customerId, channel: request_channel, token }));

    // Dispatch automated notification (SMS/Email/WhatsApp)
    const inviteUrl = `${config.getBaseUrl(req)}/review.html?token=${token}`;
    const dispatchResult = await dispatchReviewInvite({
      customer: { name, phone, email, service_rendered },
      business,
      inviteUrl,
      channel: request_channel
    });

    res.status(201).json({
      success: true,
      message: `Review invite dispatched to ${name}`,
      customer: {
        id: customerId,
        name,
        service_rendered,
        inviteToken: token,
        inviteUrl,
        dispatchStatus: dispatchResult.status
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Resend Review Invite to Customer
 */
async function resendInvite(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const customerId = parseInt(req.params.id, 10);
    const db = getDb();

    let query = `
      SELECT c.*, b.name as business_name, b.custom_sms_template, b.custom_email_template, b.google_place_id
      FROM customers c
      JOIN businesses b ON c.business_id = b.id
      WHERE c.id = ?
    `;
    const params = [customerId];
    if (!isAdmin) {
      query += ` AND c.business_id = ?`;
      params.push(req.user.business_id);
    }

    const customer = db.prepare(query).get(...params);

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found or unauthorized' });
    }

    const inviteUrl = `${config.getBaseUrl(req)}/review.html?token=${customer.invite_token}`;

    const dispatchResult = await dispatchReviewInvite({
      customer,
      business: {
        name: customer.business_name,
        custom_sms_template: customer.custom_sms_template,
        custom_email_template: customer.custom_email_template,
        google_place_id: customer.google_place_id
      },
      inviteUrl,
      channel: customer.request_channel || 'SMS'
    });

    db.prepare(`
      INSERT INTO analytics_events (business_id, event_type, metadata)
      VALUES (?, 'INVITE_RESENT', ?)
    `).run(customer.business_id, JSON.stringify({ customerId: customer.id, token: customer.invite_token }));

    res.json({
      success: true,
      message: `Review invite re-dispatched to ${customer.name}`,
      dispatchResult
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete Customer Record
 */
function deleteCustomer(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const customerId = parseInt(req.params.id, 10);
    const db = getDb();

    let deleteQuery = 'DELETE FROM customers WHERE id = ?';
    const params = [customerId];
    if (!isAdmin) {
      deleteQuery += ' AND business_id = ?';
      params.push(req.user.business_id);
    }

    const result = db.prepare(deleteQuery).run(...params);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Customer record not found or unauthorized' });
    }

    res.json({ success: true, message: 'Customer record deleted successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * Batch CSV Customer Upload & Automated Invite Queue
 */
function batchUploadCsv(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const db = getDb();

    let businessId = req.user.business_id;
    if (isAdmin) {
      businessId = req.body.business_id ? parseInt(req.body.business_id, 10) : req.user.business_id;
      if (!businessId) {
        const firstBiz = db.prepare('SELECT id FROM businesses ORDER BY id ASC LIMIT 1').get();
        businessId = firstBiz ? firstBiz.id : null;
      }
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'CSV file is required' });
    }

    const baseUrl = config.getBaseUrl(req);
    const filePath = req.file.path;
    const cleanupUpload = () => {
      if (!filePath) return;
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Already removed
      }
    };

    const business = db.prepare(`SELECT * FROM businesses WHERE id = ?`).get(businessId);
    if (!business) {
      cleanupUpload();
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const results = [];
    const inputStream = req.file.buffer
      ? Readable.from(req.file.buffer)
      : fs.createReadStream(filePath);

    inputStream
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        try {
          cleanupUpload(); // Cleanup uploaded temp file

          let processed = 0;
          let failed = 0;

          const insertCust = db.prepare(`
            INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
            VALUES (?, ?, ?, ?, ?, ?, 'SENT', ?, ?)
          `);

          const insertReq = db.prepare(`
            INSERT INTO review_requests (business_id, customer_id, token, channel, status)
            VALUES (?, ?, ?, ?, 'SENT')
          `);

          const insertEvent = db.prepare(`
            INSERT INTO analytics_events (business_id, event_type, metadata)
            VALUES (?, 'INVITE_SENT', ?)
          `);

          for (const rawRow of results) {
            const row = normalizeCsvRow(rawRow);
            const name = row.name;
            if (!name) {
              failed++;
              continue;
            }

            const phone = row.phone || null;
            const email = row.email || null;
            const service = row.service || 'Service Visit';
            const amount = parseFloat(row.amount || '0') || 0.0;
            const channel = (row.channel || 'SMS').toUpperCase();
            const token = generateToken();

            const cRes = insertCust.run(businessId, name, phone, email, service, amount, token, channel);
            const customerId = cRes.lastInsertRowid;

            insertReq.run(businessId, customerId, token, channel);
            insertEvent.run(businessId, JSON.stringify({ customerId, channel, batch: true }));

            // Dispatch invite asynchronously
            const inviteUrl = `${baseUrl}/review.html?token=${token}`;
            dispatchReviewInvite({
              customer: { name, phone, email, service_rendered: service },
              business,
              inviteUrl,
              channel
            }).catch(e => console.error('Batch invite dispatch error:', e));

            processed++;
          }

          res.json({
            success: true,
            message: `Batch upload complete! Processed ${processed} customers, ${failed} skipped.`,
            processedCount: processed,
            failedCount: failed
          });
        } catch (innerErr) {
          cleanupUpload();
          next(innerErr);
        }
      })
      .on('error', (err) => {
        cleanupUpload();
        next(err);
      });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCustomers,
  createCustomer,
  resendInvite,
  deleteCustomer,
  batchUploadCsv
};
