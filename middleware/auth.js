const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '') || req.session.token;

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid token.' 
    });
  }
};

// Check if user is authenticated (for web routes)
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  
  req.flash('error_msg', 'Please log in to access this page');
  res.redirect('/auth/login');
};

// Check if user is not authenticated
const isNotAuthenticated = (req, res, next) => {
  if (!req.session.user) {
    return next();
  }
  
  res.redirect('/dashboard');
};

// Role-based access control
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.session.user) {
      req.flash('error_msg', 'Please log in to access this page');
      return res.redirect('/auth/login');
    }

    if (!roles.includes(req.session.user.role)) {
      req.flash('error_msg', 'Access denied. Insufficient permissions.');
      return res.redirect('/dashboard');
    }

    next();
  };
};

// API role-based access control
const requireApiRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access denied. No token provided.' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Insufficient permissions.' 
      });
    }

    next();
  };
};

// Check if user is verified
const requireVerification = (req, res, next) => {
  if (!req.session.user) {
    req.flash('error_msg', 'Please log in to access this page');
    return res.redirect('/auth/login');
  }

  if (!req.session.user.is_verified) {
    req.flash('error_msg', 'Please verify your account to access this page');
    return res.redirect('/auth/verify');
  }

  next();
};

// API verification check
const requireApiVerification = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access denied. No token provided.' 
    });
  }

  // Get user details from database to check verification status
  User.findById(req.user.id)
    .then(user => {
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'User not found.' 
        });
      }

      if (!user.is_verified) {
        return res.status(403).json({ 
          success: false, 
          message: 'Account verification required.' 
        });
      }

      req.userDetails = user;
      next();
    })
    .catch(error => {
      res.status(500).json({ 
        success: false, 
        message: 'Error verifying user.' 
      });
    });
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  const key = `sensitive_${req.ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 5;

  if (!req.session.rateLimit) {
    req.session.rateLimit = {};
  }

  if (!req.session.rateLimit[key]) {
    req.session.rateLimit[key] = { count: 0, resetTime: now + windowMs };
  }

  const rateLimitData = req.session.rateLimit[key];

  if (now > rateLimitData.resetTime) {
    rateLimitData.count = 0;
    rateLimitData.resetTime = now + windowMs;
  }

  if (rateLimitData.count >= maxAttempts) {
    return res.status(429).json({
      success: false,
      message: 'Too many attempts. Please try again later.'
    });
  }

  rateLimitData.count++;
  next();
};

module.exports = {
  verifyToken,
  isAuthenticated,
  isNotAuthenticated,
  requireRole,
  requireApiRole,
  requireVerification,
  requireApiVerification,
  sensitiveOperationLimit
};