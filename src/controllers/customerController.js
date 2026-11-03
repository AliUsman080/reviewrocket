/**
 * ReviewRocket Customer Management & Invite Dispatch Controller
 */

const crypto = require('crypto');
const fs = require('fs');
const csv = require('csv-parser');
const { getDb } = require('../db/database');
const { dispatchReviewInvite } = require('../services/notificationService');
const config = require('../config');

function generateToken() {
  return crypto.randomUUID();
}

/**
 * List Customers for Authenticated Business
 */
function getCustomers(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const { search, status, limit = 50, offset = 0 } = req.query;
    const db = getDb();

    let query = `
      SELECT c.*, r.rating, r.routed_to, r.sentiment_label, r.created_at as reviewed_at
      FROM customers c
      LEFT JOIN reviews_and_feedback r ON c.id = r.customer_id
      WHERE c.business_id = ?
    `;
    const params = [businessId];

    if (search) {
      query += ` AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ? OR c.service_rendered LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    if (status) {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY c.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const customers = db.prepare(query).all(...params);

    const totalCount = db.prepare('SELECT COUNT(*) as count FROM customers WHERE business_id = ?').get(businessId).count;

    res.json({
      success: true,
      total: totalCount,
      customers: customers.map(c => ({
        ...c,
        inviteUrl: `${config.appUrl}/review.html?token=${c.invite_token}`
      }))
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Create Single Customer and Dispatch Invite
 */
async function createCustomer(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const { name, phone, email, service_rendered, amount_spent, request_channel = 'SMS' } = req.body;
    const db = getDb();

    const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);
    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const inviteToken = generateToken();
    const inviteUrl = `${config.appUrl}/review.html?token=${inviteToken}`;

    const insertCustomer = db.transaction(() => {
      const stmt = db.prepare(`
        INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
        VALUES (?, ?, ?, ?, ?, ?, 'SENT', ?, ?)
      `);
      const result = stmt.run(
        businessId,
        name,
        phone || null,
        email || null,
        service_rendered || 'General Service',
        parseFloat(amount_spent) || 0.0,
        inviteToken,
        request_channel
      );
      const customerId = result.lastInsertRowid;

      // Log review request record
      db.prepare(`
        INSERT INTO review_requests (business_id, customer_id, token, channel, status)
        VALUES (?, ?, ?, ?, 'SENT')
      `).run(businessId, customerId, inviteToken, request_channel);

      // Log analytics event
      db.prepare(`
        INSERT INTO analytics_events (business_id, event_type, metadata)
        VALUES (?, 'INVITE_SENT', ?)
      `).run(businessId, JSON.stringify({ customerId, channel: request_channel, service: service_rendered }));

      return { customerId, inviteToken };
    });

    const { customerId } = insertCustomer();

    // Dispatch message asynchronously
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
        phone,
        email,
        service_rendered,
        inviteToken,
        inviteUrl,
        dispatchResult
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Batch Upload Customers via CSV
 */
async function batchUploadCsv(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please upload a CSV file' });
    }

    const businessId = req.user.business_id;
    const db = getDb();
    const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);

    const rows = [];
    const filePath = req.file.path;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => rows.push(data))
      .on('end', async () => {
        try {
          fs.unlinkSync(filePath); // Clean temporary upload file

          let createdCount = 0;
          const insertedCustomers = [];

          const insertBatch = db.transaction((records) => {
            for (const row of records) {
              const name = row.Name || row.name || row.customer_name;
              if (!name) continue;

              const phone = row.Phone || row.phone || row.mobile || null;
              const email = row.Email || row.email || null;
              const service = row.Service || row.service || row.service_rendered || 'Completed Service';
              const amount = parseFloat(row.Amount || row.amount || 0.0) || 0.0;
              const channel = (row.Channel || row.channel || (phone ? 'SMS' : 'EMAIL')).toUpperCase();
              const inviteToken = generateToken();

              const resCust = db.prepare(`
                INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
                VALUES (?, ?, ?, ?, ?, ?, 'SENT', ?, ?)
              `).run(businessId, name, phone, email, service, amount, inviteToken, channel);

              const customerId = resCust.lastInsertRowid;

              db.prepare(`
                INSERT INTO review_requests (business_id, customer_id, token, channel, status)
                VALUES (?, ?, ?, ?, 'SENT')
              `).run(businessId, customerId, inviteToken, channel);

              createdCount++;
              insertedCustomers.push({
                name,
                phone,
                email,
                service,
                channel,
                inviteUrl: `${config.appUrl}/review.html?token=${inviteToken}`
              });
            }
          });

          insertBatch(rows);

          // Dispatch notifications in background simulation
          for (const item of insertedCustomers) {
            dispatchReviewInvite({
              customer: item,
              business,
              inviteUrl: item.inviteUrl,
              channel: item.channel
            }).catch(e => console.error('Batch dispatch err:', e.message));
          }

          res.json({
            success: true,
            message: `Successfully processed ${createdCount} customers and queued review invites`,
            createdCount
          });
        } catch (innerErr) {
          next(innerErr);
        }
      })
      .on('error', (csvErr) => {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        next(csvErr);
      });
  } catch (err) {
    next(err);
  }
}

/**
 * Resend Review Invite to an existing customer
 */
async function resendInvite(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const customerId = req.params.id;
    const db = getDb();

    const customer = db.prepare('SELECT * FROM customers WHERE id = ? AND business_id = ?').get(customerId, businessId);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);
    const inviteUrl = `${config.appUrl}/review.html?token=${customer.invite_token}`;

    const dispatchResult = await dispatchReviewInvite({
      customer,
      business,
      inviteUrl,
      channel: customer.request_channel
    });

    db.prepare(`
      UPDATE review_requests
      SET status = 'SENT', sent_at = CURRENT_TIMESTAMP, channel = ?
      WHERE customer_id = ?
    `).run(customer.request_channel, customer.id);

    res.json({
      success: true,
      message: `Invite re-dispatched to ${customer.name}`,
      dispatchResult
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete customer
 */
function deleteCustomer(req, res, next) {
  try {
    const businessId = req.user.business_id;
    const customerId = req.params.id;
    const db = getDb();

    const result = db.prepare('DELETE FROM customers WHERE id = ? AND business_id = ?').run(customerId, businessId);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCustomers,
  createCustomer,
  batchUploadCsv,
  resendInvite,
  deleteCustomer
};
