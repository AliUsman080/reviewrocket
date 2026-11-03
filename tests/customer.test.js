const request = require('supertest');
const app = require('../src/app');

describe('Customer Lifecycle & Invite Dispatch', () => {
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

  test('POST /api/customers - creates a customer and generates invite token', async () => {
    const res = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Jordan Sparks',
        phone: '+15554321098',
        email: 'jsparks@example.com',
        service_rendered: 'Wheel Balancing',
        amount_spent: 65.00,
        request_channel: 'SMS'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.customer.inviteToken).toBeDefined();
    expect(res.body.customer.inviteUrl).toContain('/review.html?token=');
  });

  test('GET /api/customers - returns customer list with search filter', async () => {
    const res = await request(app)
      .get('/api/customers?search=Michael')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.customers)).toBe(true);
    expect(res.body.customers.some(c => c.name.includes('Michael'))).toBe(true);
  });

  test('POST /api/customers/:id/resend - re-dispatches invite to existing customer', async () => {
    const listRes = await request(app)
      .get('/api/customers')
      .set('Authorization', `Bearer ${authToken}`);
    const customer = listRes.body.customers[0];

    const res = await request(app)
      .post(`/api/customers/${customer.id}/resend`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('re-dispatched');
  });

  test('DELETE /api/customers/:id - removes customer record', async () => {
    // Create temporary customer
    const createRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Temp To Delete',
        phone: '+15550009999',
        service_rendered: 'Quick Check'
      });
    const id = createRes.body.customer.id;

    const delRes = await request(app)
      .delete(`/api/customers/${id}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);
  });
});
