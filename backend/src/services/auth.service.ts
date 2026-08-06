import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/user.repository';
import { generateTokenPair, verifyRefreshToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { RegisterDto, LoginDto, TokenPair } from '../types';
import { User } from '@prisma/client';

export class AuthService {
  async register(dto: RegisterDto): Promise<{ user: Omit<User, 'passwordHash' | 'refreshToken'>; tokens: TokenPair }> {
    const existing = await userRepository.findByEmail(dto.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await userRepository.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    const tokens = generateTokenPair(user.id, user.email);

    await userRepository.updateRefreshToken(user.id, tokens.refreshToken);

    const { passwordHash: _ph, refreshToken: _rt, ...safeUser } = user;

    return { user: safeUser, tokens };
  }

  async login(dto: LoginDto): Promise<{ user: Omit<User, 'passwordHash' | 'refreshToken'>; tokens: TokenPair }> {
    const user = await userRepository.findByEmail(dto.email);
    if (!user) {
      // Generic message to prevent user enumeration
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = generateTokenPair(user.id, user.email);
    await userRepository.updateRefreshToken(user.id, tokens.refreshToken);

    const { passwordHash: _ph, refreshToken: _rt, ...safeUser } = user;

    return { user: safeUser, tokens };
  }

  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    const payload = verifyRefreshToken(refreshToken);

    const user = await userRepository.findByRefreshToken(refreshToken);
    if (!user) {
      throw new UnauthorizedError('Refresh token has been revoked');
    }

    if (user.id !== payload.userId) {
      throw new UnauthorizedError('Token mismatch');
    }

    const tokens = generateTokenPair(user.id, user.email);
    await userRepository.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await userRepository.updateRefreshToken(userId, null);
  }

  async getProfile(userId: string): Promise<Omit<User, 'passwordHash' | 'refreshToken'>> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    const { passwordHash: _ph, refreshToken: _rt, ...safeUser } = user;
    return safeUser;
  }
}

export const authService = new AuthService();
