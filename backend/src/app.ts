import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { config } from './config/env';
import { logger } from './config/logger';
import prisma from './config/database';
import { sseService } from './services/sse.service';

// Middleware
import { requestId }       from './middleware/request-id.middleware';
import { httpLogger }      from './middleware/http-logger.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { generalLimiter, authLimiter, aiLimiter, uploadLimiter, searchLimiter }
  from './middleware/rate-limit.middleware';

// Routes
import authRoutes      from './routes/auth.routes';
import documentRoutes  from './routes/document.routes';
import chatRoutes      from './routes/chat.routes';
import studyRoutes     from './routes/study.routes';
import analyticsRoutes from './routes/analytics.routes';
import searchRoutes    from './routes/search.routes';
import sseRoutes       from './routes/sse.routes';
import profileRoutes   from './routes/profile.routes';
import healthRoutes    from './routes/health.routes';

const app = express();

// ── Security ─────────────────────────────────────────────────────────────────
app.set('trust proxy', 1); // trust first proxy for rate-limit IP

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow S3 iframe
  contentSecurityPolicy: false, // set manually if needed
}));

app.use(cors({
  origin: config.CORS_ORIGIN,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
}));

// ── Request tracing ───────────────────────────────────────────────────────────
app.use(requestId);

// ── Logging ──────────────────────────────────────────────────────────────────
if (config.NODE_ENV === 'production') {
  app.use(httpLogger);
} else {
  app.use(morgan('dev'));
}

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Health (no rate limit — used by Docker/k8s) ───────────────────────────────
app.use('/health', healthRoutes);

// ── General API rate limit ────────────────────────────────────────────────────
app.use('/api', generalLimiter);

// ── Routes with per-endpoint rate limits ──────────────────────────────────────
app.use('/api/auth',      authLimiter,   authRoutes);
app.use('/api/documents', uploadLimiter, documentRoutes); // upload limit
app.use('/api/chats',     aiLimiter,     chatRoutes);     // LLM calls
app.use('/api/study',     aiLimiter,     studyRoutes);    // LLM calls
app.use('/api/search',    searchLimiter, searchRoutes);   // embedding calls
app.use('/api/analytics', analyticsRoutes);
app.use('/api/events',    sseRoutes);
app.use('/api/profile',   profileRoutes);

// ── 404 & Error ───────────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Server startup ────────────────────────────────────────────────────────────
async function bootstrap(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info('✅ Database connected');

    const server = app.listen(config.PORT, () => {
      logger.info(`🚀 Learnova API → http://localhost:${config.PORT}`);
      logger.info(`📦 Environment: ${config.NODE_ENV}`);
      logger.info(`🤖 Ollama: ${config.OLLAMA_BASE_URL} (${config.OLLAMA_MODEL})`);
    });

    // Start SSE heartbeat
    const heartbeat = sseService.startHeartbeat(30_000);

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received — shutting down`);
      clearInterval(heartbeat);
      server.close(async () => {
        await prisma.$disconnect();
        logger.info('Server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

  } catch (err) {
    logger.error('❌ Server startup failed', { err });
    process.exit(1);
  }
}

bootstrap();
export default app;
