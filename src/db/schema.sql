-- ReviewRocket DDL Schema (SQLite3)
PRAGMA foreign_keys = ON;

-- 1. Businesses (Tenants)
CREATE TABLE IF NOT EXISTS businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  google_place_id TEXT,
  google_review_url TEXT,
  sentiment_threshold INTEGER DEFAULT 4,
  custom_sms_template TEXT,
  custom_email_template TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users (RBAC: ADMIN, BUSINESS_OWNER, STAFF)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'BUSINESS_OWNER',
  business_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- 3. Customers
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  service_rendered TEXT,
  amount_spent REAL DEFAULT 0.0,
  status TEXT DEFAULT 'PENDING',
  invite_token TEXT UNIQUE NOT NULL,
  request_channel TEXT DEFAULT 'SMS',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- 4. Review Requests
CREATE TABLE IF NOT EXISTS review_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  token TEXT UNIQUE NOT NULL,
  channel TEXT NOT NULL DEFAULT 'SMS',
  status TEXT NOT NULL DEFAULT 'SENT',
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  opened_at DATETIME,
  completed_at DATETIME,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- 5. Reviews and Internal Feedback
CREATE TABLE IF NOT EXISTS reviews_and_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL,
  customer_id INTEGER,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  routed_to TEXT NOT NULL CHECK(routed_to IN ('GOOGLE_MAPS', 'INTERNAL_RESOLUTION')),
  customer_feedback_text TEXT,
  sentiment_label TEXT,
  sentiment_score REAL,
  tags TEXT,
  ai_review_draft_used INTEGER DEFAULT 0,
  resolution_status TEXT DEFAULT 'OPEN',
  internal_notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- 6. Analytics Telemetry Events
CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  metadata TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_businesses_slug ON businesses(slug);
CREATE INDEX IF NOT EXISTS idx_customers_business_id ON customers(business_id);
CREATE INDEX IF NOT EXISTS idx_customers_invite_token ON customers(invite_token);
CREATE INDEX IF NOT EXISTS idx_review_requests_token ON review_requests(token);
CREATE INDEX IF NOT EXISTS idx_reviews_business_id ON reviews_and_feedback(business_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews_and_feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_business_event ON analytics_events(business_id, event_type);
