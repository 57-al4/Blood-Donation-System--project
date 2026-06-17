const express = require('express');
const router = express.Router();
const { isAuthenticated, requireVerification } = require('../middleware/auth');
const User = require('../models/User');
const Donor = require('../models/Donor');
const Receiver = require('../models/Receiver');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Notification = require('../models/Notification');

// Dashboard home
router.get('/', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id);
    const profile = await user.getProfile();
    const notifications = await Notification.getByUserId(req.session.user.id, 5, 0, true);
    const unreadCount = await Notification.getUnreadCount(req.session.user.id);

    let dashboardData = {
      user,
      profile,
      notifications,
      unreadCount
    };

    // Get role-specific data
    switch (user.role) {
      case 'donor':
        const donor = await Donor.findByUserId(user.id);
        if (donor) {
          const donationHistory = await donor.getDonationHistory(5);
          const badges = await donor.getBadges();
          dashboardData.donationHistory = donationHistory;
          dashboardData.badges = badges;
          dashboardData.donor = donor;
        }
        break;

      case 'receiver':
        const receiver = await Receiver.findByUserId(user.id);
        if (receiver) {
          const bloodRequests = await receiver.getBloodRequests(5);
          dashboardData.bloodRequests = bloodRequests;
          dashboardData.receiver = receiver;
        }
        break;

      case 'hospital':
        const hospital = await Hospital.findByUserId(user.id);
        if (hospital) {
          const bloodStock = await hospital.getBloodStock();
          const pendingRequests = await hospital.getPendingRequests(5);
          const statistics = await hospital.getStatistics();
          dashboardData.bloodStock = bloodStock;
          dashboardData.pendingRequests = pendingRequests;
          dashboardData.statistics = statistics;
          dashboardData.hospital = hospital;
        }
        break;

      case 'admin':
        const userStats = await User.getStatistics();
        const donorStats = await Donor.getStatistics();
        const hospitalStats = await Hospital.getAllStatistics();
        const requestStats = await BloodRequest.getStatistics();
        dashboardData.userStats = userStats;
        dashboardData.donorStats = donorStats;
        dashboardData.hospitalStats = hospitalStats;
        dashboardData.requestStats = requestStats;
        break;
    }

    res.render('dashboard/index', {
      title: 'Dashboard - Blood Donation System',
      ...dashboardData
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    req.flash('error_msg', 'An error occurred while loading dashboard');
    res.redirect('/auth/login');
  }
});

// Profile page
router.get('/profile', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id);
    const profile = await user.getProfile();

    res.render('dashboard/profile', {
      title: 'Profile - Blood Donation System',
      user,
      profile
    });

  } catch (error) {
    console.error('Profile error:', error);
    req.flash('error_msg', 'An error occurred while loading profile');
    res.redirect('/dashboard');
  }
});

// Update profile
router.post('/profile', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id);
    const profile = await user.getProfile();

    if (!profile) {
      req.flash('error_msg', 'Profile not found');
      return res.redirect('/dashboard/profile');
    }

    // Update profile based on role
    switch (user.role) {
      case 'donor':
        const donor = await Donor.findByUserId(user.id);
        await donor.update(req.body);
        break;
      case 'receiver':
        const receiver = await Receiver.findByUserId(user.id);
        await receiver.update(req.body);
        break;
      case 'hospital':
        const hospital = await Hospital.findByUserId(user.id);
        await hospital.update(req.body);
        break;
    }

    req.flash('success_msg', 'Profile updated successfully');
    res.redirect('/dashboard/profile');

  } catch (error) {
    console.error('Profile update error:', error);
    req.flash('error_msg', 'An error occurred while updating profile');
    res.redirect('/dashboard/profile');
  }
});

// Notifications page
router.get('/notifications', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const notifications = await Notification.getByUserId(req.session.user.id, limit, offset);
    const unreadCount = await Notification.getUnreadCount(req.session.user.id);

    res.render('dashboard/notifications', {
      title: 'Notifications - Blood Donation System',
      notifications,
      unreadCount,
      currentPage: page,
      hasNextPage: notifications.length === limit
    });

  } catch (error) {
    console.error('Notifications error:', error);
    req.flash('error_msg', 'An error occurred while loading notifications');
    res.redirect('/dashboard');
  }
});

// Mark notification as read
router.post('/notifications/:id/read', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const notificationId = req.params.id;
    const userId = req.session.user.id;

    // Verify notification belongs to user
    const [notifications] = await promisePool.execute(
      'SELECT * FROM notifications WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    if (notifications.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const notification = new Notification(notifications[0]);
    await notification.markAsRead();

    res.json({ success: true });

  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
});

// Mark all notifications as read
router.post('/notifications/mark-all-read', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const userId = req.session.user.id;
    const updatedCount = await Notification.markAllAsRead(userId);

    res.json({ success: true, updatedCount });

  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
});

// Settings page
router.get('/settings', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id);

    res.render('dashboard/settings', {
      title: 'Settings - Blood Donation System',
      user
    });

  } catch (error) {
    console.error('Settings error:', error);
    req.flash('error_msg', 'An error occurred while loading settings');
    res.redirect('/dashboard');
  }
});

// Update password
router.post('/settings/password', isAuthenticated, requireVerification, [
  body('current_password').isLength({ min: 6 }),
  body('new_password').isLength({ min: 6 }),
  body('confirm_password').custom((value, { req }) => {
    if (value !== req.body.new_password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid passwords');
      return res.redirect('/dashboard/settings');
    }

    const { current_password, new_password } = req.body;
    const user = await User.findById(req.session.user.id);

    const isValidPassword = await user.verifyPassword(current_password);
    if (!isValidPassword) {
      req.flash('error_msg', 'Current password is incorrect');
      return res.redirect('/dashboard/settings');
    }

    await user.update({ password: new_password });

    req.flash('success_msg', 'Password updated successfully');
    res.redirect('/dashboard/settings');

  } catch (error) {
    console.error('Password update error:', error);
    req.flash('error_msg', 'An error occurred while updating password');
    res.redirect('/dashboard/settings');
  }
});

// Delete account
router.post('/settings/delete-account', isAuthenticated, requireVerification, async (req, res) => {
  try {
    const { confirm_email } = req.body;
    const user = await User.findById(req.session.user.id);

    if (confirm_email !== user.email) {
      req.flash('error_msg', 'Email confirmation does not match');
      return res.redirect('/dashboard/settings');
    }

    await user.delete();

    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error:', err);
      }
      req.flash('success_msg', 'Account deleted successfully');
      res.redirect('/');
    });

  } catch (error) {
    console.error('Delete account error:', error);
    req.flash('error_msg', 'An error occurred while deleting account');
    res.redirect('/dashboard/settings');
  }
});

module.exports = router;