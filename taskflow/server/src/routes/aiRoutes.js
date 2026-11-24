import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { aiLimiter, summaryLimiter } from '../middleware/rateLimit.js';
import * as aiController from '../controllers/aiController.js';
import {
  parseTaskBodySchema,
  breakdownBodySchema,
  suggestBodySchema,
  summaryBodySchema
} from '../validators/ai.js';

const router = Router();

// Natural-language task creation (Quick-Add) - max 500 chars
router.post(
  '/parse-task',
  auth,
  requireRole(['OWNER', 'MEMBER']),
  aiLimiter,
  validate({ body: parseTaskBodySchema }),
  aiController.parseTask
);

// Goal breakdown into 4-8 subtasks - max 300 chars
router.post(
  '/breakdown',
  auth,
  requireRole(['OWNER', 'MEMBER']),
  aiLimiter,
  validate({ body: breakdownBodySchema }),
  aiController.breakdown
);

// Smart suggestions for priority and labels - max 2000 chars
router.post(
  '/suggest',
  auth,
  requireRole(['OWNER', 'MEMBER']),
  aiLimiter,
  validate({ body: suggestBodySchema }),
  aiController.suggest
);

// Project weekly summary - 5 per project per hour
router.post(
  '/summary',
  auth,
  requireRole(['OWNER', 'MEMBER']),
  aiLimiter,
  summaryLimiter,
  validate({ body: summaryBodySchema }),
  aiController.summary
);

export default router;
