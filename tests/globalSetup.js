const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

module.exports = async () => {
  const dbPath = path.join(__dirname, '..', 'data', 'reviewrocket.test.db');

  for (const suffix of ['', '-wal', '-shm']) {
    try {
      fs.unlinkSync(dbPath + suffix);
    } catch {
      // File does not exist yet
    }
  }

  execFileSync(process.execPath, [path.join(__dirname, '..', 'src', 'db', 'seed.js')], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_PATH: dbPath
    },
    stdio: 'ignore'
  });
};
