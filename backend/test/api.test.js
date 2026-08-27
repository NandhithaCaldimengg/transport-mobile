// Rely on global describe, it, expect provided by vitest --globals
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../index');

describe('API Routing & Security Middleware Tests', () => {
  it('GET /api/health should be publicly accessible', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/bookings should block request with 401 if token is missing', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('Authentication token required');
  });

  it('GET /api/bookings should block request with 403 if token is invalid', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', 'Bearer invalid_token_value_xyz');
    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('GET /api/bookings should block request with 403 if there is a tenant isolation breach', async () => {
    // Generate valid JWT token signed for TenantA
    const payload = {
      id: 'some_user_id',
      role: 'passenger',
      tenantId: 'TenantA'
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'zoho_clone_secret_key_2026', { expiresIn: '1h' });

    // Request with x-tenant-id header set to TenantB (spoofed tenant request)
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .set('x-tenant-id', 'TenantB');

    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe('Access Denied: Tenant isolation breach');
  });
});
