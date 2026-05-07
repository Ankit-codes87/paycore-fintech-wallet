const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const config = require('../config');
const redisClient = require('../utils/redisClient');

// Helper to generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

/**
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  const { email, password } = req.body;

  const userExists = await prisma.user.findUnique({ where: { email } });
  if (userExists) {
    return res.status(400).json({ success: false, error: { message: 'User already exists' } });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      wallet: { create: { balance: 0, currency: 'USD' } },
    },
    include: { wallet: true },
  });

  if (user) {
    res.status(201).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        wallet: { id: user.wallet.id, balance: user.wallet.balance },
        token: generateToken(user.id),
      },
    });
  } else {
    res.status(400).json({ success: false, error: { message: 'Invalid user data' } });
  }
};

/**
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && (await bcrypt.compare(password, user.passwordHash))) {
    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        token: generateToken(user.id),
      },
    });
  } else {
    res.status(401).json({ success: false, error: { message: 'Invalid credentials' } });
  }
};

/**
 * @route   POST /api/auth/logout
 * @access  Private
 * @desc    Invalidates current active JWT using Redis Blacklisting
 */
const logout = async (req, res) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      // Decode minimally to calculate the natural time-to-live left
      const decoded = jwt.decode(token);
      if (decoded && decoded.exp) {
        const currentTime = Math.floor(Date.now() / 1000);
        const timeToExpire = decoded.exp - currentTime;

        // If the token hasn't naturally expired, strictly push it into the blacklist
        if (timeToExpire > 0) {
          await redisClient.setex(`blacklist:${token}`, timeToExpire, 'revoked');
        }
      }
      
      // Expire user sessions too specifically mapped to them
      await redisClient.del(`session:${req.user.id}`);
      
    } catch (err) {
      console.error('[Auth/Logout] Redis token tracking failed:', err);
    }
  }

  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

module.exports = { register, login, logout };
