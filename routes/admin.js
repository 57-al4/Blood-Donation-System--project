const express = require('express');
const router = express.Router();
const { isAuthenticated, requireVerification, requireRole } = require('../middleware/auth');
const User = require('../models/User');
const Donor = require('../models/Donor');
const Receiver = require('../models/Receiver');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Notification = require('../models/Notification');
const { body, validationResult } = require('express-validator');

// Admin dashboard
router.get('/', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const userStats = await User.getStatistics();
    const donorStats = await Donor.getStatistics();
    const hospitalStats = await Hospital.getAllStatistics();
    const requestStats = await BloodRequest.getStatistics();
    const cityStats = await BloodRequest.getCityStatistics();
    const bloodGroupDemand = await BloodRequest.getBloodGroupDemand();

    res.render('admin/dashboard', {
      title: 'Admin Dashboard - Blood Donation System',
      userStats,
      donorStats,
      hospitalStats,
      requestStats,
      cityStats,
      bloodGroupDemand
    });

  } catch (error) {
    console.error('Admin dashboard error:', error);
    req.flash('error_msg', 'An error occurred while loading admin dashboard');
    res.redirect('/dashboard');
  }
});

// User management
router.get('/users', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;
    const { role, verified, active } = req.query;

    const users = await User.getAll(limit, offset);
    const userStats = await User.getStatistics();

    res.render('admin/users', {
      title: 'User Management - Blood Donation System',
      users,
      userStats,
      currentPage: page,
      hasNextPage: users.length === limit,
      filters: { role, verified, active }
    });

  } catch (error) {
    console.error('User management error:', error);
    req.flash('error_msg', 'An error occurred while loading users');
    res.redirect('/admin');
  }
});

// Verify user
router.post('/users/:id/verify', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await user.update({ is_verified: is_verified === 'true' });

    // Send notification to user
    await Notification.create({
      user_id: user.id,
      title: is_verified === 'true' ? 'Account Verified' : 'Account Verification Revoked',
      message: is_verified === 'true' 
        ? 'Your account has been verified by the administrator.'
        : 'Your account verification has been revoked by the administrator.',
      type: is_verified === 'true' ? 'success' : 'warning'
    });

    res.json({ 
      success: true, 
      message: `User ${is_verified === 'true' ? 'verified' : 'unverified'} successfully` 
    });

  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while verifying user' });
  }
});

// Deactivate user
router.post('/users/:id/deactivate', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await user.update({ is_active: is_active === 'true' });

    // Send notification to user
    await Notification.create({
      user_id: user.id,
      title: is_active === 'true' ? 'Account Reactivated' : 'Account Deactivated',
      message: is_active === 'true' 
        ? 'Your account has been reactivated by the administrator.'
        : 'Your account has been deactivated by the administrator.',
      type: is_active === 'true' ? 'success' : 'warning'
    });

    res.json({ 
      success: true, 
      message: `User ${is_active === 'true' ? 'reactivated' : 'deactivated'} successfully` 
    });

  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while updating user status' });
  }
});

// Hospital management
router.get('/hospitals', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;
    const { city, verified } = req.query;

    const hospitals = await Hospital.getAll(limit, offset, { city, verified });
    const hospitalStats = await Hospital.getAllStatistics();

    res.render('admin/hospitals', {
      title: 'Hospital Management - Blood Donation System',
      hospitals,
      hospitalStats,
      currentPage: page,
      hasNextPage: hospitals.length === limit,
      filters: { city, verified }
    });

  } catch (error) {
    console.error('Hospital management error:', error);
    req.flash('error_msg', 'An error occurred while loading hospitals');
    res.redirect('/admin');
  }
});

// Verify hospital
router.post('/hospitals/:id/verify', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified } = req.body;

    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.verify(is_verified === 'true');

    // Send notification to hospital
    await Notification.create({
      user_id: hospital.user_id,
      title: is_verified === 'true' ? 'Hospital Verified' : 'Hospital Verification Revoked',
      message: is_verified === 'true' 
        ? 'Your hospital account has been verified by the administrator.'
        : 'Your hospital verification has been revoked by the administrator.',
      type: is_verified === 'true' ? 'success' : 'warning'
    });

    res.json({ 
      success: true, 
      message: `Hospital ${is_verified === 'true' ? 'verified' : 'unverified'} successfully` 
    });

  } catch (error) {
    console.error('Verify hospital error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while verifying hospital' });
  }
});

// Blood requests management
router.get('/blood-requests', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;
    const { status, urgency, blood_group, city } = req.query;

    const filters = { status, urgency, blood_group, city };
    const bloodRequests = await BloodRequest.getAll(filters, limit, offset);
    const requestStats = await BloodRequest.getStatistics();

    res.render('admin/blood-requests', {
      title: 'Blood Requests Management - Blood Donation System',
      bloodRequests,
      requestStats,
      currentPage: page,
      hasNextPage: bloodRequests.length === limit,
      filters
    });

  } catch (error) {
    console.error('Blood requests management error:', error);
    req.flash('error_msg', 'An error occurred while loading blood requests');
    res.redirect('/admin');
  }
});

