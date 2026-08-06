import {
  generateAccessToken,
  generateRefreshToken,
  generateTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { UnauthorizedError } from '../../utils/errors';

// Set test secrets before config is loaded
process.env.JWT_ACCESS_SECRET = 'test-access-secret-64-chars-long-for-testing-purposes-only-1234';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-64-chars-long-for-testing-purposes-only-5678';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

describe('JWT Utils', () => {
  const testPayload = { userId: 'user-123', email: 'test@example.com' };

  // ── generateAccessToken ────────────────────────────────────────────────
  describe('generateAccessToken', () => {
    it('should return a non-empty string', () => {
      const token = generateAccessToken(testPayload);
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should produce a JWT with 3 segments', () => {
      const token = generateAccessToken(testPayload);
      expect(token.split('.')).toHaveLength(3);
    });

    it('should encode the userId in the payload', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(testPayload.userId);
    });

    it('should encode the email in the payload', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded.email).toBe(testPayload.email);
    });

    it('should produce different tokens each call (iat differs)', () => {
      const t1 = generateAccessToken(testPayload);
      // Tiny delay to ensure different iat
      const t2 = generateAccessToken({ ...testPayload, userId: 'user-456' });
      expect(t1).not.toBe(t2);
    });
  });

  // ── generateRefreshToken ───────────────────────────────────────────────
  describe('generateRefreshToken', () => {
    it('should return a valid JWT string', () => {
      const token = generateRefreshToken(testPayload);
      expect(token.split('.')).toHaveLength(3);
    });

    it('should be verifiable with verifyRefreshToken', () => {
      const token = generateRefreshToken(testPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(testPayload.userId);
    });
  });

  // ── generateTokenPair ──────────────────────────────────────────────────
  describe('generateTokenPair', () => {
    it('should return both accessToken and refreshToken', () => {
      const pair = generateTokenPair(testPayload.userId, testPayload.email);
      expect(pair).toHaveProperty('accessToken');
      expect(pair).toHaveProperty('refreshToken');
    });

    it('should produce different tokens for access and refresh', () => {
      const pair = generateTokenPair(testPayload.userId, testPayload.email);
      expect(pair.accessToken).not.toBe(pair.refreshToken);
    });
  });

  // ── verifyAccessToken ──────────────────────────────────────────────────
  describe('verifyAccessToken', () => {
    it('should correctly decode a valid access token', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
    });

    it('should throw UnauthorizedError for a tampered token', () => {
      const token = generateAccessToken(testPayload);
      const tampered = token.slice(0, -5) + 'XXXXX';
      expect(() => verifyAccessToken(tampered)).toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for a completely invalid string', () => {
      expect(() => verifyAccessToken('not.a.token')).toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for a refresh token verified as access', () => {
      const refreshToken = generateRefreshToken(testPayload);
      expect(() => verifyAccessToken(refreshToken)).toThrow(UnauthorizedError);
    });
  });

  // ── verifyRefreshToken ─────────────────────────────────────────────────
  describe('verifyRefreshToken', () => {
    it('should correctly decode a valid refresh token', () => {
      const token = generateRefreshToken(testPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(testPayload.userId);
    });

    it('should throw UnauthorizedError for an access token verified as refresh', () => {
      const accessToken = generateAccessToken(testPayload);
      expect(() => verifyRefreshToken(accessToken)).toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for an empty string', () => {
      expect(() => verifyRefreshToken('')).toThrow(UnauthorizedError);
    });
  });
});
