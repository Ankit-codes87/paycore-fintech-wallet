const redisClient = require('../utils/redisClient');

/**
 * Idempotency Middleware utilizing Centralized Redis.
 * Caches and replays response by combining User ID and Idempotency-Key header.
 */
const idempotency = async (req, res, next) => {
  const key = req.headers['idempotency-key'];

  if (!key) {
    return next(); // Proceed directly if no idempotency key provided
  }

  // Ensure requests are authenticated before caching to avoid key collisions between users
  const userId = req.user?.id || 'anonymous';
  const cacheKey = `idempotency:${userId}:${key}`;

  try {
    // 1. Check if we already have a successful response cached
    const cachedResponse = await redisClient.get(cacheKey);

    if (cachedResponse) {
      const parsed = JSON.parse(cachedResponse);
      return res.status(parsed.status).json(parsed.body);
    }

    // 2. We don't have a cached response, intercept the res.json to cache it out.
    const originalJson = res.json.bind(res);

    res.json = (body) => {
      // We only cache successful mutation responses (2xx).
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const payload = JSON.stringify({
          status: res.statusCode,
          body
        });

        // Store idempotency cache for 24 hours
        redisClient.setex(cacheKey, 60 * 60 * 24, payload).catch(err => {
          console.error('[Redis] Failed to save idempotency key:', err);
        });
      }

      // Chain back to original express json payload responder
      return originalJson(body);
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = idempotency;
