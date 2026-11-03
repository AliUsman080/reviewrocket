/**
 * ReviewRocket Input Validation & Sanitization Middleware
 * OWASP Top 10 Defense: Injection, Broken Access Control, XSS mitigation
 */

/**
 * Basic XSS sanitizer that trims and removes script tags
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim();
}

/**
 * Validate Signup inputs
 */
function validateSignup(req, res, next) {
  const { email, password, name, businessName, category } = req.body;

  if (!email || !password || !name || !businessName) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: email, password, name, businessName'
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid email address format'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 6 characters long'
    });
  }

  req.body.name = sanitizeString(name);
  req.body.businessName = sanitizeString(businessName);
  req.body.category = sanitizeString(category || 'General Service');
  req.body.email = email.trim().toLowerCase();

  next();
}

/**
 * Validate Login inputs
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Both email and password are required'
    });
  }

  req.body.email = email.trim().toLowerCase();
  next();
}

/**
 * Validate Customer Creation
 */
function validateCustomer(req, res, next) {
  const { name, phone, email, service_rendered } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Customer name is required'
    });
  }

  if (!phone && !email) {
    return res.status(400).json({
      success: false,
      error: 'At least one contact method (phone or email) is required'
    });
  }

  req.body.name = sanitizeString(name);
  if (phone) req.body.phone = sanitizeString(phone);
  if (email) req.body.email = sanitizeString(email).toLowerCase();
  if (service_rendered) req.body.service_rendered = sanitizeString(service_rendered);

  next();
}

/**
 * Validate Public Review & Feedback Submission
 */
function validateReviewSubmission(req, res, next) {
  const { rating, feedback_text } = req.body;
  const numRating = parseInt(rating, 10);

  if (isNaN(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({
      success: false,
      error: 'Rating must be an integer between 1 and 5'
    });
  }

  req.body.rating = numRating;
  if (feedback_text) {
    req.body.feedback_text = sanitizeString(feedback_text);
  }

  next();
}

module.exports = {
  sanitizeString,
  validateSignup,
  validateLogin,
  validateCustomer,
  validateReviewSubmission
};
