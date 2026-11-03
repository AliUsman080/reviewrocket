const request = require('supertest');
const app = require('../src/app');
const { generateReviewDrafts, generateMerchantResponse } = require('../src/services/geminiService');
const { renderTemplate, dispatchReviewInvite } = require('../src/services/notificationService');
const { generateQrDataUrl, generateQrSvg } = require('../src/services/qrService');

describe('Secondary Modules & Third-Party Fallback Services', () => {
  let authToken;

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'marcus@apexauto.com',
        password: 'Password123!'
      });
    authToken = loginRes.body.token;
  });

  describe('Gemini AI Service (Local Resilient Mode)', () => {
    test('generateReviewDrafts returns 3 customized review drafts', async () => {
      const drafts = await generateReviewDrafts({
        businessName: 'Apex Auto Repair',
        businessCategory: 'Automotive',
        serviceRendered: 'Brake Inspection',
        rating: 5,
        customerName: 'Marcus'
      });

      expect(Array.isArray(drafts)).toBe(true);
      expect(drafts.length).toBe(3);
      expect(drafts[0]).toContain('Apex Auto Repair');
      expect(drafts[0]).toContain('Brake Inspection');
    });

    test('generateMerchantResponse generates positive appreciation for 5 stars', async () => {
      const reply = await generateMerchantResponse({
        businessName: 'Apex Auto Repair',
        rating: 5,
        customerName: 'Marcus',
        feedbackText: 'Loved the service!'
      });

      expect(typeof reply).toBe('string');
      expect(reply).toContain('Marcus');
      expect(reply).toContain('Apex Auto Repair');
    });

    test('generateMerchantResponse generates de-escalating apology for 2 stars', async () => {
      const reply = await generateMerchantResponse({
        businessName: 'Apex Auto Repair',
        rating: 2,
        customerName: 'Marcus',
        feedbackText: 'Wait was too long'
      });

      expect(typeof reply).toBe('string');
      expect(reply).toContain('sorry');
      expect(reply).toContain('management');
    });
  });

  describe('Notification Service Template Engine', () => {
    test('renderTemplate replaces {{var}} placeholders correctly', () => {
      const template = 'Hello {{customer_name}}, thank you for choosing {{business_name}} for {{service}}!';
      const rendered = renderTemplate(template, {
        customer_name: 'David',
        business_name: 'Apex Auto',
        service: 'Tire Change'
      });

      expect(rendered).toBe('Hello David, thank you for choosing Apex Auto for Tire Change!');
    });

    test('dispatchReviewInvite queues simulated message in fallback mode', async () => {
      const result = await dispatchReviewInvite({
        customer: { name: 'Sarah', phone: '+15551112222', service_rendered: 'Inspection' },
        business: { name: 'Apex Auto', custom_sms_template: null },
        inviteUrl: 'http://localhost:5000/review.html?token=test-token',
        channel: 'SMS'
      });

      expect(result.success).toBe(true);
      expect(result.dispatchedVia).toBe('SIMULATED_DISPATCH_QUEUE');
      expect(result.message).toContain('Apex Auto');
    });
  });

  describe('QR Code Generation Service', () => {
    test('generateQrDataUrl returns valid data:image/png base64 string', async () => {
      const dataUrl = await generateQrDataUrl('http://localhost:5000/review.html?slug=apex-auto');
      expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    });

    test('generateQrSvg returns valid svg string', async () => {
      const svg = await generateQrSvg('http://localhost:5000/review.html?slug=apex-auto');
      expect(svg.startsWith('<svg')).toBe(true);
    });
  });

  describe('Business Profile & QR API Endpoints', () => {
    test('GET /api/business/profile - returns business settings', async () => {
      const res = await request(app)
        .get('/api/business/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.business.name).toBe('Apex Auto Repair & Tuning');
      expect(res.body.business.publicReviewLink).toBeDefined();
    });

    test('PUT /api/business/profile - updates settings and threshold', async () => {
      const res = await request(app)
        .put('/api/business/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          sentiment_threshold: 5,
          phone: '(555) 999-1111'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.business.sentiment_threshold).toBe(5);
    });

    test('GET /api/business/qr-code - generates counter stand QR code', async () => {
      const res = await request(app)
        .get('/api/business/qr-code')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
    });
  });
});
