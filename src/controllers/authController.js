/**
 * ReviewRocket Auth Controller
 * Multi-tenant registration, login, and JWT generation
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDb } = require('../db/database');
const { generateGoogleReviewUrl, isValidGooglePlaceId } = require('../services/sentimentService');

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      business_id: user.business_id
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-') + '-' + Math.random().toString(36).substring(2, 6);
}

/**
 * Signup Business & Owner
 */
async function signup(req, res, next) {
  try {
    const { email, password, name, businessName, category, phone, address } = req.body;
    const googlePlaceId = typeof req.body.googlePlaceId === 'string' ? req.body.googlePlaceId.trim() : '';
    const db = getDb();

    // Check existing email
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists'
      });
    }

    if (googlePlaceId && !isValidGooglePlaceId(googlePlaceId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Google Place ID. Paste only the Place ID (e.g. "ChIJN1t_tDeuEmsRUsoyG83frY4"), not the full Maps URL.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const slug = slugify(businessName);
    const googleReviewUrl = googlePlaceId ? generateGoogleReviewUrl(googlePlaceId) : null;

    // Transaction for atomic multi-tenant creation
    const createTenant = db.transaction(() => {
      const bizStmt = db.prepare(`
        INSERT INTO businesses (name, slug, category, phone, address, google_place_id, google_review_url, sentiment_threshold)
        VALUES (?, ?, ?, ?, ?, ?, ?, 4)
      `);
      const bizResult = bizStmt.run(businessName, slug, category || 'General Service', phone || null, address || null, googlePlaceId || null, googleReviewUrl);
      const businessId = bizResult.lastInsertRowid;

      const userStmt = db.prepare(`
        INSERT INTO users (email, password_hash, name, role, business_id)
        VALUES (?, ?, ?, 'BUSINESS_OWNER', ?)
      `);
      const userResult = userStmt.run(email, passwordHash, name, businessId);
      const userId = userResult.lastInsertRowid;

      return { businessId, userId };
    });

    const { businessId, userId } = createTenant();

    const user = {
      id: userId,
      email,
      name,
      role: 'BUSINESS_OWNER',
      business_id: businessId
    };

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Business account created successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        businessId,
        businessName,
        businessSlug: slug
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Login User
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const db = getDb();

    const user = db.prepare(`
      SELECT u.id, u.email, u.password_hash, u.name, u.role, u.business_id, b.name as business_name, b.slug as business_slug
      FROM users u
      LEFT JOIN businesses b ON u.business_id = b.id
      WHERE u.email = ?
    `).get(email);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        businessId: user.business_id,
        businessName: user.business_name,
        businessSlug: user.business_slug
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get current profile
 */
function getMe(req, res, next) {
  try {
    const db = getDb();
    const user = db.prepare(`
      SELECT u.id, u.email, u.name, u.role, u.business_id, b.name as business_name, b.slug as business_slug, b.category as business_category, b.google_place_id, b.sentiment_threshold
      FROM users u
      LEFT JOIN businesses b ON u.business_id = b.id
      WHERE u.id = ?
    `).get(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  login,
  getMe
};
