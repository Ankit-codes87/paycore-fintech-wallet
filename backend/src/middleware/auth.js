const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/database');
const redisClient = require('../utils/redisClient');

/**
 * Protect routes by explicitly requiring a valid JWT Token and
 * caching the authorized Session in Redis.
 */
const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check Authorization header for Bearer token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, error: { message: 'Not authorized, token missing' } });
    }

    // Phase 3: JWT Blacklist check for true stateless logout capability
    const isBlacklisted = await redisClient.get(`blacklist:${token}`);
    if (isBlacklisted) {
      return res.status(401).json({ success: false, error: { message: 'Not authorized, token has been revoked' } });
    }

    // Verify token validity
    const decoded = jwt.verify(token, config.jwtSecret);
    const sessionKey = `session:${decoded.id}`;

    // Phase 3: Cache HIT optimization against massive Prisma hits over and over
    const cachedUser = await redisClient.get(sessionKey);
    
    if (cachedUser) {
      req.user = JSON.parse(cachedUser);
      return next();
    }

    // Phase 3: Cache Miss Database retrieval
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true } // Secure bounds tracking
    });

    if (!user) {
      return res.status(401).json({ success: false, error: { message: 'Not authorized, user missing' } });
    }

    // Phase 3: Push fresh fetch into Redis for exactly 1 Hour TTL
    await redisClient.setex(sessionKey, 3600, JSON.stringify(user));

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: { message: 'Not authorized, token failed' } });
  }
};

/**
 * Role-Based Access Control wrapper.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { message: `Role ${req.user.role} is not authorized to access this route` }
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
