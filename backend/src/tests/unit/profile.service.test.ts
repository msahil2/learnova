process.env.DATABASE_URL           = 'postgresql://test:test@localhost/test';
process.env.JWT_ACCESS_SECRET      = 'test-access-secret-at-least-32-chars';
process.env.JWT_REFRESH_SECRET     = 'test-refresh-secret-at-least-32-chars';
process.env.AWS_ACCESS_KEY_ID      = 'test';
process.env.AWS_SECRET_ACCESS_KEY  = 'test';
process.env.AWS_S3_BUCKET_NAME     = 'test-bucket';

import { ProfileService } from '../../services/profile.service';
import { userRepository } from '../../repositories/user.repository';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../utils/errors';
import bcrypt from 'bcryptjs';

jest.mock('../../repositories/user.repository');
jest.mock('../../config/database', () => ({
  default: {
    user: {
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

const mockRepo = userRepository as jest.Mocked<typeof userRepository>;

describe('ProfileService', () => {
  let service: ProfileService;

  const hash = bcrypt.hashSync('Password1', 10);

  const baseUser = {
    id: 'user-1',
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: hash,
    refreshToken: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProfileService();
  });

  // ── getProfile ─────────────────────────────────────────────────────────
  describe('getProfile', () => {
    it('should return user without sensitive fields', async () => {
      mockRepo.findById.mockResolvedValue(baseUser);

      const result = await service.getProfile('user-1');

      expect(result.id).toBe('user-1');
      expect(result.name).toBe('Alice');
      expect((result as Record<string, unknown>).passwordHash).toBeUndefined();
      expect((result as Record<string, unknown>).refreshToken).toBeUndefined();
    });

    it('should throw NotFoundError when user does not exist', async () => {
      mockRepo.findById.mockResolvedValue(null);
      await expect(service.getProfile('ghost')).rejects.toThrow(NotFoundError);
    });
  });

  // ── updateProfile ──────────────────────────────────────────────────────
  describe('updateProfile', () => {
    it('should update name successfully', async () => {
      mockRepo.findByEmail.mockResolvedValue(null);
      const updated = { ...baseUser, name: 'Alice Updated' };
      mockRepo.updateProfile.mockResolvedValue(updated);

      const result = await service.updateProfile('user-1', { name: 'Alice Updated' });
      expect(result.name).toBe('Alice Updated');
    });

    it('should throw ConflictError when new email is taken by another user', async () => {
      const otherUser = { ...baseUser, id: 'user-2', email: 'taken@example.com' };
      mockRepo.findByEmail.mockResolvedValue(otherUser);

      await expect(
        service.updateProfile('user-1', { email: 'taken@example.com' })
      ).rejects.toThrow(ConflictError);
    });

    it('should allow updating own email', async () => {
      // findByEmail returns the same user (not a conflict)
      mockRepo.findByEmail.mockResolvedValue(baseUser);
      mockRepo.updateProfile.mockResolvedValue(baseUser);

      await expect(
        service.updateProfile('user-1', { email: 'alice@example.com' })
      ).resolves.not.toThrow();
    });

    it('should not call findByEmail when email is not in dto', async () => {
      mockRepo.updateProfile.mockResolvedValue(baseUser);

      await service.updateProfile('user-1', { name: 'New Name' });
      expect(mockRepo.findByEmail).not.toHaveBeenCalled();
    });
  });

  // ── changePassword ─────────────────────────────────────────────────────
  describe('changePassword', () => {
    beforeEach(() => {
      mockRepo.findById.mockResolvedValue(baseUser);
    });

    it('should throw UnauthorizedError for wrong current password', async () => {
      await expect(
        service.changePassword('user-1', {
          currentPassword: 'WrongPass1',
          newPassword: 'NewPass1',
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should succeed with correct current password', async () => {
      const prisma = (await import('../../config/database')).default;
      (prisma.user.update as jest.Mock).mockResolvedValue(baseUser);

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'Password1',
          newPassword: 'NewPassword1',
        })
      ).resolves.not.toThrow();
    });

    it('should throw NotFoundError when user does not exist', async () => {
      mockRepo.findById.mockResolvedValue(null);

      await expect(
        service.changePassword('ghost', {
          currentPassword: 'Password1',
          newPassword: 'NewPass1',
        })
      ).rejects.toThrow(NotFoundError);
    });
  });

  // ── deleteAccount ──────────────────────────────────────────────────────
  describe('deleteAccount', () => {
    it('should throw UnauthorizedError for wrong password', async () => {
      mockRepo.findById.mockResolvedValue(baseUser);

      await expect(
        service.deleteAccount('user-1', 'WrongPassword1')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should succeed with correct password', async () => {
      mockRepo.findById.mockResolvedValue(baseUser);
      const prisma = (await import('../../config/database')).default;
      (prisma.user.delete as jest.Mock).mockResolvedValue(baseUser);

      await expect(
        service.deleteAccount('user-1', 'Password1')
      ).resolves.not.toThrow();
    });
  });
});
