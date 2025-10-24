#!/bin/bash

# Blood Donation Management System - Startup Script

echo "🩸 Blood Donation Management System"
echo "=================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MySQL is running
if ! command -v mysql &> /dev/null; then
    echo "⚠️  MySQL is not installed. Please install MySQL first."
    echo "   You can download it from: https://dev.mysql.com/downloads/"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Created .env file. Please edit it with your configuration."
    else
        echo "❌ .env.example file not found."
        exit 1
    fi
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies."
        exit 1
    fi
    echo "✅ Dependencies installed successfully."
fi

# Test database connection
echo "🔍 Testing database connection..."
node test-connection.js
if [ $? -ne 0 ]; then
    echo "❌ Database connection failed. Please check your .env configuration."
    echo "   Make sure MySQL is running and the database exists."
    exit 1
fi

# Start the application
echo "🚀 Starting Blood Donation Management System..."
echo "   Open your browser and navigate to: http://localhost:3000"
echo "   Press Ctrl+C to stop the server"
echo ""

if [ "$1" = "dev" ]; then
    npm run dev
else
    npm start
fi