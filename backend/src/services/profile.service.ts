import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/user.repository';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { User } from '@prisma/client';

export interface UpdateProfileDto {
  name?: string;
  email?: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export class ProfileService {
  async getProfile(userId: string): Promise<Omit<User, 'passwordHash' | 'refreshToken'>> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User');
    const { passwordHash: _ph, refreshToken: _rt, ...safe } = user;
    return safe;
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto
  ): Promise<Omit<User, 'passwordHash' | 'refreshToken'>> {
    // If changing email, ensure it is not already taken
    if (dto.email) {
      const existing = await userRepository.findByEmail(dto.email);
      if (existing && existing.id !== userId) {
        throw new ConflictError('That email address is already in use');
      }
    }

    const updated = await userRepository.updateProfile(userId, {
      ...(dto.name  && { name: dto.name.trim() }),
      ...(dto.email && { email: dto.email.toLowerCase().trim() }),
    });

    const { passwordHash: _ph, refreshToken: _rt, ...safe } = updated;
    return safe;
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User');

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Current password is incorrect');

    const newHash = await bcrypt.hash(dto.newPassword, 12);

    // Reuse updateProfile to set passwordHash directly via Prisma
    await (userRepository as unknown as {
      updatePasswordHash: (id: string, hash: string) => Promise<void>;
    }).updatePasswordHash?.(userId, newHash);

    // Fallback: use raw prisma
    const prisma = (await import('../config/database')).default;
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash } });
  }

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Password is incorrect');

    const prisma = (await import('../config/database')).default;
    await prisma.user.delete({ where: { id: userId } });
  }
}

export const profileService = new ProfileService();
