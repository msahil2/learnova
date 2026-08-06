import { Router } from 'express';
import { sseController } from '../controllers/sse.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// GET /api/events — persistent SSE stream (no rate limit applied here)
router.get('/', authenticate, sseController.subscribe.bind(sseController));

export default router;
