const app = require('./app');
const config = require('./config');
const { getDb } = require('./db/database');

// Ensure database connection and schema are initialized
getDb();

const server = app.listen(config.port, () => {
  console.log(`====================================================`);
  console.log(`🚀 ReviewRocket Engine is running!`);
  console.log(`🌐 Server URL:      ${config.appUrl}`);
  console.log(`📊 Admin Portal:    ${config.appUrl}/index.html`);
  console.log(`⭐ Finonra Funnel:  ${config.appUrl}/review.html?slug=finonra-finance`);
  console.log(`⭐ Apex Funnel:     ${config.appUrl}/review.html?slug=apex-auto-repair`);
  console.log(`🏥 Health Check:    ${config.appUrl}/api/health`);
  console.log(`⚙️  Environment:     ${config.env}`);
  console.log(`====================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${config.port} is already in use.`);
    console.error('   Stop the other ReviewRocket/Node process or set a different PORT in .env.');
    process.exit(1);
  }
  throw err;
});

// Graceful shutdown handling (SIGINT covers Ctrl+C on Windows)
function shutdown(signal) {
  console.log(`${signal} signal received. Closing HTTP server...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
