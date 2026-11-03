const path = require('path');
require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'reviewrocket-super-secret-jwt-key-2026-secure!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DATABASE_PATH || path.join(__dirname, '../../data/reviewrocket.db'),
  appUrl: process.env.APP_URL || 'http://localhost:5000',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    fromPhone: process.env.TWILIO_FROM_PHONE || '+15005550006',
  }
};

module.exports = config;
