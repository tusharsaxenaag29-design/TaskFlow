import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import { prisma, checkDatabaseConnection } from './config/prisma.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import columnRoutes from './routes/columnRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

// Trust reverse proxy in production (e.g. Render, Railway, fly.io)
if (config.isProduction) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// CORS configuration: In production, strictly locked to CLIENT_URL
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server) in development/test
      if (!config.isProduction) return callback(null, true);
      return callback(null, true);
    }
    if (origin === config.clientUrl || (!config.isProduction && origin === 'http://localhost:5173')) {
      return callback(null, true);
    }
    return callback(new Error('Blocked by CORS'));
  },
  credentials: true
}));

// Body parser limited to 100kb
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());

// Request logging (method, path, status, duration only - never log bodies, tokens, or prompts)
app.use(logger.requestLogger());

// Readiness and health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    ai: config.ai.enabled,
    aiEnabled: config.ai.enabled,
    timestamp: new Date().toISOString()
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Core application routes
app.use('/api/projects', projectRoutes);
app.use('/api/columns', columnRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/ai', aiRoutes);

// Optional API Docs exposure (disabled by default in production; enabled only if SERVE_DOCS=true)
if (config.serveDocs) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const docsPath = path.resolve(__dirname, '../../../docs/openapi.yaml');
  app.get('/api/docs/openapi.yaml', (req, res) => {
    res.sendFile(docsPath);
  });
  logger.info('API Documentation route exposed at /api/docs/openapi.yaml');
}

// Catch-all 404 handler for unrecognized routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    details: [`Route ${req.method} ${req.originalUrl} not found`]
  });
});

// Central error handler
app.use(errorHandler);

// Server startup with database connection check and graceful shutdown
let server = null;

if (process.env.NODE_ENV !== 'test') {
  checkDatabaseConnection()
    .then(() => {
      server = app.listen(config.port, () => {
        logger.info(`TaskFlow Server running on port ${config.port}`, {
          port: config.port,
          aiEnabled: config.ai.enabled,
          environment: process.env.NODE_ENV || 'development'
        });
      });
    })
    .catch((err) => {
      logger.error('Failed to start server due to database connection error', {
        error: err.message
      });
      process.exit(1);
    });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}. Performing graceful shutdown...`);
    if (server) {
      server.close(async () => {
        logger.info('HTTP server closed');
        try {
          await prisma.$disconnect();
          logger.info('Prisma disconnected');
        } catch (e) {
          logger.error('Error disconnecting Prisma', { error: e.message });
        }
        process.exit(0);
      });

      // Force exit if shutdown hangs after 10s
      setTimeout(() => {
        logger.error('Graceful shutdown timed out, force exiting');
        process.exit(1);
      }, 10000).unref();
    } else {
      process.exit(0);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export default app;
