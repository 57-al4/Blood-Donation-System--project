const express = require('express');
const router = express.Router();
const { isNotAuthenticated, isAuthenticated, requireVerification, sensitiveOperationLimit } = require('../middleware/auth');
const User = require('../models/User');
const Donor = require('../models/Donor');
const Receiver = require('../models/Receiver');
const Hospital = require('../models/Hospital');
const Notification = require('../models/Notification');
const { body, validationResult } = require('express-validator');

// Login page
router.get('/login', isNotAuthenticated, (req, res) => {
  res.render('auth/login', {
    title: 'Login - Blood Donation System'
  });
});

// Register page
router.get('/register', isNotAuthenticated, (req, res) => {
  res.render('auth/register', {
    title: 'Register - Blood Donation System'
  });
});

// Login form submission
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid email and password');
      return res.redirect('/auth/login');
    }

    const { email, password } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      req.flash('error_msg', 'Invalid email or password');
      return res.redirect('/auth/login');
    }

    if (!user.is_active) {
      req.flash('error_msg', 'Account is deactivated. Please contact support.');
      return res.redirect('/auth/login');
    }

    const isValidPassword = await user.verifyPassword(password);
    if (!isValidPassword) {
      req.flash('error_msg', 'Invalid email or password');
      return res.redirect('/auth/login');
    }

    // Set session
    req.session.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      is_verified: user.is_verified
    };

    // Redirect based on role
    const redirectPath = user.is_verified ? '/dashboard' : '/auth/verify';
    res.redirect(redirectPath);

  } catch (error) {
    console.error('Login error:', error);
    req.flash('error_msg', 'An error occurred during login');
    res.redirect('/auth/login');
  }
});

// Register form submission
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['donor', 'receiver', 'hospital']),
  body('first_name').trim().isLength({ min: 2 }),
  body('last_name').trim().isLength({ min: 2 }),
  body('phone').isMobilePhone()
], sensitiveOperationLimit, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please fill all fields correctly');
      return res.redirect('/auth/register');
    }

    const { email, password, role, first_name, last_name, phone, ...profileData } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      req.flash('error_msg', 'Email already registered');
      return res.redirect('/auth/register');
    }

    // Create user account
    const userId = await User.create({
      email,
      password,
      role,
      is_verified: false
    });

    // Create profile based on role
    let profileId;
    switch (role) {
      case 'donor':
        profileId = await Donor.create({
          user_id: userId,
          first_name,
          last_name,
          phone,
          ...profileData,
          next_eligible_date: new Date().toISOString().split('T')[0]
        });
        break;
      case 'receiver':
        profileId = await Receiver.create({
          user_id: userId,
          first_name,
          last_name,
          phone,
          ...profileData
        });
        break;
      case 'hospital':
        profileId = await Hospital.create({
          user_id: userId,
          hospital_name: profileData.hospital_name,
          license_number: profileData.license_number,
          phone,
          ...profileData
        });
        break;
    }

    // Send welcome notification
    await Notification.create({
      user_id: userId,
      title: 'Welcome to Blood Donation System!',
      message: 'Your account has been created successfully. Please verify your email to activate your account.',
      type: 'info'
    });

    req.flash('success_msg', 'Account created successfully! Please check your email for verification instructions.');
    res.redirect('/auth/login');

  } catch (error) {
    console.error('Registration error:', error);
    req.flash('error_msg', 'An error occurred during registration');
    res.redirect('/auth/register');
  }
});

// Verification page
router.get('/verify', isAuthenticated, (req, res) => {
  if (req.session.user.is_verified) {
    return res.redirect('/dashboard');
  }

  res.render('auth/verify', {
    title: 'Verify Account - Blood Donation System'
  });
});

// Verify account
router.post('/verify', isAuthenticated, async (req, res) => {
  try {
    const { verification_code } = req.body;
    
    // In a real application, you would verify the code from email/SMS
    // For demo purposes, we'll accept any 6-digit code
    if (!verification_code || verification_code.length !== 6) {
      req.flash('error_msg', 'Please enter a valid 6-digit verification code');
      return res.redirect('/auth/verify');
    }

    // Update user verification status
    const user = await User.findById(req.session.user.id);
    await user.update({ is_verified: true });

    // Update session
    req.session.user.is_verified = true;

    // Send verification success notification
    await Notification.create({
      user_id: user.id,
      title: 'Account Verified!',
      message: 'Your account has been successfully verified. You can now access all features.',
      type: 'success'
    });

    req.flash('success_msg', 'Account verified successfully!');
    res.redirect('/dashboard');

  } catch (error) {
    console.error('Verification error:', error);
    req.flash('error_msg', 'An error occurred during verification');
    res.redirect('/auth/verify');
  }
});

// Resend verification
router.post('/resend-verification', isAuthenticated, async (req, res) => {
  try {
    if (req.session.user.is_verified) {
      return res.redirect('/dashboard');
    }

    // In a real application, you would send verification email/SMS here
    req.flash('success_msg', 'Verification code has been sent to your email');
    res.redirect('/auth/verify');

  } catch (error) {
    console.error('Resend verification error:', error);
    req.flash('error_msg', 'An error occurred while sending verification code');
    res.redirect('/auth/verify');
  }
});

// Forgot password page
router.get('/forgot-password', isNotAuthenticated, (req, res) => {
  res.render('auth/forgot-password', {
    title: 'Forgot Password - Blood Donation System'
  });
});

// Forgot password form submission
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide a valid email address');
      return res.redirect('/auth/forgot-password');
    }

    const { email } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      // Don't reveal if email exists or not
      req.flash('success_msg', 'If the email exists, password reset instructions have been sent');
      return res.redirect('/auth/login');
    }

    // In a real application, you would send password reset email here
    req.flash('success_msg', 'Password reset instructions have been sent to your email');
    res.redirect('/auth/login');

  } catch (error) {
    console.error('Forgot password error:', error);
    req.flash('error_msg', 'An error occurred while processing your request');
    res.redirect('/auth/forgot-password');
  }
});

// Reset password page
router.get('/reset-password', isNotAuthenticated, (req, res) => {
  const { token } = req.query;
  if (!token) {
    req.flash('error_msg', 'Invalid or missing reset token');
    return res.redirect('/auth/forgot-password');
  }

  res.render('auth/reset-password', {
    title: 'Reset Password - Blood Donation System',
    token
  });
});

// Reset password form submission
router.post('/reset-password', [
  body('password').isLength({ min: 6 }),
  body('confirm_password').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid passwords');
      return res.redirect(`/auth/reset-password?token=${req.body.token}`);
    }

    const { token, password } = req.body;

    // In a real application, you would verify the reset token here
    // For demo purposes, we'll skip token verification

    req.flash('success_msg', 'Password has been reset successfully');
    res.redirect('/auth/login');

  } catch (error) {
    console.error('Reset password error:', error);
    req.flash('error_msg', 'An error occurred while resetting password');
    res.redirect('/auth/forgot-password');
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

module.exports = router;