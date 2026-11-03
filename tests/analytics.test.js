const request = require('supertest');
const app = require('../src/app');

describe('Analytics & Telemetry Reporting', () => {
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

  test('GET /api/analytics/dashboard - returns telemetry metrics with NPS and conversion rates', async () => {
    const res = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const m = res.body.metrics;

    expect(m.totalRequests).toBeGreaterThanOrEqual(1);
    expect(m.completedReviews).toBeGreaterThanOrEqual(1);
    expect(m.nps).toBeDefined();
    expect(typeof m.nps.npsScore).toBe('number');
    expect(m.starDistribution).toBeDefined();
    expect(m.starDistribution[5]).toBeGreaterThanOrEqual(1);
    expect(typeof m.estimatedSeoScoreBoost).toBe('number');
  });

  test('GET /api/analytics/platform - returns platform statistics for SuperAdmin', async () => {
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@reviewrocket.io',
        password: 'Password123!'
      });

    const res = await request(app)
      .get('/api/analytics/platform')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.platform.totalBusinesses).toBeGreaterThanOrEqual(2);
  });
});
