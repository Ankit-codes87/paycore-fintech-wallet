const retry = require('async-retry');

/**
 * Wraps a generic database Promise block into an interactive backoff retry.
 * Excellent for wrapping Prisma $transaction scopes against deadlocks 
 * or serialization timeouts in production clusters.
 */
const dbRetry = async (dbOperation) => {
  return await retry(
    async (bail, attempt) => {
      try {
        return await dbOperation();
      } catch (error) {
        // Prisma transaction serialization failure or transaction-aborted errors
        const transientErrors = ['P2034', 'P2028', 'P2024'];
        
        if (error.code && transientErrors.includes(error.code)) {
          console.warn(`[dbRetry] Transient DB Error (${error.code}). Retrying attempt ${attempt}...`);
          throw error; // Let async-retry catch and trigger backoff wait interval
        }
        
        // Permanent error (Insufficient funds, user not found, auth validation) -> bubble instantly
        bail(error);
      }
    },
    {
      retries: 3,
      minTimeout: 200,
      factor: 2, // Scales exponentially: 200ms -> 400ms -> 800ms
    }
  );
};

module.exports = dbRetry;
