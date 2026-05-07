const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis').RedisStore;
const redisClient = require('../utils/redisClient');

/**
 * Generic API Rate Limiter mapping across all routes.
 * 100 requests every 15 minutes by IP.
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: 'api-rl:',
  }),
  message: { success: false, error: { message: 'Too many requests, please try again later.' } },
});

/**
 * Strict Transfer-Specific Rate Limiter.
 * 5 requests every minute BOUND solely to the User's ID rather than the IP to avoid proxy tunneling.
 */
const transferLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false }, // suppress v8 keyGenerator IP validation warning
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: 'transfer-rl:',
  }),
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { success: false, error: { message: 'Transfer limit reached. Maximum 5 requests allowed per minute.' } },
});

module.exports = {
  globalLimiter,
  transferLimiter,
};
