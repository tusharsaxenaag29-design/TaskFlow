import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
});

export async function checkDatabaseConnection(maxRetries = 3, baseBackoffMs = 1500) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      logger.info('Database connection established successfully');
      return true;
    } catch (err) {
      const isLastAttempt = attempt === maxRetries;
      const backoff = baseBackoffMs * attempt;
      logger.warn(
        `Database connection attempt ${attempt}/${maxRetries} failed${
          isLastAttempt ? ' - all retries exhausted' : `, retrying in ${backoff}ms...`
        }`
      );
      if (isLastAttempt) {
        logger.error('CRITICAL: Unable to reach database. Check network connectivity and DATABASE_URL.');
        if (process.env.NODE_ENV === 'production') {
          throw new Error('Database connection failed on startup');
        }
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, backoff));
    }
  }
}
