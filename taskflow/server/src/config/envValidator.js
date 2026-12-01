import { z } from 'zod';
import { logger } from '../utils/logger.js';

const DISALLOWED_PLACEHOLDERS = [
  'change-this',
  'your-jwt-secret',
  'placeholder',
  'default-access-secret',
  'default-refresh-secret',
  'secret123'
];

export function validateEnvironment() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // In development and test, provide safe fallbacks and never block startup
    return {
      NODE_ENV: process.env.NODE_ENV || 'development',
      PORT: parseInt(process.env.PORT || '5000', 10),
      DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/taskflow',
      DIRECT_URL: process.env.DIRECT_URL || process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/taskflow',
      CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
      JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'dev-jwt-access-secret-taskflow-min-32-chars-long!',
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev-jwt-refresh-secret-taskflow-min-32-chars-long!',
      GROQ_API_KEY: process.env.GROQ_API_KEY || '',
      GROQ_MODEL: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      GROQ_MODEL_SUMMARY: process.env.GROQ_MODEL_SUMMARY || 'llama-3.3-70b-versatile',
      AI_ENABLED: process.env.AI_ENABLED === 'true' || process.env.AI_ENABLED === true,
      AI_RATE_LIMIT_PER_HOUR: parseInt(process.env.AI_RATE_LIMIT_PER_HOUR || '30', 10),
      SERVE_DOCS: process.env.SERVE_DOCS === 'true'
    };
  }

  // Production validation schema
  const productionSchema = z.object({
    NODE_ENV: z.literal('production'),
    PORT: z.coerce.number().default(5000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required in production').refine(
      (url) => url.startsWith('postgres://') || url.startsWith('postgresql://'),
      'DATABASE_URL must be a valid PostgreSQL connection string'
    ),
    DIRECT_URL: z.string().optional(),
    CLIENT_URL: z.string().url('CLIENT_URL must be a valid URL in production'),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters in production').refine(
      (val) => !DISALLOWED_PLACEHOLDERS.some((p) => val.toLowerCase().includes(p)),
      'JWT_ACCESS_SECRET must not contain default or placeholder values'
    ),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters in production').refine(
      (val) => !DISALLOWED_PLACEHOLDERS.some((p) => val.toLowerCase().includes(p)),
      'JWT_REFRESH_SECRET must not contain default or placeholder values'
    ),
    GROQ_API_KEY: z.string().optional().default(''),
    GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
    GROQ_MODEL_SUMMARY: z.string().default('llama-3.3-70b-versatile'),
    AI_ENABLED: z.coerce.boolean().default(true),
    AI_RATE_LIMIT_PER_HOUR: z.coerce.number().default(30),
    SERVE_DOCS: z.coerce.boolean().default(false)
  });

  const result = productionSchema.safeParse(process.env);

  if (!result.success) {
    const errorMessages = result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
    logger.error('Production environment validation failed:', {
      error: errorMessages.join('; ')
    });
    // Never print secret values or connection strings
    console.error('CRITICAL: Server configuration invalid for production. Refusing to start.');
    errorMessages.forEach((msg) => console.error(`  - ${msg}`));
    process.exit(1);
  }

  return result.data;
}
