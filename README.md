# Blood Donation Management System

A comprehensive web-based blood donation and emergency management system built with Node.js, Express, MySQL, and modern web technologies.

## 🩸 Features

### Core Modules

1. **Donor Module**
   - Donor registration and profile management
   - Donation history tracking
   - Availability status management
   - Badge and achievement system
   - Emergency request notifications

2. **Receiver Module**
   - Blood request creation and management
   - Donor search by blood group and location
   - Hospital stock checking
   - Emergency request handling

3. **Hospital Module**
   - Blood stock management
   - Request approval/decline system
   - Donation recording
   - Reports and analytics

4. **Admin Module**
   - User management and verification
   - Hospital verification
   - System analytics and reporting
   - Notification management

5. **Additional Features**
   - Real-time notifications
   - Multi-language support (English/Urdu)
   - Payment integration
   - Data backup and export
   - Campaign and event management
   - AI-powered chatbot
   - Gamification system

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd blood-donation-management-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   DB_HOST=localhost
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=blood_donation_system
   JWT_SECRET=your_jwt_secret_key
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   ```

4. **Database Setup**
   ```bash
   mysql -u root -p < database/schema.sql
   ```

5. **Start the application**
   ```bash
   npm start
   ```

   For development:
   ```bash
   npm run dev
   ```

6. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

## 🏗️ Project Structure

```
blood-donation-management-system/
├── config/
│   └── database.js          # Database configuration
├── database/
│   └── schema.sql           # Database schema
├── middleware/
│   └── auth.js              # Authentication middleware
├── models/
│   ├── User.js              # User model
│   ├── Donor.js             # Donor model
│   ├── Receiver.js          # Receiver model
│   ├── Hospital.js          # Hospital model
│   ├── BloodRequest.js      # Blood request model
│   └── Notification.js      # Notification model
├── routes/
│   ├── index.js             # Main routes
│   ├── auth.js              # Authentication routes
│   ├── dashboard.js         # Dashboard routes
│   ├── donor.js             # Donor routes
│   ├── receiver.js          # Receiver routes
│   ├── hospital.js          # Hospital routes
│   ├── admin.js             # Admin routes
│   └── api.js               # API routes
├── views/
│   ├── layout.ejs           # Main layout
│   ├── index.ejs            # Home page
│   ├── auth/                # Authentication views
│   ├── dashboard/           # Dashboard views
│   └── ...                  # Other views
├── public/
│   ├── css/
│   │   └── style.css        # Custom styles
│   └── js/
│       └── main.js          # Main JavaScript
├── app.js                   # Main application file
├── package.json             # Dependencies
└── README.md               # This file
```

## 🎨 Color Palette

The system uses a carefully designed color palette:

- **Primary Red**: #DC2626
- **Secondary Red**: #EF4444
- **Light Red**: #FEE2E2
- **Dark Red**: #991B1B
- **Accent Orange**: #F97316
- **Success Green**: #10B981
- **Warning Yellow**: #F59E0B
- **Info Blue**: #3B82F6

## 🔧 Configuration

### Database Configuration

The system uses MySQL with the following main tables:
- `users` - User accounts and authentication
- `donors` - Donor profiles and information
- `receivers` - Receiver profiles and information
- `hospitals` - Hospital profiles and information
- `blood_requests` - Blood request management
- `donation_history` - Donation tracking
- `notifications` - System notifications
- `events` - Campaign and event management

### Email Configuration

Configure SMTP settings in `.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### SMS Configuration (Twilio)

```env
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
```

## 📱 API Endpoints

### Public Endpoints
- `GET /api/emergency-requests` - Get emergency blood requests
- `GET /api/search-donors` - Search donors by blood group and city
- `GET /api/hospitals` - Get list of hospitals
- `GET /api/statistics` - Get system statistics

### Protected Endpoints (Require Authentication)
- `GET /api/profile` - Get user profile
- `PUT /api/profile` - Update user profile
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read

### Role-specific Endpoints
- **Donor**: `/api/donor/*` - Donor-specific operations
- **Receiver**: `/api/receiver/*` - Receiver-specific operations
- **Hospital**: `/api/hospital/*` - Hospital-specific operations

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Rate limiting
- Input validation and sanitization
- SQL injection prevention
- XSS protection

## 🌐 Multi-language Support

The system supports:
- English (default)
- Urdu (with RTL support)

Language switching can be implemented by modifying the language files and updating the UI accordingly.

## 📊 Analytics and Reporting

- Real-time statistics dashboard
- Blood group distribution charts
- Donation trends analysis
- Hospital performance metrics
- User activity tracking

## 🤖 AI Chatbot Integration

The system includes an AI-powered chatbot that can:
- Answer frequently asked questions
- Provide guidance on donation eligibility
- Help with blood type compatibility
- Assist with emergency requests

## 🎮 Gamification Features

- Point system for donations
- Badge and achievement system
- Leaderboards
- Donation milestones
- Community recognition

## 📱 Mobile Responsiveness

The system is fully responsive and works seamlessly on:
- Desktop computers
- Tablets
- Mobile phones
- Various screen sizes

## 🚀 Deployment

### Production Deployment

1. **Environment Setup**
   ```bash
   NODE_ENV=production
   ```

2. **Database Migration**
   ```bash
   mysql -u root -p < database/schema.sql
   ```

3. **Start Application**
   ```bash
   npm start
   ```

### Docker Deployment (Optional)

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Email: support@blooddonationsystem.com
- Documentation: [Link to documentation]
- Issues: [GitHub Issues]

## 🙏 Acknowledgments

- Easy Technologies for the project concept
- Open source community for various libraries
- Healthcare professionals for domain expertise

---

**Made with ❤️ by Easy Technologies**