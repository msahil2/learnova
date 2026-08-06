import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
} from '../validators/auth.validator';

const router = Router();

// POST /api/auth/register
router.post('/register', registerValidator, validate, authController.register.bind(authController));

// POST /api/auth/login
router.post('/login', loginValidator, validate, authController.login.bind(authController));

// POST /api/auth/refresh
router.post('/refresh', refreshTokenValidator, validate, authController.refreshToken.bind(authController));

// POST /api/auth/logout  [protected]
router.post('/logout', authenticate, authController.logout.bind(authController));

// GET /api/auth/me  [protected]
router.get('/me', authenticate, authController.getProfile.bind(authController));

export default router;
