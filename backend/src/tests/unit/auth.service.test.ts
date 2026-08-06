// Mock environment before any imports
process.env.JWT_ACCESS_SECRET  = 'test-access-secret-at-least-32-chars-long-for-testing';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-chars-long-for-testing';
process.env.JWT_ACCESS_EXPIRES_IN  = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.DATABASE_URL       = 'postgresql://test:test@localhost/test';
process.env.AWS_ACCESS_KEY_ID      = 'test';
process.env.AWS_SECRET_ACCESS_KEY  = 'test';
process.env.AWS_S3_BUCKET_NAME     = 'test-bucket';

import { AuthService } from '../../services/auth.service';
import { userRepository } from '../../repositories/user.repository';
import { ConflictError, UnauthorizedError } from '../../utils/errors';
import bcrypt from 'bcryptjs';

// ── Mock the repository ────────────────────────────────────────────────────
jest.mock('../../repositories/user.repository');
jest.mock('../../config/database', () => ({ default: {} }));

const mockUserRepo = userRepository as jest.Mocked<typeof userRepository>;

describe('AuthService', () => {
  let service: AuthService;

  const baseUser = {
    id: 'user-uuid-1',
    name: 'Jane Doe',
    email: 'jane@example.com',
    passwordHash: '',
    refreshToken: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    service = new AuthService();
    // Pre-hash a known password
    baseUser.passwordHash = await bcrypt.hash('Password1', 12);
  });

  // ── register ──────────────────────────────────────────────────────────
  describe('register', () => {
    it('should create a new user and return token pair', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue(baseUser);
      mockUserRepo.updateRefreshToken.mockResolvedValue(baseUser);

      const result = await service.register({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password1',
      });

      expect(result.user.email).toBe('jane@example.com');
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
      // Sensitive fields must not leak
      expect((result.user as Record<string, unknown>).passwordHash).toBeUndefined();
      expect((result.user as Record<string, unknown>).refreshToken).toBeUndefined();
    });

    it('should throw ConflictError when email already exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(baseUser);

      await expect(
        service.register({ name: 'Jane', email: 'jane@example.com', password: 'Password1' })
      ).rejects.toThrow(ConflictError);
    });

    it('should hash the password before storing', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.updateRefreshToken.mockResolvedValue(baseUser);

      let capturedHash = '';
      mockUserRepo.create.mockImplementation(async (data) => {
        capturedHash = data.passwordHash;
        return { ...baseUser, passwordHash: capturedHash };
      });

      await service.register({ name: 'Jane', email: 'jane@example.com', password: 'Password1' });

      expect(capturedHash).not.toBe('Password1');
      expect(await bcrypt.compare('Password1', capturedHash)).toBe(true);
    });
  });

  // ── login ──────────────────────────────────────────────────────────────
  describe('login', () => {
    it('should return user and tokens for valid credentials', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(baseUser);
      mockUserRepo.updateRefreshToken.mockResolvedValue(baseUser);

      const result = await service.login({ email: 'jane@example.com', password: 'Password1' });

      expect(result.user.id).toBe(baseUser.id);
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should throw UnauthorizedError for unknown email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({ email: 'ghost@example.com', password: 'Password1' })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for wrong password', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(baseUser);

      await expect(
        service.login({ email: 'jane@example.com', password: 'WrongPass1' })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should use the same generic error for both wrong email and wrong password', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      const errNoEmail = await service.login({ email: 'x@x.com', password: 'P' }).catch((e) => e);

      mockUserRepo.findByEmail.mockResolvedValue(baseUser);
      const errWrongPw = await service.login({ email: 'jane@example.com', password: 'Wrong' }).catch((e) => e);

      // Same message — prevents user enumeration
      expect(errNoEmail.message).toBe(errWrongPw.message);
    });
  });

  // ── logout ─────────────────────────────────────────────────────────────
  describe('logout', () => {
    it('should clear the refresh token in the database', async () => {
      mockUserRepo.updateRefreshToken.mockResolvedValue({ ...baseUser, refreshToken: null });

      await service.logout('user-uuid-1');

      expect(mockUserRepo.updateRefreshToken).toHaveBeenCalledWith('user-uuid-1', null);
    });
  });
});
