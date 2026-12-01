import dotenv from 'dotenv';
import { validateEnvironment } from './envValidator.js';

dotenv.config();

const env = validateEnvironment();

export const config = {
  isProduction: env.NODE_ENV === 'production',
  port: env.PORT,
  clientUrl: env.CLIENT_URL,
  databaseUrl: env.DATABASE_URL,
  directUrl: env.DIRECT_URL || env.DATABASE_URL,
  serveDocs: env.SERVE_DOCS,
  jwt: {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessExpiresIn: '15m',
    refreshExpiresDays: 7
  },
  ai: {
    enabled: Boolean(env.AI_ENABLED && (env.GROQ_API_KEY || env.NODE_ENV === 'test')),
    apiKey: env.GROQ_API_KEY || '',
    model: env.GROQ_MODEL,
    modelSummary: env.GROQ_MODEL_SUMMARY,
    rateLimitPerHour: env.AI_RATE_LIMIT_PER_HOUR
  }
};
