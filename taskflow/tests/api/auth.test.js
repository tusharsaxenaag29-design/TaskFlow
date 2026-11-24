import request from 'supertest';
import app from '../../server/src/app.js';
import { prisma } from '../../server/src/config/prisma.js';

describe('Authentication API', () => {
  let demoToken = '';
  let demoCookie = '';

  beforeAll(async () => {
    // Ensure test environment is connected
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('GET /api/health', () => {
    it('should return health status and AI state', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(typeof res.body.aiEnabled).toBe('boolean');
    });
  });

  describe('POST /api/auth/signup', () => {
    const testEmail = `testuser_${Date.now()}@taskflow.com`;

    it('should reject signup with invalid data', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'A',
          email: 'invalid-email',
          password: '123'
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error', 'Validation failed');
      expect(Array.isArray(res.body.details)).toBe(true);
      expect(res.body.details.length).toBeGreaterThan(0);
    });

    it('should successfully register a new user and set refresh cookie', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test Signup User',
          email: testEmail,
          password: 'password123'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toMatchObject({
        name: 'Test Signup User',
        email: testEmail
      });
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toContain('refreshToken');
    });

    it('should reject signup with existing email with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Duplicate User',
          email: testEmail,
          password: 'password123'
        });

      expect(res.status).toBe(409);
      expect(res.body).toHaveProperty('error', 'Conflict');
      expect(Array.isArray(res.body.details)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should reject login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'demo@taskflow.com',
          password: 'wrongpassword'
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
      expect(res.body.details).toContain('Invalid email or password');
    });

    it('should reject login for non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@taskflow.com',
          password: 'password123'
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    it('should login demo user successfully and return token + cookie', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'demo@taskflow.com',
          password: 'demo1234'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe('demo@taskflow.com');
      expect(res.headers['set-cookie']).toBeDefined();

      demoToken = res.body.token;
      demoCookie = res.headers['set-cookie'][0];
    });
  });

  describe('GET /api/auth/me', () => {
    it('should reject request without token with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    it('should reject request with invalid token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token-string');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    it('should return current user with valid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${demoToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('demo@taskflow.com');
      expect(res.body.user.name).toBe('Demo User');
    });
  });

  describe('POST /api/auth/refresh & Token Rotation', () => {
    it('should reject refresh without cookie', async () => {
      const res = await request(app).post('/api/auth/refresh');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    it('should rotate token when valid refresh cookie is provided', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [demoCookie]);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.headers['set-cookie']).toBeDefined();

      const newCookie = res.headers['set-cookie'][0];
      expect(newCookie).not.toBe(demoCookie);

      // Re-using the old demoCookie must now be rejected because it was revoked
      const reuseRes = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [demoCookie]);

      expect(reuseRes.status).toBe(401);
      expect(reuseRes.body.details).toContain('Invalid, expired or revoked refresh token');
    });
  });

  describe('PATCH /api/auth/me', () => {
    const testUserEmail = `patchuser_${Date.now()}@taskflow.com`;
    let userToken = '';
    let userCookie = '';

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Patch Test',
          email: testUserEmail,
          password: 'oldPassword123'
        });
      userToken = res.body.token;
      userCookie = res.headers['set-cookie'][0];
    });

    it('should update user name', async () => {
      const res = await request(app)
        .patch('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated Patch Name' });

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Updated Patch Name');
    });

    it('should fail password update if current password is wrong', async () => {
      const res = await request(app)
        .patch('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'wrongOldPassword',
          newPassword: 'newValidPassword123'
        });

      expect(res.status).toBe(400);
      expect(res.body.details).toContain('Current password is incorrect');
    });

    it('should update password and revoke refresh tokens', async () => {
      const res = await request(app)
        .patch('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'oldPassword123',
          newPassword: 'newValidPassword123'
        });

      expect(res.status).toBe(200);

      // Verify that old refresh token is revoked
      const refreshRes = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [userCookie]);

      expect(refreshRes.status).toBe(401);

      // Verify login with new password works
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUserEmail,
          password: 'newValidPassword123'
        });

      expect(loginRes.status).toBe(200);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should revoke refresh token and clear cookie', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'demo@taskflow.com',
          password: 'demo1234'
        });

      const cookie = loginRes.headers['set-cookie'][0];

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', [cookie]);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Logged out successfully');

      // Subsequent refresh with same cookie should fail
      const refreshRes = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [cookie]);

      expect(refreshRes.status).toBe(401);
    });
  });
});
