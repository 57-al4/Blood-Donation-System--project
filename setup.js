#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🩸 Blood Donation Management System Setup');
console.log('==========================================\n');

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 14) {
    console.error('❌ Node.js version 14 or higher is required');
    console.error(`   Current version: ${nodeVersion}`);
    process.exit(1);
}

console.log('✅ Node.js version check passed');

// Check if MySQL is available
try {
    execSync('mysql --version', { stdio: 'pipe' });
    console.log('✅ MySQL is available');
} catch (error) {
    console.warn('⚠️  MySQL not found. Please install MySQL before proceeding.');
    console.warn('   You can download it from: https://dev.mysql.com/downloads/');
}

// Create necessary directories
const directories = [
    'uploads',
    'uploads/profiles',
    'uploads/documents',
    'logs',
    'backups'
];

directories.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`✅ Created directory: ${dir}`);
    }
});

// Create .env file if it doesn't exist
if (!fs.existsSync('.env')) {
    if (fs.existsSync('.env.example')) {
        fs.copyFileSync('.env.example', '.env');
        console.log('✅ Created .env file from .env.example');
        console.log('   Please edit .env file with your configuration');
    } else {
        console.warn('⚠️  .env.example file not found');
    }
} else {
    console.log('✅ .env file already exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
    execSync('npm install', { stdio: 'inherit' });
    console.log('✅ Dependencies installed successfully');
} catch (error) {
    console.error('❌ Failed to install dependencies');
    console.error('   Please run: npm install');
    process.exit(1);
}

// Database setup instructions
console.log('\n🗄️  Database Setup Instructions:');
console.log('================================');
console.log('1. Create a MySQL database:');
console.log('   mysql -u root -p');
console.log('   CREATE DATABASE blood_donation_system;');
console.log('   EXIT;');
console.log('');
console.log('2. Import the database schema:');
console.log('   mysql -u root -p blood_donation_system < database/schema.sql');
console.log('');
console.log('3. Update your .env file with database credentials');

// Environment configuration
console.log('\n⚙️  Environment Configuration:');
console.log('==============================');
console.log('Please update the following in your .env file:');
console.log('- DB_HOST: Your MySQL host (default: localhost)');
console.log('- DB_USER: Your MySQL username');
console.log('- DB_PASSWORD: Your MySQL password');
console.log('- DB_NAME: blood_donation_system');
console.log('- JWT_SECRET: A secure random string');
console.log('- EMAIL_USER: Your email for notifications');
console.log('- EMAIL_PASS: Your email app password');

// Start instructions
console.log('\n🚀 Starting the Application:');
console.log('============================');
console.log('1. For development:');
console.log('   npm run dev');
console.log('');
console.log('2. For production:');
console.log('   npm start');
console.log('');
console.log('3. Open your browser and navigate to:');
console.log('   http://localhost:3000');

// Additional setup
console.log('\n📋 Additional Setup:');
console.log('====================');
console.log('1. Configure email settings in .env for notifications');
console.log('2. Set up Twilio credentials for SMS notifications');
console.log('3. Add Google Maps API key for location services');
console.log('4. Configure payment gateway credentials');

console.log('\n🎉 Setup completed successfully!');
console.log('================================');
console.log('The Blood Donation Management System is ready to use.');
console.log('For more information, check the README.md file.');

// Create a simple test script
const testScript = `#!/usr/bin/env node

const { promisePool } = require('./config/database');

async function testConnection() {
    try {
        const [rows] = await promisePool.execute('SELECT 1 as test');
        console.log('✅ Database connection successful');
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

testConnection().then(success => {
    process.exit(success ? 0 : 1);
});
`;

fs.writeFileSync('test-connection.js', testScript);
console.log('\n📝 Created test-connection.js for database testing');
console.log('   Run: node test-connection.js to test database connection');