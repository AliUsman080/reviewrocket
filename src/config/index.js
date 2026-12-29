const path = require('path');
require('dotenv').config();

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

function resolveDefaultDbPath() {
  if (isServerless) {
    const envPath = process.env.DATABASE_PATH;
    if (envPath && path.isAbsolute(envPath) && !envPath.startsWith('/var/task')) {
      return envPath;
    }
    return path.join('/tmp', 'reviewrocket.db');
  }
  return process.env.DATABASE_PATH || path.join(__dirname, '../../data/reviewrocket.db');
}

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

const config = {
  env: process.env.NODE_ENV || 'development',
  isServerless,
  port: parseInt(process.env.PORT, 10) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'reviewrocket-super-secret-jwt-key-2026-secure!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: resolveDefaultDbPath(),
  appUrl: normalizeUrl(
    process.env.APP_URL
      || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
      || 'http://localhost:5000'
  ),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    fromPhone: process.env.TWILIO_FROM_PHONE || '+15005550006',
  },
  getBaseUrl(req) {
    if (process.env.APP_URL) {
      return normalizeUrl(process.env.APP_URL);
    }
    if (req) {
      const forwardedProto = req.headers['x-forwarded-proto'];
      const proto = forwardedProto ? String(forwardedProto).split(',')[0].trim() : (req.protocol || 'http');
      const forwardedHost = req.headers['x-forwarded-host'];
      const host = forwardedHost ? String(forwardedHost).split(',')[0].trim() : req.get('host');
      if (host) {
        return `${proto}://${host}`;
      }
    }
    return config.appUrl;
  }
};

module.exports = config;
