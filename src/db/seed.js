/**
 * ReviewRocket Database Seeder (Enterprise Multi-Tenant Edition)
 * Populates realistic multi-tenant data for:
 * 1. Finonra Finance & Wealth Advisory (Finance & Wealth Management)
 * 2. Apex Auto Repair & Tuning (Automotive Engineering)
 * 3. BrightSmile Dental Clinic (Healthcare & Dentistry)
 * 4. NexaCloud Technologies (B2B SaaS & Cloud Engineering)
 * 5. Urban Vogue Hair Studio & Spa (Lifestyle & Personal Care)
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { getDb } = require('./database');
const { generateGoogleReviewUrl } = require('../services/sentimentService');

async function seed() {
  console.log('🌱 Starting ReviewRocket Database Seed (Professional Multi-Tenant)...');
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

  // 1. Prepare statements
  const insertBiz = db.prepare(`
    INSERT INTO businesses (name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold, custom_sms_template, custom_email_template)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, name, role, business_id)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertCust = db.prepare(`
    INSERT INTO customers (business_id, name, phone, email, service_rendered, amount_spent, status, invite_token, request_channel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertReq = db.prepare(`
    INSERT INTO review_requests (business_id, customer_id, token, channel, status, sent_at, opened_at, completed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertRev = db.prepare(`
    INSERT INTO reviews_and_feedback (business_id, customer_id, rating, routed_to, customer_feedback_text, sentiment_label, sentiment_score, tags, ai_review_draft_used, resolution_status, internal_notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertEvent = db.prepare(`
    INSERT INTO analytics_events (business_id, event_type, metadata, created_at)
    VALUES (?, ?, ?, ?)
  `);

  // Super Admin Account
  insertUser.run('admin@reviewrocket.io', passwordHash, 'System Administrator', 'ADMIN', null);

  // =========================================================================
  // TENANT 1: Finonra Finance & Wealth Advisory (Featured Enterprise Tenant)
  // =========================================================================
  const finonraPlaceId = 'ChIJmQZ6m1pZwokRjBaNq8gp5b8';
  const finonraRes = insertBiz.run(
    'Finonra Finance & Wealth Advisory',
    'finonra-finance',
    'Financial Advisory & Wealth Management',
    '+1 (212) 555-8900',
    '100 Wall Street, 28th Floor, Financial District, New York, NY',
    finonraPlaceId,
    generateGoogleReviewUrl(finonraPlaceId),
    4,
    'Hi {{customer_name}}, thank you for consulting with Finonra Finance! How was your {{service}} session? Please share quick feedback: {{review_link}}',
    'Dear {{customer_name}}, thank you for choosing Finonra Finance for your wealth and advisory needs. Please rate your recent {{service}} consultation: {{review_link}}'
  );
  const finonraId = finonraRes.lastInsertRowid;

  insertUser.run('director@finonra.com', passwordHash, 'Alexander Wright (Managing Director)', 'BUSINESS_OWNER', finonraId);
  insertUser.run('adviser@finonra.com', passwordHash, 'Fatima Zahra (Principal Wealth Consultant)', 'STAFF', finonraId);

  const finonraCustomers = [
    {
      name: 'Jonathan Sterling', phone: '+1 (212) 555-0101', email: 'j.sterling@sterlingcap.com',
      service: 'Executive Portfolio Asset Allocation & Hedging', amount: 12500.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Alexander and the Finonra team restructured our corporate treasury and family trust with remarkable precision. Yields are up 3.4% net of fees with tighter volatility controls.',
      tags: ['wealth', 'advisory', 'returns', 'professionalism'], daysAgo: 1
    },
    {
      name: 'Victoria Hawthorne', phone: '+1 (212) 555-0102', email: 'v.hawthorne@hawthorneglobal.org',
      service: 'Cross-Border Tax Structuring & Estate Trust', amount: 8200.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Superb advisory on our multi-jurisdiction family office setup. Transparent fee models and clear regulatory navigation across US-UK treaties.',
      tags: ['estate', 'tax', 'transparency'], daysAgo: 2
    },
    {
      name: 'Julian Montgomery', phone: '+1 (212) 555-0103', email: 'julian@montgomerytech.io',
      service: 'Pre-IPO Liquidity & Private Equity Advisory', amount: 15000.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Finonra crafted a bespoke pre-IPO founder exit strategy. Their deep knowledge of institutional secondary markets saved us significant capital.',
      tags: ['ipo', 'private-equity', 'strategy'], daysAgo: 3
    },
    {
      name: 'Evelyn St. Claire', phone: '+1 (212) 555-0104', email: 'evelyn@stclaireholdings.com',
      service: 'Sovereign Debt & Fixed-Income Allocation', amount: 6400.00,
      status: 'COMPLETED', rating: 4, routed: 'GOOGLE_MAPS', draftUsed: 0,
      text: 'Solid macro research and prudent risk-weighted recommendations. The onboarding compliance took two days longer than expected, but execution was flawless.',
      tags: ['fixed-income', 'research', 'quality'], daysAgo: 4
    },
    {
      name: 'Harrison Brooks', phone: '+1 (212) 555-0105', email: 'hbrooks@brookscapital.com',
      service: 'Retirement Wealth Planning & Roth IRA Rollover', amount: 3200.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Fatima is an exceptional wealth advisor. Clear roadmaps, zero jargon, and an inspiring fiduciary commitment to client success.',
      tags: ['retirement', 'fiduciary', 'clarity'], daysAgo: 5
    },
    {
      name: 'Maximilian Vance', phone: '+1 (212) 555-0106', email: 'm.vance@vancerealty.com',
      service: 'Offshore Entity Incorporation & Banking Review', amount: 4800.00,
      status: 'COMPLETED', rating: 2, routed: 'INTERNAL_RESOLUTION', draftUsed: 0,
      text: 'Delays in KYC documentation from partner depository bank caused our transfer to stall for 5 business days. Required multiple follow-up calls.',
      tags: ['delay', 'kyc', 'banking'],
      resStatus: 'IN_PROGRESS', notes: 'Alexander Wright contacted client directly on Nov 15; waived $1,200 administrative fees and expedited Swiss correspondent approval.', daysAgo: 6
    },
    {
      name: 'Claire Dupont', phone: '+1 (212) 555-0107', email: 'c.dupont@luxorcap.fr',
      service: 'ESG Sustainability Benchmark & Green Bond Audit', amount: 3900.00,
      status: 'COMPLETED', rating: 1, routed: 'INTERNAL_RESOLUTION', draftUsed: 0,
      text: 'The initial draft lacked quantitative carbon offset verification metrics for European Article 9 compliance. Needs rework.',
      tags: ['esg', 'audit', 'compliance'],
      resStatus: 'OPEN', notes: 'Urgent rework assigned to senior research team. Client meeting scheduled for Thursday morning.', daysAgo: 7
    },
    {
      name: 'Arthur Pendelton', phone: '+1 (212) 555-0108', email: 'pendelton@heritagegroup.com',
      service: 'Commercial Real Estate Syndication Advisory', amount: 9500.00,
      status: 'SENT', rating: null, daysAgo: 1
    },
    {
      name: 'Serena Blackwell', phone: '+1 (212) 555-0109', email: 'serena@blackwellmed.com',
      service: 'High-Yield Municipal Bond Optimization', amount: 4200.00,
      status: 'OPENED', rating: null, daysAgo: 2
    },
    {
      name: 'David Rockefeller Jr.', phone: '+1 (212) 555-0110', email: 'd.rockefeller@nexusfamily.com',
      service: 'Algorithmic FX Hedging Strategy', amount: 11000.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Outstanding quant analytics desk. Our currency exposure during market volatility was completely hedged.',
      tags: ['fx', 'hedging', 'quant'], daysAgo: 3
    }
  ];

  populateBusinessData(db, finonraId, finonraCustomers, { insertCust, insertReq, insertRev, insertEvent });

  // =========================================================================
  // TENANT 2: Apex Auto Repair & Tuning (Automotive Engine)
  // =========================================================================
  const apexPlaceId = 'ChIJN1t_tDeuEmsRUsoyG83frY4';
  const apexRes = insertBiz.run(
    'Apex Auto Repair & Tuning',
    'apex-auto-repair',
    'Automotive & Mechanics',
    '+1 (555) 234-5678',
    '142 Industrial Blvd, Austin, TX',
    apexPlaceId,
    generateGoogleReviewUrl(apexPlaceId),
    4,
    'Hi {{customer_name}}, thanks for bringing your vehicle to Apex Auto! How was your {{service}} today? Please share quick feedback: {{review_link}}',
    null
  );
  const apexId = apexRes.lastInsertRowid;

  insertUser.run('marcus@apexauto.com', passwordHash, 'Marcus Vance', 'BUSINESS_OWNER', apexId);
  insertUser.run('jake@apexauto.com', passwordHash, 'Jake Miller (Lead Mechanic)', 'STAFF', apexId);

  const apexCustomers = [
    {
      name: 'Michael Thompson', phone: '+1 (555) 111-2233', email: 'm.thompson@example.com',
      service: 'Brake Pad Replacement & Rotor Resurfacing', amount: 380.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Marcus and Jake did an outstanding job! Car stops on a dime now. Quick, honest pricing, and friendly team.',
      tags: ['brakes', 'quality', 'honest'], daysAgo: 1
    },
    {
      name: 'Samantha Reed', phone: '+1 (555) 222-3344', email: 'samantha.r@example.com',
      service: 'Full Synthetic Oil Change & Multi-Point Inspection', amount: 89.50,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Fastest oil change I have ever had. The digital inspection sheet with high-res photos was super helpful!',
      tags: ['speed', 'transparency', 'inspection'], daysAgo: 2
    },
    {
      name: 'David Kim', phone: '+1 (555) 333-4455', email: 'dkim99@example.com',
      service: 'Transmission Flush & Filter Service', amount: 245.00,
      status: 'COMPLETED', rating: 4, routed: 'GOOGLE_MAPS', draftUsed: 0,
      text: 'Good service and fair prices. Took about 20 minutes longer than estimated but quality work overall.',
      tags: ['transmission', 'pricing', 'quality'], daysAgo: 3
    },
    {
      name: 'Robert Chen', phone: '+1 (555) 444-5566', email: 'rchen@example.com',
      service: 'Check Engine Light Diagnostic & O2 Sensor', amount: 195.00,
      status: 'COMPLETED', rating: 2, routed: 'INTERNAL_RESOLUTION', draftUsed: 0,
      text: 'The diagnostic took 3 hours when I was told 45 minutes. The final bill was higher than originally quoted.',
      tags: ['wait', 'pricing', 'delay'],
      resStatus: 'IN_PROGRESS', notes: 'Marcus called Robert on Nov 2nd to offer a 20% courtesy credit on his next inspection.', daysAgo: 4
    },
    {
      name: 'Emily Garcia', phone: '+1 (555) 555-6677', email: 'emily.g@example.com',
      service: 'A/C Evacuation & Recharge', amount: 160.00,
      status: 'COMPLETED', rating: 1, routed: 'INTERNAL_RESOLUTION', draftUsed: 0,
      text: 'A/C blew cold for only two days and now blowing warm air again. Very disappointed with the repair.',
      tags: ['ac', 'broken', 'disappointed'],
      resStatus: 'OPEN', notes: 'Urgent callback needed. Warrantied compressor part inspection scheduled.', daysAgo: 5
    },
    {
      name: 'Brian O\'Connor', phone: '+1 (555) 666-7788', email: 'brian.oc@example.com',
      service: 'Performance Exhaust Installation & Dyno Tune', amount: 750.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Top tier craftsmanship. Welds are clean and exhaust tone is sublime. Will bring all my track cars here.',
      tags: ['tuning', 'performance', 'craftsmanship'], daysAgo: 6
    },
    {
      name: 'Jessica Taylor', phone: '+1 (555) 777-8899', email: 'jess.taylor@example.com',
      service: 'Tire Rotation & High-Speed Wheel Alignment', amount: 110.00,
      status: 'SENT', rating: null, daysAgo: 1
    },
    {
      name: 'Kevin Adams', phone: '+1 (555) 888-9900', email: 'kadams@example.com',
      service: 'Battery Replacement & Terminal Cleaning', amount: 175.00,
      status: 'OPENED', rating: null, daysAgo: 2
    },
    {
      name: 'Rachel Zane', phone: '+1 (555) 345-6789', email: 'rzane@example.com',
      service: 'Suspension Strut & Coil Spring Overhaul', amount: 560.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Ride comfort is completely restored! No more clunking over bumps. Honest mechanics who treat customers with respect.',
      tags: ['suspension', 'smooth', 'respectful'], daysAgo: 3
    },
    {
      name: 'Tyler Durden', phone: '+1 (555) 456-7890', email: 'tdurden@example.com',
      service: 'Emergency Alternator Replacement', amount: 340.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Stranded on I-35 at 4 PM, Apex got me back on the road before 6 PM. Life savers!',
      tags: ['emergency', 'speed', 'heroic'], daysAgo: 4
    }
  ];

  populateBusinessData(db, apexId, apexCustomers, { insertCust, insertReq, insertRev, insertEvent });

  // =========================================================================
  // TENANT 3: BrightSmile Dental Clinic (Healthcare)
  // =========================================================================
  const dentalPlaceId = 'ChIJ2eUgeAK6j4ARbn5u_wAGqWA';
  const dentalRes = insertBiz.run(
    'BrightSmile Dental Clinic',
    'brightsmile-dental',
    'Healthcare & Dentistry',
    '+1 (555) 876-5432',
    '800 Wellness Ave, Suite 300, Austin, TX',
    dentalPlaceId,
    generateGoogleReviewUrl(dentalPlaceId),
    4,
    'Hi {{customer_name}}, thank you for visiting Dr. Elena at BrightSmile Dental! How was your {{service}}? Rate your visit here: {{review_link}}',
    null
  );
  const dentalId = dentalRes.lastInsertRowid;

  insertUser.run('dr.elena@brightsmile.com', passwordHash, 'Dr. Elena Rostova, DDS', 'BUSINESS_OWNER', dentalId);
  insertUser.run('reception@brightsmile.com', passwordHash, 'Chloe Evans (Front Desk Lead)', 'STAFF', dentalId);

  const dentalCustomers = [
    {
      name: 'Clara Oswald', phone: '+1 (555) 999-0011', email: 'clara@example.com',
      service: 'Porcelain Veneers & Ultrasonic Cleaning', amount: 650.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Dr. Elena was so gentle and meticulous! My smile looks completely renewed and painless procedure.',
      tags: ['veneers', 'gentle', 'cosmetic'], daysAgo: 1
    },
    {
      name: 'Thomas Shelby', phone: '+1 (555) 999-0012', email: 'thomas@example.com',
      service: 'Invisalign Alignment Assessment', amount: 2200.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'State-of-the-art 3D digital imaging and clean modern clinic. The staff made the consultation seamless.',
      tags: ['invisalign', 'tech', 'clean'], daysAgo: 2
    },
    {
      name: 'Grace Burgess', phone: '+1 (555) 999-0013', email: 'grace@example.com',
      service: 'Root Canal Therapy & Crown Installation', amount: 890.00,
      status: 'COMPLETED', rating: 4, routed: 'GOOGLE_MAPS', draftUsed: 0,
      text: 'Dr. Elena made what could have been a terrifying root canal totally painless. Highly recommend.',
      tags: ['painless', 'crown', 'comfort'], daysAgo: 3
    },
    {
      name: 'Arthur Gold', phone: '+1 (555) 999-0014', email: 'agold@example.com',
      service: 'Emergency Wisdom Tooth Extraction', amount: 450.00,
      status: 'COMPLETED', rating: 2, routed: 'INTERNAL_RESOLUTION', draftUsed: 0,
      text: 'Waited 45 minutes past my emergency appointment time in the lobby with severe toothache before being seated.',
      tags: ['wait', 'reception', 'pain'],
      resStatus: 'RESOLVED', notes: 'Chloe called patient next day with follow-up check and complimentary recovery pack.', daysAgo: 4
    },
    {
      name: 'Sophia Loren', phone: '+1 (555) 999-0015', email: 'sloren@example.com',
      service: 'Laser Teeth Whitening Session', amount: 320.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Three shades whiter in one 45-minute session! Absolutely thrilled with the results.',
      tags: ['whitening', 'fast', 'radiant'], daysAgo: 5
    }
  ];

  populateBusinessData(db, dentalId, dentalCustomers, { insertCust, insertReq, insertRev, insertEvent });

  // =========================================================================
  // TENANT 4: NexaCloud Technologies (B2B SaaS & IT Cloud)
  // =========================================================================
  const nexaPlaceId = 'ChIJ0xXg9nQw0YAR8c3JtN_GfL4';
  const nexaRes = insertBiz.run(
    'NexaCloud Technologies',
    'nexacloud-technologies',
    'B2B SaaS & Cloud Engineering',
    '+1 (415) 555-4300',
    '500 Howard Street, San Francisco, CA',
    nexaPlaceId,
    generateGoogleReviewUrl(nexaPlaceId),
    4,
    'Hi {{customer_name}}, thank you for partnering with NexaCloud! How was our team on {{service}}? Please rate your experience: {{review_link}}',
    null
  );
  const nexaId = nexaRes.lastInsertRowid;

  insertUser.run('ceo@nexacloud.io', passwordHash, 'Sarah Jenkins (CEO)', 'BUSINESS_OWNER', nexaId);

  const nexaCustomers = [
    {
      name: 'Marcus Brody', phone: '+1 (415) 555-0201', email: 'brody@fintechpulse.io',
      service: 'AWS Multi-Region Kubernetes Migration', amount: 14000.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Zero-downtime migration completed ahead of schedule. NexaCloud architected our infrastructure with 99.99% uptime guarantee.',
      tags: ['kubernetes', 'aws', 'uptime', 'devops'], daysAgo: 1
    },
    {
      name: 'Helena Troy', phone: '+1 (415) 555-0202', email: 'htroy@datalake.ai',
      service: 'SOC-2 Compliance & Cybersecurity Penetration Test', amount: 9800.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Thorough penetration testing and actionable remediation roadmap. We cleared our SOC-2 Type II audit on the first try.',
      tags: ['security', 'compliance', 'soc2'], daysAgo: 2
    },
    {
      name: 'Liam Vance', phone: '+1 (415) 555-0203', email: 'liam@vancemedia.com',
      service: 'High-Throughput API Gateway Architecture', amount: 7500.00,
      status: 'COMPLETED', rating: 4, routed: 'GOOGLE_MAPS', draftUsed: 0,
      text: 'Excellent architectural expertise. Response times dropped from 220ms to 42ms under peak concurrent traffic.',
      tags: ['api', 'performance', 'latency'], daysAgo: 3
    }
  ];

  populateBusinessData(db, nexaId, nexaCustomers, { insertCust, insertReq, insertRev, insertEvent });

  // =========================================================================
  // TENANT 5: Urban Vogue Hair Studio & Spa (Lifestyle & Personal Care)
  // =========================================================================
  const voguePlaceId = 'ChIJrR6hO-Qw0YARcE4tP9_JfL8';
  const vogueRes = insertBiz.run(
    'Urban Vogue Hair Studio & Spa',
    'urban-vogue-studio',
    'Lifestyle & Personal Care',
    '+1 (512) 555-7788',
    '310 S Congress Ave, Austin, TX',
    voguePlaceId,
    generateGoogleReviewUrl(voguePlaceId),
    4,
    'Hi {{customer_name}}, thank you for pampering yourself at Urban Vogue! How was your {{service}} today? Quick rating: {{review_link}}',
    null
  );
  const vogueId = vogueRes.lastInsertRowid;

  insertUser.run('sophia@urbanvogue.com', passwordHash, 'Sophia Laurent', 'BUSINESS_OWNER', vogueId);

  const vogueCustomers = [
    {
      name: 'Olivia Martinez', phone: '+1 (512) 555-0301', email: 'olivia.m@example.com',
      service: 'Balayage Color & Gloss Treatment', amount: 280.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Sophia is an artist! The dimensional blonde balayage turned out even better than the reference photo.',
      tags: ['balayage', 'color', 'luxury'], daysAgo: 1
    },
    {
      name: 'Amber Heard', phone: '+1 (512) 555-0302', email: 'amber.h@example.com',
      service: '90-Min Swedish Aromatherapy Massage', amount: 160.00,
      status: 'COMPLETED', rating: 5, routed: 'GOOGLE_MAPS', draftUsed: 1,
      text: 'Incredible spa ambiance, warm herbal oils, and deeply relaxing experience. The best massage in Austin.',
      tags: ['massage', 'spa', 'relaxation'], daysAgo: 2
    }
  ];

  populateBusinessData(db, vogueId, vogueCustomers, { insertCust, insertReq, insertRev, insertEvent });

  console.log('✅ Enterprise Multi-Tenant Seeding Complete:');
  console.log('   - Finonra Finance:  director@finonra.com   / Password123!');
  console.log('   - Apex Auto:        marcus@apexauto.com     / Password123!');
  console.log('   - Dental Clinic:    dr.elena@brightsmile.com/ Password123!');
  console.log('   - NexaCloud Tech:   ceo@nexacloud.io        / Password123!');
  console.log('   - Urban Vogue:      sophia@urbanvogue.com   / Password123!');
  console.log('   - SuperAdmin:       admin@reviewrocket.io   / Password123!');
  console.log('🎉 Database is populated with 5 professional enterprise tenants and 30+ customers!');
}

function populateBusinessData(db, businessId, customers, { insertCust, insertReq, insertRev, insertEvent }) {
  const channel = 'SMS';

  for (const c of customers) {
    const token = crypto.randomUUID();
    const custRes = insertCust.run(businessId, c.name, c.phone, c.email, c.service, c.amount, c.status, token, channel);
    const customerId = custRes.lastInsertRowid;

    const reqStatus = c.status === 'SENT' ? 'SENT' : (c.status === 'OPENED' ? 'OPENED' : 'SUBMITTED');
    const sentAt = new Date(Date.now() - (c.daysAgo || 1) * 86400000).toISOString();
    const openedAt = c.status !== 'SENT' ? new Date(Date.now() - (c.daysAgo || 1) * 86400000 + 120000).toISOString() : null;
    const completedAt = c.status === 'COMPLETED' ? new Date(Date.now() - (c.daysAgo || 1) * 86400000 + 300000).toISOString() : null;

    insertReq.run(businessId, customerId, token, channel, reqStatus, sentAt, openedAt, completedAt);

    // Analytics event: INVITE_SENT
    insertEvent.run(businessId, 'INVITE_SENT', JSON.stringify({ customerId, channel }), sentAt);

    if (c.status === 'OPENED' || c.status === 'COMPLETED') {
      insertEvent.run(businessId, 'LINK_CLICKED', JSON.stringify({ customerId, token }), openedAt);
    }

    if (c.rating) {
      const isPositive = c.rating >= 4;
      const sentimentLabel = c.rating >= 4 ? 'POSITIVE' : (c.rating === 3 ? 'NEUTRAL' : 'NEGATIVE');
      const sentimentScore = c.rating === 5 ? 1.0 : (c.rating === 4 ? 0.75 : (c.rating === 3 ? 0.0 : (c.rating === 2 ? -0.7 : -0.95)));

      insertRev.run(
        businessId,
        customerId,
        c.rating,
        c.routed,
        c.text,
        sentimentLabel,
        sentimentScore,
        JSON.stringify(c.tags || []),
        c.draftUsed || 0,
        c.resStatus || 'RESOLVED',
        c.notes || null,
        completedAt
      );

      const eventType = isPositive ? 'GOOGLE_REDIRECT' : 'INTERNAL_FEEDBACK_SUBMITTED';
      insertEvent.run(businessId, eventType, JSON.stringify({ customerId, rating: c.rating, routedTo: c.routed }), completedAt);
    }
  }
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
