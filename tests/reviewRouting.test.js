const request = require('supertest');
const app = require('../src/app');

describe('Review Sentiment Funnel & Vertical Slice', () => {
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

  test('GET /api/reviews/landing - returns business details for valid slug', async () => {
    const res = await request(app)
      .get('/api/reviews/landing?slug=apex-auto-repair');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.business.name).toBe('Apex Auto Repair & Tuning');
    expect(res.body.business.sentimentThreshold).toBeGreaterThanOrEqual(4);
  });

  test('POST /api/reviews/submit - 5-star rating routes to GOOGLE_MAPS with AI drafts', async () => {
    const res = await request(app)
      .post('/api/reviews/submit')
      .send({
        slug: 'apex-auto-repair',
        rating: 5,
        feedback_text: 'Top notch mechanics and clean waiting room!',
        customer_name: 'Test Customer'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.routedTo).toBe('GOOGLE_MAPS');
    expect(res.body.isPositive).toBe(true);
    expect(res.body.googleReviewUrl).toContain('search.google.com/local/writereview');
    expect(Array.isArray(res.body.aiReviewDrafts)).toBe(true);
    expect(res.body.aiReviewDrafts.length).toBeGreaterThan(0);
  });

  test('POST /api/reviews/submit - 2-star rating intercepts to INTERNAL_RESOLUTION without public leak', async () => {
    const res = await request(app)
      .post('/api/reviews/submit')
      .send({
        slug: 'apex-auto-repair',
        rating: 2,
        feedback_text: 'The price charged was much higher than quoted and repair was delayed.',
        customer_name: 'Unhappy Tester'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.routedTo).toBe('INTERNAL_RESOLUTION');
    expect(res.body.isPositive).toBe(false);
    expect(res.body.googleReviewUrl).toBeUndefined();
    expect(res.body.tagsDetected).toContain('pricing');
    expect(res.body.tagsDetected).toContain('speed');
  });

  test('GET /api/reviews/merchant - returns review entries for authenticated merchant', async () => {
    const res = await request(app)
      .get('/api/reviews/merchant')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.reviews)).toBe(true);
    expect(res.body.reviews.length).toBeGreaterThan(0);
  });

  test('PATCH /api/reviews/merchant/:id/status - updates complaint resolution status', async () => {
    // Fetch an existing review
    const listRes = await request(app)
      .get('/api/reviews/merchant')
      .set('Authorization', `Bearer ${authToken}`);
    const targetReview = listRes.body.reviews[0];

    const patchRes = await request(app)
      .patch(`/api/reviews/merchant/${targetReview.id}/status`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        resolution_status: 'RESOLVED',
        internal_notes: 'Spoke with customer, issue closed satisfactorily.'
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.success).toBe(true);
    expect(patchRes.body.review.resolution_status).toBe('RESOLVED');
  });

  test('POST /api/reviews/merchant/:id/ai-reply - generates AI assisted owner response', async () => {
    const listRes = await request(app)
      .get('/api/reviews/merchant')
      .set('Authorization', `Bearer ${authToken}`);
    const targetReview = listRes.body.reviews[0];

    const replyRes = await request(app)
      .post(`/api/reviews/merchant/${targetReview.id}/ai-reply`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(replyRes.status).toBe(200);
    expect(replyRes.body.success).toBe(true);
    expect(typeof replyRes.body.suggestedReply).toBe('string');
  });
});
