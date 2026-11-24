/**
 * outputGuard.js
 * Safely parses LLM JSON outputs and validates them against Zod schemas.
 * Retries once on failure; if still failing, throws a 503 error.
 * STRICT RULE: No Prisma access.
 */

export const executeWithGuard = async ({ callModel, zodSchema }) => {
  let attempts = 0;
  const maxAttempts = 2;
  let lastError = null;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const rawOutput = await callModel(attempts);
      if (!rawOutput || typeof rawOutput !== 'string') {
        throw new Error('Empty response from AI model');
      }

      // Parse JSON safely
      let parsed;
      try {
        parsed = JSON.parse(rawOutput.trim());
      } catch (parseErr) {
        throw new Error(`Invalid JSON syntax: ${parseErr.message}`);
      }

      // Validate against Zod schema
      const validated = zodSchema.parse(parsed);
      return {
        data: validated,
        attempts
      };
    } catch (err) {
      lastError = err;
      console.warn(`[AIGuard] Attempt ${attempts} failed: ${err.message}`);
    }
  }

  const error = new Error('AI service failed validation or timed out');
  error.status = 503;
  error.error = 'AI unavailable';
  error.details = ['AI service failed validation or timed out'];
  throw error;
};
