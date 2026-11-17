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

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server...');
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
});
