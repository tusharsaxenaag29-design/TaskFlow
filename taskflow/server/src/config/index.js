import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'default-access-secret-taskflow-1234567890',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-taskflow-1234567890',
    accessExpiresIn: '15m',
    refreshExpiresDays: 7
  },
  ai: {
    enabled: process.env.AI_ENABLED === 'true' || process.env.AI_ENABLED === true,
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    modelSummary: process.env.GROQ_MODEL_SUMMARY || process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    rateLimitPerHour: parseInt(process.env.AI_RATE_LIMIT_PER_HOUR || '30', 10)
  }
};
