// Integration tests use supertest against the real Express app
// but with a mocked Prisma client.
process.env.NODE_ENV               = 'test';
process.env.JWT_ACCESS_SECRET      = 'test-access-secret-at-least-32-chars-long';
process.env.JWT_REFRESH_SECRET     = 'test-refresh-secret-at-least-32-chars-long';
process.env.JWT_ACCESS_EXPIRES_IN  = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.DATABASE_URL           = 'postgresql://test:test@localhost/test';
process.env.AWS_ACCESS_KEY_ID      = 'test';
process.env.AWS_SECRET_ACCESS_KEY  = 'test';
process.env.AWS_S3_BUCKET_NAME     = 'test-bucket';
process.env.CORS_ORIGIN            = 'http://localhost:5173';

import request from 'supertest';
import express from 'express';
import cors from 'cors';
import { json } from 'express';
import authRoutes from '../../routes/auth.routes';
import { errorHandler } from '../../middleware/error.middleware';
import { userRepository } from '../../repositories/user.repository';
import bcrypt from 'bcryptjs';

// Mock Prisma and repository
jest.mock('../../config/database', () => ({ default: { $connect: jest.fn(), $disconnect: jest.fn() } }));
jest.mock('../../repositories/user.repository');

const mockUserRepo = userRepository as jest.Mocked<typeof userRepository>;

// Build a minimal test app
function buildTestApp() {
  const app = express();
  app.use(json());
  app.use(cors());
  app.use('/api/auth', authRoutes);
  app.use(errorHandler);
  return app;
}

describe('Auth API Routes (Integration)', () => {
  const app = buildTestApp();

  const validUser = {
    id: 'user-123',
    name: 'Test User',
    email: 'test@example.com',
    passwordHash: '',
    refreshToken: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeAll(async () => {
    validUser.passwordHash = await bcrypt.hash('Password1', 12);
  });

  beforeEach(() => jest.clearAllMocks());

  // ── POST /api/auth/register ────────────────────────────────────────────
  describe('POST /api/auth/register', () => {
    it('should return 201 with user and tokens on valid input', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue(validUser);
      mockUserRepo.updateRefreshToken.mockResolvedValue(validUser);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@example.com', password: 'Password1' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.tokens.refreshToken).toBeDefined();
    });

    it('should return 400 when name is missing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'Password1' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toHaveProperty('name');
    });

    it('should return 400 for an invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'not-an-email', password: 'Password1' });

      expect(res.status).toBe(400);
      expect(res.body.errors).toHaveProperty('email');
    });

    it('should return 400 when password has no uppercase letter', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: 'password1' });

      expect(res.status).toBe(400);
      expect(res.body.errors).toHaveProperty('password');
    });

    it('should return 409 when email is already registered', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(validUser);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: 'Password1' });

      expect(res.status).toBe(409);
    });
  });

  // ── POST /api/auth/login ───────────────────────────────────────────────
  describe('POST /api/auth/login', () => {
    it('should return 200 with tokens on valid credentials', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(validUser);
      mockUserRepo.updateRefreshToken.mockResolvedValue(validUser);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'Password1' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens).toBeDefined();
    });

    it('should return 401 for wrong password', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(validUser);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'WrongPass1' });

      expect(res.status).toBe(401);
    });

    it('should return 401 for non-existent email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ghost@example.com', password: 'Password1' });

      expect(res.status).toBe(401);
    });

    it('should return 400 when email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: 'Password1' });

      expect(res.status).toBe(400);
    });
  });

  // ── POST /api/auth/refresh ─────────────────────────────────────────────
  describe('POST /api/auth/refresh', () => {
    it('should return 400 when refreshToken is not provided', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({});

      expect(res.status).toBe(400);
    });
  });
});
