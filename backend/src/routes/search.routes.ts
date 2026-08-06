import { Router } from 'express';
import { searchController } from '../controllers/search.controller';
import { authenticate } from '../middleware/auth.middleware';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.use(authenticate);

// GET /api/search?q=photosynthesis&mode=hybrid&topK=8
router.get(
  '/',
  [
    query('q')
      .trim()
      .notEmpty().withMessage('Search query is required')
      .isLength({ min: 2, max: 500 }).withMessage('Query must be 2–500 characters'),
    query('mode')
      .optional()
      .isIn(['semantic', 'keyword', 'hybrid']).withMessage('Mode must be semantic, keyword, or hybrid'),
    query('topK')
      .optional()
      .isInt({ min: 1, max: 20 }).withMessage('topK must be between 1 and 20').toInt(),
  ],
  validate,
  searchController.search.bind(searchController)
);

export default router;
