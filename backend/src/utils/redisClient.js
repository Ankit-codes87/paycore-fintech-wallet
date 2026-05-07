const Redis = require('ioredis');
const config = require('../config');

// Singleton Redis Instance for caching, idempotency, and rate limiting
const redisClient = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
  lazyConnect: true,
});

redisClient.on('connect', () => console.log('✅ Redis utility connected'));
redisClient.on('error', (err) => console.error('❌ Redis utility connection error:', err.message));

module.exports = redisClient;
