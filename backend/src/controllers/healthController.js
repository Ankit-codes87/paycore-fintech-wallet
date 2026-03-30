const prisma = require('../config/database');
const redis = require('../config/redis');

/**
 * Health check controller — verifies DB and Redis connectivity.
 */
const healthCheck = async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {},
  };

  // Check PostgreSQL
  try {
    await prisma.$queryRaw`SELECT 1`;
    health.services.database = { status: 'connected' };
  } catch (err) {
    health.status = 'degraded';
    health.services.database = { status: 'disconnected', error: err.message };
  }

  // Check Redis
  try {
    await redis.ping();
    health.services.redis = { status: 'connected' };
  } catch (err) {
    health.status = 'degraded';
    health.services.redis = { status: 'disconnected', error: err.message };
  }

  const httpStatus = health.status === 'ok' ? 200 : 503;
  res.status(httpStatus).json(health);
};

module.exports = { healthCheck };
