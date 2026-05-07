const { Router } = require('express');
const { z } = require('zod');

const asyncHandler = require('../middleware/asyncHandler');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const idempotency = require('../middleware/idempotency');
const { transferLimiter } = require('../middleware/rateLimiter');
const walletController = require('../controllers/walletController');

const router = Router();

// Common Validation
const transferSchema = {
  body: z.object({
    toUserId: z.string().uuid('Invalid User ID format'),
    amount: z.number().positive('Amount must be positive'),
  }),
};

const transactionSchema = {
  body: z.object({
    amount: z.number().positive('Amount must be positive'),
  }),
};

// All routes here are protected requiring JWT
router.use(protect);

router.get('/balance', asyncHandler(walletController.getBalance));
router.get('/history', asyncHandler(walletController.getHistory));

// Mutating endpoints apply Idempotency caching and specific validation rules
router.post('/deposit', validate(transactionSchema), idempotency, asyncHandler(walletController.deposit));
router.post('/withdraw', validate(transactionSchema), idempotency, asyncHandler(walletController.withdraw));
router.post('/transfer', validate(transferSchema), transferLimiter, idempotency, asyncHandler(walletController.transfer));

module.exports = router;
