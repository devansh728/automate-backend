#!/bin/bash

# AutomateAce Production Deployment Script
# This script sets up the production environment and starts the server

echo "🚀 Starting AutomateAce Production Deployment..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with your production configuration."
    exit 1
fi

# Create logs directory
mkdir -p logs

# Install dependencies
echo "📦 Installing dependencies..."
npm install --production

# Check if database is accessible
echo "🔍 Testing database connection..."
node -e "
const { testConnection } = require('./database');
testConnection().then(connected => {
    if (!connected) {
        console.error('❌ Database connection failed');
        process.exit(1);
    }
    console.log('✅ Database connection successful');
});
"

if [ $? -ne 0 ]; then
    echo "❌ Database connection failed. Please check your DATABASE_URL in .env"
    exit 1
fi

# Set production environment
export NODE_ENV=production

# Start the server
echo "🚀 Starting AutomateAce server in production mode..."
echo "📊 Admin panel: http://localhost:3001/admin?token=your-admin-token"
echo "🔍 Health check: http://localhost:3001/health"

# Use PM2 for process management (if available)
if command -v pm2 &> /dev/null; then
    echo "📈 Using PM2 for process management..."
    pm2 start server.js --name "automateace" --env production
    pm2 save
    pm2 startup
else
    echo "⚠️  PM2 not found. Starting with node directly..."
    node server.js
fi
