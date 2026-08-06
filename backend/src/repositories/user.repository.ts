import { User } from '@prisma/client';
import prisma from '../config/database';

export class UserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<User> {
    return prisma.user.create({ data });
  }

  async updateRefreshToken(userId: string, refreshToken: string | null): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: { refreshToken },
    });
  }

  async findByRefreshToken(refreshToken: string): Promise<User | null> {
    return prisma.user.findFirst({ where: { refreshToken } });
  }

  async updateProfile(userId: string, data: Partial<Pick<User, 'name' | 'email'>>): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data,
    });
  }
}

export const userRepository = new UserRepository();
