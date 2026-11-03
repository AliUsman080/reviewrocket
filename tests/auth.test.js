const request = require('supertest');
const app = require('../src/app');
const { getDb } = require('../src/db/database');

describe('Auth & Multi-Tenant Security Suite', () => {
  let uniqueEmail;

  beforeEach(() => {
    uniqueEmail = `testuser_${Date.now()}_${Math.floor(Math.random() * 1000)}@reviewrocket.io`;
  });

  test('POST /api/auth/signup - creates new tenant business and owner user', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        email: uniqueEmail,
        password: 'Password123!',
        name: 'Alex Auto Owner',
        businessName: 'Alex Auto Precision',
        category: 'Automotive'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(uniqueEmail);
    expect(res.body.user.role).toBe('BUSINESS_OWNER');
  });

  test('POST /api/auth/signup - rejects duplicate email registration', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({
        email: uniqueEmail,
        password: 'Password123!',
        name: 'Duplicate Alex',
        businessName: 'Duplicate Motors'
      });

    const duplicateRes = await request(app)
      .post('/api/auth/signup')
      .send({
        email: uniqueEmail,
        password: 'Password123!',
        name: 'Duplicate Alex',
        businessName: 'Duplicate Motors'
      });

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.success).toBe(false);
  });

  test('POST /api/auth/login - authenticates with valid credentials', async () => {
    // Seed user admin@reviewrocket.io exists from seed
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'marcus@apexauto.com',
        password: 'Password123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('marcus@apexauto.com');
  });

  test('POST /api/auth/login - rejects invalid password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'marcus@apexauto.com',
        password: 'WrongPassword!'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me - rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me - returns user profile with valid Bearer token', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'marcus@apexauto.com',
        password: 'Password123!'
      });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('marcus@apexauto.com');
  });
});
