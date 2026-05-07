const { Router } = require('express');
const healthRoutes = require('./healthRoutes');

const router = Router();

// ─── Mount sub-routes ────────────────────────────────────────
router.use(healthRoutes);

const authRoutes = require('./authRoutes');
const walletRoutes = require('./walletRoutes');

router.use('/auth', authRoutes);
router.use('/wallet', walletRoutes);

module.exports = router;
