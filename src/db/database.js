const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');

let dbInstance = null;
let seedPromise = null;

function ensureDirExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getDb(customPath) {
  if (customPath) {
    ensureDirExists(customPath);
    const db = new Database(customPath);
    db.pragma(config.isServerless ? 'journal_mode = DELETE' : 'journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeSchema(db);
    return db;
  }

  if (!dbInstance) {
    ensureDirExists(config.dbPath);
    dbInstance = new Database(config.dbPath);
    dbInstance.pragma(config.isServerless ? 'journal_mode = DELETE' : 'journal_mode = WAL');
    dbInstance.pragma('foreign_keys = ON');
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

function initializeSchema(db) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const sql = fs.readFileSync(schemaPath, 'utf8');
    db.exec(sql);
  }
}

async function ensureDbReady() {
  const db = getDb();

  // In serverless environments (Vercel / Lambda), /tmp starts empty on cold starts.
  // Automatically seed demo tenants once when the database is empty.
  if (config.isServerless) {
    const count = db.prepare('SELECT COUNT(*) as count FROM businesses').get().count;
    if (count === 0) {
      if (!seedPromise) {
        const seed = require('./seed');
        seedPromise = seed().finally(() => {
          seedPromise = null;
        });
      }
      await seedPromise;
    }
  }

  return db;
}

function closeDb() {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch (e) {
      // Ignored if already closed
    }
    dbInstance = null;
  }
}

module.exports = {
  getDb,
  ensureDbReady,
  closeDb,
  initializeSchema
};
