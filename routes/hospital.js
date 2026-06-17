const express = require('express');
const router = express.Router();
const { isAuthenticated, requireVerification, requireRole } = require('../middleware/auth');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const Notification = require('../models/Notification');
const { body, validationResult } = require('express-validator');

// Hospital dashboard
router.get('/', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const bloodStock = await hospital.getBloodStock();
    const pendingRequests = await hospital.getPendingRequests(10);
    const statistics = await hospital.getStatistics();

    res.render('hospital/dashboard', {
      title: 'Hospital Dashboard - Blood Donation System',
      hospital,
      bloodStock,
      pendingRequests,
      statistics
    });

  } catch (error) {
    console.error('Hospital dashboard error:', error);
    req.flash('error_msg', 'An error occurred while loading hospital dashboard');
    res.redirect('/dashboard');
  }
});

// Blood stock management
router.get('/blood-stock', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const bloodStock = await hospital.getBloodStock();

    res.render('hospital/blood-stock', {
      title: 'Blood Stock Management - Blood Donation System',
      hospital,
      bloodStock
    });

  } catch (error) {
    console.error('Blood stock error:', error);
    req.flash('error_msg', 'An error occurred while loading blood stock');
    res.redirect('/hospital');
  }
});

// Update blood stock
router.post('/blood-stock', isAuthenticated, requireVerification, requireRole('hospital'), [
  body('blood_group').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('units_available').isInt({ min: 0 }),
  body('units_reserved').isInt({ min: 0 }),
  body('expiry_date').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid blood stock information');
      return res.redirect('/hospital/blood-stock');
    }

    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const { blood_group, units_available, units_reserved, expiry_date } = req.body;

    await hospital.updateBloodStock(blood_group, units_available, units_reserved, expiry_date);

    req.flash('success_msg', 'Blood stock updated successfully');
    res.redirect('/hospital/blood-stock');

  } catch (error) {
    console.error('Update blood stock error:', error);
    req.flash('error_msg', 'An error occurred while updating blood stock');
    res.redirect('/hospital/blood-stock');
  }
});

// Blood requests management
router.get('/requests', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const pendingRequests = await hospital.getPendingRequests(limit, offset);

    res.render('hospital/requests', {
      title: 'Blood Requests Management - Blood Donation System',
      hospital,
      pendingRequests,
      currentPage: page,
      hasNextPage: pendingRequests.length === limit
    });

  } catch (error) {
    console.error('Blood requests error:', error);
    req.flash('error_msg', 'An error occurred while loading blood requests');
    res.redirect('/hospital');
  }
});

// Process blood request
router.post('/requests/:id/process', isAuthenticated, requireVerification, requireRole('hospital'), [
  body('action').isIn(['approve', 'decline']),
  body('notes').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid action');
      return res.redirect('/hospital/requests');
    }

    const { id } = req.params;
    const { action, notes } = req.body;
    const hospital = await Hospital.findByUserId(req.session.user.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital profile not found' });
    }

    const bloodRequest = await BloodRequest.findById(id);
    if (!bloodRequest || bloodRequest.hospital_id !== hospital.id) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    await hospital.processBloodRequest(id, action, req.session.user.id);

    // Send notification to receiver
    await Notification.sendRequestStatusUpdate(bloodRequest.receiver_id, id, action === 'approve' ? 'approved' : 'declined');

    res.json({ 
      success: true, 
      message: `Blood request ${action}d successfully` 
    });

  } catch (error) {
    console.error('Process request error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while processing request' });
  }
});

// Donation history
router.get('/donation-history', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const donationHistory = await hospital.getDonationHistory(limit, offset);

    res.render('hospital/donation-history', {
      title: 'Donation History - Blood Donation System',
      hospital,
      donationHistory,
      currentPage: page,
      hasNextPage: donationHistory.length === limit
    });

  } catch (error) {
    console.error('Donation history error:', error);
    req.flash('error_msg', 'An error occurred while loading donation history');
    res.redirect('/hospital');
  }
});

// Record donation
router.get('/record-donation', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    res.render('hospital/record-donation', {
      title: 'Record Donation - Blood Donation System',
      hospital
    });

  } catch (error) {
    console.error('Record donation error:', error);
    req.flash('error_msg', 'An error occurred while loading record donation page');
    res.redirect('/hospital');
  }
});

