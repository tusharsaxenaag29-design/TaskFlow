import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import columnRoutes from './routes/columnRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

// Security headers
app.use(helmet());

// CORS configuration locked to CLIENT_URL
app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, postman) in development
    if (!origin || origin === config.clientUrl || origin === 'http://localhost:5173') {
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

// Readiness and health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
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

// Catch-all 404 handler for unrecognized routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    details: [`Route ${req.method} ${req.originalUrl} not found`]
  });
});

// Central error handler
app.use(errorHandler);

// Start server if run directly
if (process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    console.log(`TaskFlow Server running on http://localhost:${config.port}`);
    console.log(`AI enabled: ${config.ai.enabled}`);
  });
}

export default app;
