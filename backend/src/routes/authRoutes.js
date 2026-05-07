const { Router } = require('express');
const { z } = require('zod');

const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');
const authController = require('../controllers/authController');

const router = Router();

// Zod validation schemas
const registerSchema = {
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
};

// Routes
router.post('/register', validate(registerSchema), asyncHandler(authController.register));
router.post('/login', validate(loginSchema), asyncHandler(authController.login));

// Logout requires authentication internally to trace req.user
const { protect } = require('../middleware/auth');
router.post('/logout', protect, asyncHandler(authController.logout));

module.exports = router;