// System settings
router.get('/settings', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    // Get system settings from database
    const { promisePool } = require('../config/database');
    const [settings] = await promisePool.execute('SELECT * FROM system_settings ORDER BY setting_key');

    const settingsObj = {};
    settings.forEach(setting => {
      settingsObj[setting.setting_key] = setting.setting_value;
    });

    res.render('admin/settings', {
      title: 'System Settings - Blood Donation System',
      settings: settingsObj
    });

  } catch (error) {
    console.error('System settings error:', error);
    req.flash('error_msg', 'An error occurred while loading system settings');
    res.redirect('/admin');
  }
});

// Update system settings
router.post('/settings', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const { promisePool } = require('../config/database');
    const settings = req.body;

    for (const [key, value] of Object.entries(settings)) {
      await promisePool.execute(
        'UPDATE system_settings SET setting_value = ? WHERE setting_key = ?',
        [value, key]
      );
    }

    req.flash('success_msg', 'System settings updated successfully');
    res.redirect('/admin/settings');

  } catch (error) {
    console.error('Update settings error:', error);
    req.flash('error_msg', 'An error occurred while updating system settings');
    res.redirect('/admin/settings');
  }
});

// Reports and analytics
router.get('/reports', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const userStats = await User.getStatistics();
    const donorStats = await Donor.getStatistics();
    const hospitalStats = await Hospital.getAllStatistics();
    const requestStats = await BloodRequest.getStatistics();
    const cityStats = await BloodRequest.getCityStatistics();
    const bloodGroupDemand = await BloodRequest.getBloodGroupDemand();
    const notificationStats = await Notification.getStatistics();

    res.render('admin/reports', {
      title: 'Reports & Analytics - Blood Donation System',
      userStats,
      donorStats,
      hospitalStats,
      requestStats,
      cityStats,
      bloodGroupDemand,
      notificationStats
    });

  } catch (error) {
    console.error('Reports error:', error);
    req.flash('error_msg', 'An error occurred while loading reports');
    res.redirect('/admin');
  }
});

// Send system notification
router.get('/send-notification', isAuthenticated, requireVerification, requireRole('admin'), (req, res) => {
  res.render('admin/send-notification', {
    title: 'Send System Notification - Blood Donation System'
  });
});

// Send system notification
router.post('/send-notification', isAuthenticated, requireVerification, requireRole('admin'), [
  body('title').trim().isLength({ min: 5, max: 255 }),
  body('message').trim().isLength({ min: 10, max: 1000 }),
  body('type').isIn(['info', 'success', 'warning', 'error', 'emergency']),
  body('target_roles').optional().isArray(),
  body('target_cities').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid notification details');
      return res.redirect('/admin/send-notification');
    }

    const { title, message, type, target_roles, target_cities } = req.body;

    // Get target users based on criteria
    const { promisePool } = require('../config/database');
    let query = 'SELECT u.id FROM users u WHERE u.is_active = 1';
    const params = [];

    if (target_roles && target_roles.length > 0) {
      const placeholders = target_roles.map(() => '?').join(',');
      query += ` AND u.role IN (${placeholders})`;
      params.push(...target_roles);
    }

    if (target_cities && target_cities.length > 0) {
      const placeholders = target_cities.map(() => '?').join(',');
      query += ` AND (
        (u.role = 'donor' AND EXISTS (SELECT 1 FROM donors d WHERE d.user_id = u.id AND d.city IN (${placeholders}))) OR
        (u.role = 'receiver' AND EXISTS (SELECT 1 FROM receivers r WHERE r.user_id = u.id AND r.city IN (${placeholders}))) OR
        (u.role = 'hospital' AND EXISTS (SELECT 1 FROM hospitals h WHERE h.user_id = u.id AND h.city IN (${placeholders})))
      )`;
      params.push(...target_cities, ...target_cities, ...target_cities);
    }

    const [users] = await promisePool.execute(query, params);

    if (users.length === 0) {
      req.flash('error_msg', 'No users found matching the criteria');
      return res.redirect('/admin/send-notification');
    }

    // Create notifications
    const notifications = users.map(user => ({
      user_id: user.id,
      title,
      message,
      type
    }));

    await Notification.createMultiple(notifications);

    req.flash('success_msg', `Notification sent to ${users.length} users successfully`);
    res.redirect('/admin/send-notification');

  } catch (error) {
    console.error('Send notification error:', error);
    req.flash('error_msg', 'An error occurred while sending notification');
    res.redirect('/admin/send-notification');
  }
});

// Data export
router.get('/export', isAuthenticated, requireVerification, requireRole('admin'), async (req, res) => {
  try {
    const { format, table } = req.query;
    
    if (!format || !['csv', 'json'].includes(format)) {
      req.flash('error_msg', 'Invalid export format');
      return res.redirect('/admin');
    }

    if (!table || !['users', 'donors', 'receivers', 'hospitals', 'blood_requests', 'donation_history'].includes(table)) {
      req.flash('error_msg', 'Invalid table name');
      return res.redirect('/admin');
    }

    const { promisePool } = require('../config/database');
    const [data] = await promisePool.execute(`SELECT * FROM ${table}`);

    if (format === 'csv') {
      const json2csv = require('json2csv');
      const csv = json2csv.parse(data);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${table}_export.csv"`);
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${table}_export.json"`);
      res.json(data);
    }

  } catch (error) {
    console.error('Export error:', error);
    req.flash('error_msg', 'An error occurred while exporting data');
    res.redirect('/admin');
  }
});

module.exports = router;