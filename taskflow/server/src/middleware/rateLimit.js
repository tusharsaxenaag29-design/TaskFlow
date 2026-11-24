import rateLimit from 'express-rate-limit';

// Login rate limiter: 5 attempts per minute per IP
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      details: ['Too many login attempts. Please try again after 1 minute.']
    });
  }
});

// AI rate limiter: 30 calls per user per hour
export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => {
    return req.user ? `user-${req.user.id}` : (req.ip || 'anonymous');
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      details: ['AI request limit reached (30 requests per hour).']
    });
  }
});

// Summary rate limiter: 5 per project per hour
export const summaryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => {
    const projectId = req.body.projectId || req.params.projectId || req.params.id;
    return `project-summary-${projectId}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      details: ['Project summary limit reached (5 per hour).']
    });
  }
});
