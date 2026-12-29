const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const businessRoutes = require('./routes/businessRoutes');
const customerRoutes = require('./routes/customerRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { ensureDbReady } = require('./db/database');

const app = express();
app.set('trust proxy', 1);

// Security & Core Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Static Frontend UI
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint (Week 11 verification)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'ReviewRocket API'
  });
});

// Ensure database is initialized (and auto-seeded on serverless cold start)
app.use('/api', async (req, res, next) => {
  try {
    await ensureDbReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/analytics', analyticsRoutes);

// Fallback to review.html for /r/:token clean links
app.get('/r/:token', (req, res) => {
  res.redirect(`/review.html?token=${encodeURIComponent(req.params.token)}`);
});

// Clean redirect to login view
app.get('/login', (req, res) => {
  res.redirect('/#login');
});

// Centralized Error Handling
app.use('/api', notFoundHandler);
app.use(errorHandler);

module.exports = app;
