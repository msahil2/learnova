import { Router } from 'express';
import { profileController } from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { body } from 'express-validator';

const router = Router();

router.use(authenticate);

// GET /api/profile
router.get('/', profileController.getProfile.bind(profileController));

// PATCH /api/profile
router.patch(
  '/',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
    body('email')
      .optional()
      .trim()
      .isEmail().withMessage('Invalid email address')
      .normalizeEmail(),
  ],
  validate,
  profileController.updateProfile.bind(profileController)
);

// POST /api/profile/change-password
router.post(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Must contain an uppercase letter')
      .matches(/[0-9]/).withMessage('Must contain a number'),
  ],
  validate,
  profileController.changePassword.bind(profileController)
);

// DELETE /api/profile
router.delete(
  '/',
  [body('password').notEmpty().withMessage('Password confirmation required')],
  validate,
  profileController.deleteAccount.bind(profileController)
);

export default router;
