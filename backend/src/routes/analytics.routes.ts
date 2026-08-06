import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

// GET /api/analytics/dashboard
router.get('/dashboard', analyticsController.getDashboard.bind(analyticsController));

export default router;
