const { Router } = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { healthCheck } = require('../controllers/healthController');

const router = Router();

router.get('/health', asyncHandler(healthCheck));

module.exports = router;
