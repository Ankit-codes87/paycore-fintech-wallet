const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { globalLimiter } = require('./middleware/rateLimiter');
const redis = require('./config/redis');

// ─── Create Express App ──────────────────────────────────────
const app = express();

// ─── Global Middleware ───────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.isDev) {
  app.use(morgan('dev'));
}

// ─── API Routes (Wrapped entirely by global Rate Limiter)
app.use('/api', globalLimiter, routes);

// Convenience: also mount health at root
app.get('/health', (req, res) => res.redirect('/api/health'));

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { message: `Route ${req.method} ${req.originalUrl} not found` },
  });
});

// ─── Error Handler ───────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────
const start = async () => {
  try {
    // Connect Redis (lazy connect)
    await redis.connect();

    app.listen(config.port, () => {
      console.log(`
  ╔═══════════════════════════════════════════╗
  ║   🚀  PayCore API Server                  ║
  ║   Port:  ${String(config.port).padEnd(33)}║
  ║   Env:   ${String(config.nodeEnv).padEnd(33)}║
  ╚═══════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

start();

module.exports = app; // For testing
