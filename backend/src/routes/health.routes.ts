import { Router } from 'express';
import { healthController } from '../controllers/health.controller';

const router = Router();

// GET /health        — liveness (Docker healthcheck, load balancer probe)
router.get('/', healthController.ping.bind(healthController));

// GET /health/ready  — readiness (checks DB, Ollama, memory)
router.get('/ready', healthController.ready.bind(healthController));

export default router;
