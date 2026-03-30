const { Router } = require('express');
const healthRoutes = require('./healthRoutes');

const router = Router();

// ─── Mount sub-routes ────────────────────────────────────────
router.use(healthRoutes);

// Future route groups will be mounted here:
// router.use('/auth',    authRoutes);
// router.use('/wallets', walletRoutes);
// router.use('/transactions', transactionRoutes);

module.exports = router;
