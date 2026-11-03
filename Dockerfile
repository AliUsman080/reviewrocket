# ReviewRocket Production Dockerfile
FROM node:20-alpine AS base

# Install build dependencies for better-sqlite3 native bindings
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Initialize default SQLite database seed
RUN npm run seed

# Set production environment variables
ENV NODE_ENV=production
ENV PORT=5000
ENV DATABASE_PATH=/app/data/reviewrocket.db

# Expose HTTP port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start ReviewRocket server
CMD ["node", "src/server.js"]
