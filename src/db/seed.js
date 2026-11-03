/**
 * ReviewRocket Database Seeder
 * Populates realistic multi-tenant data for local service providers
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { getDb } = require('./database');
const { generateGoogleReviewUrl } = require('../services/sentimentService');

async function seed() {
  console.log('🌱 Starting ReviewRocket Database Seed...');
  const db = getDb();

  // Clear existing records
  db.exec(`
    DELETE FROM analytics_events;
    DELETE FROM reviews_and_feedback;
    DELETE FROM review_requests;
    DELETE FROM customers;
    DELETE FROM users;
    DELETE FROM businesses;
  `);

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Create Businesses
  const insertBiz = db.prepare(`
    INSERT INTO businesses (name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold, custom_sms_template, custom_email_template)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const biz1 = insertBiz.run(
    'Apex Auto Repair & Tuning',
    'apex-auto-repair',
    'Automotive & Mechanics',
    '(555) 234-5678',
    '142 Industrial Blvd, Austin, TX',
    'ChIJN1t_tDeuEmsRUsoyG83frY4',
    generateGoogleReviewUrl('ChIJN1t_tDeuEmsRUsoyG83frY4'),
    4,
    'Hi {{customer_name}}, thanks for bringing your vehicle to Apex Auto! How was your {{service}} today? Please share quick feedback: {{review_link}}',
    null
  );
  const apexBizId = biz1.lastInsertRowid;

  const biz2 = insertBiz.run(
    'BrightSmile Dental Clinic',
    'brightsmile-dental',
    'Healthcare & Dental',
    '(555) 876-5432',
    '800 Wellness Ave, Suite 300, Austin, TX',
    'ChIJ2eUgeAK6j4ARbn5u_wAGqWA',
    generateGoogleReviewUrl('ChIJ2eUgeAK6j4ARbn5u_wAGqWA'),
    4,
    'Hi {{customer_name}}, thank you for visiting Dr. Elena at BrightSmile Dental! How was your {{service}}? Rate your visit here: {{review_link}}',
    null
  );
  const dentalBizId = biz2.lastInsertRowid;

  // 2. Create Users
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, name, role, business_id)
    VALUES (?, ?, ?, ?, ?)
  `);

  // Super Admin
  insertUser.run('admin@reviewrocket.io', passwordHash, 'System Administrator', 'ADMIN', null);

  // Apex Auto Owner & Staff
  insertUser.run('marcus@apexauto.com', passwordHash, 'Marcus Vance', 'BUSINESS_OWNER', apexBizId);
  insertUser.run('jake@apexauto.com', passwordHash, 'Jake Miller (Mechanic Lead)', 'STAFF', apexBizId);

  // BrightSmile Owner
  insertUser.run('dr.elena@brightsmile.com', passwordHash, 'Dr. Elena Rostova', 'BUSINESS_OWNER', dentalBizId);

  console.log('✅ Created Tenants & Auth Accounts:');
  console.log('   - Admin:      admin@reviewrocket.io / Password123!');
  console.log('   - Apex Auto:  marcus@apexauto.com   / Password123!');
  console.log('   - Dental:     dr.elena@brightsmile.com / Password123!');

  // 3. Customers for Apex Auto
  const customersData = [
    { name: 'Michael Thompson', phone: '(555) 111-2233', email: 'm.thompson@example.com', service: 'Brake Pad Replacement & Rotor Resurfacing', amount: 380.00, status: 'COMPLETED', rating: 5, text: 'Marcus and Jake did an outstanding job! Car stops on a dime now. Quick and honest pricing.', routed: 'GOOGLE_MAPS', draftUsed: 1 },
    { name: 'Samantha Reed', phone: '(555) 222-3344', email: 'samantha.r@example.com', service: 'Full Synthetic Oil Change & Multi-Point Inspection', amount: 89.50, status: 'COMPLETED', rating: 5, text: 'Fastest oil change I have ever had. The digital inspection sheet with photos was super helpful!', routed: 'GOOGLE_MAPS', draftUsed: 1 },
    { name: 'David Kim', phone: '(555) 333-4455', email: 'dkim99@example.com', service: 'Transmission Flush & Filter Service', amount: 245.00, status: 'COMPLETED', rating: 4, text: 'Good service and fair prices. Took about 20 minutes longer than estimated but quality work.', routed: 'GOOGLE_MAPS', draftUsed: 0 },
    { name: 'Robert Chen', phone: '(555) 444-5566', email: 'rchen@example.com', service: 'Check Engine Light Diagnostic & O2 Sensor', amount: 195.00, status: 'COMPLETED', rating: 2, text: 'The diagnostic took 3 hours when I was told 45 minutes. The final bill was higher than quoted.', routed: 'INTERNAL_RESOLUTION', draftUsed: 0, resStatus: 'IN_PROGRESS', notes: 'Marcus called Robert on Nov 2nd to offer a 20% courtesy credit on his next inspection.' },
    { name: 'Emily Garcia', phone: '(555) 555-6677', email: 'emily.g@example.com', service: 'A/C Evacuation & Recharge', amount: 160.00, status: 'COMPLETED', rating: 1, text: 'A/C blew cold for only two days and now blowing warm air again. Very disappointed with the repair.', routed: 'INTERNAL_RESOLUTION', draftUsed: 0, resStatus: 'OPEN', notes: 'Urgent callback needed. Warrantied part inspection required.' },
    { name: 'Brian O\'Connor', phone: '(555) 666-7788', email: 'brian.oc@example.com', service: 'Performance Exhaust Installation', amount: 750.00, status: 'COMPLETED', rating: 5, text: 'Top tier craftsmanship. Welds are clean and sound is sublime. Will bring all my track cars here.', routed: 'GOOGLE_MAPS', draftUsed: 1 },
    { name: 'Jessica Taylor', phone: '(555) 777-8899', email: 'jess.taylor@example.com', service: 'Tire Rotation & Wheel Alignment', amount: 110.00, status: 'SENT', rating: null },
    { name: 'Kevin Adams', phone: '(555) 888-9900', email: 'kadams@example.com', service: 'Battery Replacement & Terminal Cleaning', amount: 175.00, status: 'OPENED', rating: null }
  ];

  const insertCust = db.prepare(`
    INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SMS')
  `);

  const insertReq = db.prepare(`
    INSERT INTO review_requests (business_id, customer_id, token, channel, status)
    VALUES (?, ?, ?, 'SMS', ?)
  `);

  const insertRev = db.prepare(`
    INSERT INTO reviews_and_feedback (business_id, customer_id, rating, routed_to, customer_feedback_text, sentiment_label, sentiment_score, tags, ai_review_draft_used, resolution_status, internal_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertEvent = db.prepare(`
    INSERT INTO analytics_events (business_id, event_type, metadata)
    VALUES (?, ?, ?)
  `);

  for (const c of customersData) {
    const token = crypto.randomUUID();
    const custRes = insertCust.run(apexBizId, c.name, c.phone, c.email, c.service, c.amount, c.status, token);
    const customerId = custRes.lastInsertRowid;

    insertReq.run(apexBizId, customerId, token, c.status === 'SENT' ? 'SENT' : (c.status === 'OPENED' ? 'OPENED' : 'SUBMITTED'));
    insertEvent.run(apexBizId, 'INVITE_SENT', JSON.stringify({ customerId, channel: 'SMS' }));

    if (c.rating) {
      const isPositive = c.rating >= 4;
      const sentimentLabel = c.rating >= 4 ? 'POSITIVE' : (c.rating === 3 ? 'NEUTRAL' : 'NEGATIVE');
      const sentimentScore = c.rating === 5 ? 1.0 : (c.rating === 4 ? 0.75 : (c.rating === 3 ? 0.0 : -0.8));
      const tags = c.rating <= 3 ? (c.rating === 2 ? ['wait', 'pricing'] : ['broken', 'poor']) : ['quality', 'staff'];

      insertRev.run(
        apexBizId,
        customerId,
        c.rating,
        c.routed,
        c.text,
        sentimentLabel,
        sentimentScore,
        JSON.stringify(tags),
        c.draftUsed || 0,
        c.resStatus || 'RESOLVED',
        c.notes || null
      );

      const eventType = isPositive ? 'GOOGLE_REDIRECT' : 'INTERNAL_FEEDBACK_SUBMITTED';
      insertEvent.run(apexBizId, eventType, JSON.stringify({ customerId, rating: c.rating, routedTo: c.routed }));
    }
  }

  // Dental customers sample
  const dentalCust = insertCust.run(dentalBizId, 'Clara Oswald', '(555) 999-0011', 'clara@example.com', 'Porcelain Veneers & Cleaning', 650.00, 'COMPLETED', crypto.randomUUID());
  insertRev.run(dentalBizId, dentalCust.lastInsertRowid, 5, 'GOOGLE_MAPS', 'Dr. Elena was so gentle and meticulous! My smile looks completely renewed.', 'POSITIVE', 1.0, JSON.stringify(['quality', 'staff']), 1, 'RESOLVED', null);

  console.log('🎉 Seed Completed Successfully!');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = seed;
