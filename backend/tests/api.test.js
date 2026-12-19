import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Thakura API core endpoints', () => {
  it('GET /api/v1/health reports integration statuses honestly', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('thakura-api');
    expect(res.body.integrations).toHaveProperty('supabaseDatabase');
    expect(res.body.integrations).toHaveProperty('supabaseAuth');
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('validates contact inquiry payloads before calling DB', async () => {
    const res = await request(app).post('/api/v1/contact').send({ name: 'A', email: 'invalid' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks unconfigured or unauthenticated protected routes', async () => {
    const res = await request(app).get('/api/v1/dashboard/summary');
    expect([401, 503]).toContain(res.status);
    expect(res.body.error).toBeDefined();
  });
});
