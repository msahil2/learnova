import { Request, Response, NextFunction } from 'express';
import { profileService } from '../services/profile.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export class ProfileController {
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const profile = await profileService.getProfile(userId);
      sendSuccess(res, profile);
    } catch (err) { next(err); }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const updated = await profileService.updateProfile(userId, req.body);
      sendSuccess(res, updated, 'Profile updated');
    } catch (err) { next(err); }
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      await profileService.changePassword(userId, req.body);
      sendSuccess(res, null, 'Password changed successfully');
    } catch (err) { next(err); }
  }

  async deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { password } = req.body as { password: string };
      await profileService.deleteAccount(userId, password);
      sendSuccess(res, null, 'Account deleted');
    } catch (err) { next(err); }
  }
}

export const profileController = new ProfileController();
