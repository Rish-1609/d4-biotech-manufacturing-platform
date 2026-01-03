#!/bin/bash

# Development startup script for D4 Supplier Management Server
# This script ensures a clean development environment

echo "🔧 Starting D4 Supplier Management Server..."
echo "======================================================"

# Function to kill processes on port 5000-5010
cleanup_ports() {
  echo "🧹 Cleaning up any existing server processes..."
  for port in {5000..5010}; do
    # Kill any process using these ports (Windows)
    netstat -ano | findstr :$port | awk '{print $5}' | xargs -r taskkill /PID /F 2>/dev/null || true
  done
}

# Function to check if we're in the right directory
check_directory() {
  if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the server directory."
    echo "📁 Expected path: .../aagyabiotechs-main/server/"
    exit 1
  fi
  
  if [ ! -f "src/server.js" ]; then
    echo "❌ Error: src/server.js not found. Please check your directory structure."
    exit 1
  fi
}

# Function to install dependencies if needed
check_dependencies() {
  if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
  fi
}

# Function to run database checks
check_database() {
  echo "🗄️ Checking database connection..."
  node -e "
    import { PrismaClient } from '@prisma/client';
    const prisma = new PrismaClient();
    prisma.\$connect()
      .then(() => {
        console.log('✅ Database connection successful');
        prisma.\$disconnect();
      })
      .catch((err) => {
        console.log('⚠️ Database connection warning:', err.message);
        console.log('📝 Server will still start, but database features may be limited');
        prisma.\$disconnect();
      });
  " 2>/dev/null || echo "⚠️ Database check skipped (Prisma may need setup)"
}

# Main execution
main() {
  cleanup_ports
  check_directory
  check_dependencies
  check_database
  
  echo ""
  echo "🚀 Starting development server with auto-restart..."
  echo "🌐 Server will be available at: http://localhost:5000/api"
  echo "🔄 Press Ctrl+C to stop the server"
  echo "======================================================"
  
  # Start the server with nodemon
  npm run dev
}

# Run the script
main