// Submit donation record
router.post('/record-donation', isAuthenticated, requireVerification, requireRole('hospital'), [
  body('donor_id').isInt(),
  body('blood_group').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('units_donated').isFloat({ min: 0.5, max: 2.0 }),
  body('hemoglobin_level').optional().isFloat({ min: 10, max: 20 }),
  body('blood_pressure').optional().matches(/^\d{2,3}\/\d{2,3}$/),
  body('weight').optional().isFloat({ min: 40, max: 200 }),
  body('temperature').optional().isFloat({ min: 35, max: 40 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid donation information');
      return res.redirect('/hospital/record-donation');
    }

    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const { donor_id, ...donationData } = req.body;
    const donor = await Donor.findById(donor_id);

    if (!donor) {
      req.flash('error_msg', 'Donor not found');
      return res.redirect('/hospital/record-donation');
    }

    // Add donation record
    await donor.addDonation({
      ...donationData,
      hospital_id: hospital.id
    });

    // Update blood stock
    const currentStock = await hospital.getBloodStock();
    const existingStock = currentStock.find(stock => stock.blood_group === donationData.blood_group);
    const newUnits = existingStock ? existingStock.units_available + parseFloat(donationData.units_donated) : parseFloat(donationData.units_donated);
    
    await hospital.updateBloodStock(donationData.blood_group, newUnits, existingStock?.units_reserved || 0);

    // Check and award badges
    await donor.checkAndAwardBadges();

    req.flash('success_msg', 'Donation recorded successfully');
    res.redirect('/hospital/donation-history');

  } catch (error) {
    console.error('Record donation error:', error);
    req.flash('error_msg', 'An error occurred while recording donation');
    res.redirect('/hospital/record-donation');
  }
});

// Reports and analytics
router.get('/reports', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const statistics = await hospital.getStatistics();
    const bloodStock = await hospital.getBloodStock();
    const donationHistory = await hospital.getDonationHistory(100); // Get more data for reports

    // Calculate monthly statistics
    const monthlyStats = {};
    const currentDate = new Date();
    
    for (let i = 0; i < 12; i++) {
      const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const monthKey = month.toISOString().substring(0, 7);
      monthlyStats[monthKey] = {
        donations: 0,
        units: 0,
        donors: new Set()
      };
    }

    donationHistory.forEach(donation => {
      const donationDate = new Date(donation.donation_date);
      const monthKey = donationDate.toISOString().substring(0, 7);
      if (monthlyStats[monthKey]) {
        monthlyStats[monthKey].donations++;
        monthlyStats[monthKey].units += parseFloat(donation.units_donated);
        monthlyStats[monthKey].donors.add(donation.donor_id);
      }
    });

    // Convert Set to count
    Object.keys(monthlyStats).forEach(month => {
      monthlyStats[month].unique_donors = monthlyStats[month].donors.size;
      delete monthlyStats[month].donors;
    });

    res.render('hospital/reports', {
      title: 'Reports & Analytics - Blood Donation System',
      hospital,
      statistics,
      bloodStock,
      monthlyStats
    });

  } catch (error) {
    console.error('Reports error:', error);
    req.flash('error_msg', 'An error occurred while loading reports');
    res.redirect('/hospital');
  }
});

// Search donors for hospital
router.get('/search-donors', isAuthenticated, requireVerification, requireRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.session.user.id);
    if (!hospital) {
      req.flash('error_msg', 'Hospital profile not found');
      return res.redirect('/dashboard');
    }

    const { blood_group, city } = req.query;
    let donors = [];

    if (blood_group && city) {
      donors = await Donor.searchByBloodGroupAndCity(blood_group, city);
    }

    res.render('hospital/search-donors', {
      title: 'Search Donors - Blood Donation System',
      hospital,
      donors,
      searchParams: { blood_group, city }
    });

  } catch (error) {
    console.error('Search donors error:', error);
    req.flash('error_msg', 'An error occurred while searching donors');
    res.redirect('/hospital');
  }
});

module.exports = router;