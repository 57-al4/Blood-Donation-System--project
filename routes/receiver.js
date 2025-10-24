const express = require('express');
const router = express.Router();
const { isAuthenticated, requireVerification, requireRole } = require('../middleware/auth');
const Receiver = require('../models/Receiver');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const Notification = require('../models/Notification');
const { body, validationResult } = require('express-validator');

// Receiver dashboard
router.get('/', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const bloodRequests = await receiver.getBloodRequests(10);
    const emergencyRequests = await BloodRequest.getEmergencyRequests(receiver.city, receiver.blood_group_required, 5);

    res.render('receiver/dashboard', {
      title: 'Receiver Dashboard - Blood Donation System',
      receiver,
      bloodRequests,
      emergencyRequests
    });

  } catch (error) {
    console.error('Receiver dashboard error:', error);
    req.flash('error_msg', 'An error occurred while loading receiver dashboard');
    res.redirect('/dashboard');
  }
});

// Create blood request
router.get('/create-request', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const hospitals = await Hospital.getAll(50, 0, { city: receiver.city, verified: true });

    res.render('receiver/create-request', {
      title: 'Create Blood Request - Blood Donation System',
      receiver,
      hospitals
    });

  } catch (error) {
    console.error('Create request error:', error);
    req.flash('error_msg', 'An error occurred while loading create request page');
    res.redirect('/receiver');
  }
});

// Submit blood request
router.post('/create-request', isAuthenticated, requireVerification, requireRole('receiver'), [
  body('blood_group_required').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('units_required').isInt({ min: 1, max: 10 }),
  body('urgency').isIn(['low', 'medium', 'high', 'critical']),
  body('required_date').isISO8601(),
  body('description').trim().isLength({ min: 10, max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please fill all fields correctly');
      return res.redirect('/receiver/create-request');
    }

    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const requestData = {
      ...req.body,
      receiver_id: receiver.id,
      contact_phone: receiver.phone,
      address: receiver.address,
      city: receiver.city
    };

    const requestId = await BloodRequest.create(requestData);

    // Send emergency notification to donors if urgent
    if (req.body.urgency === 'critical' || req.body.urgency === 'high') {
      await Notification.sendEmergencyNotification(
        req.body.blood_group_required,
        receiver.city,
        `URGENT: Blood needed - ${req.body.units_required} units of ${req.body.blood_group_required} required by ${req.body.required_date}. Contact: ${receiver.phone}`
      );
    }

    req.flash('success_msg', 'Blood request created successfully!');
    res.redirect('/receiver');

  } catch (error) {
    console.error('Create request error:', error);
    req.flash('error_msg', 'An error occurred while creating blood request');
    res.redirect('/receiver/create-request');
  }
});

// Blood requests history
router.get('/requests', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const bloodRequests = await receiver.getBloodRequests(limit, offset);

    res.render('receiver/requests', {
      title: 'Blood Requests - Blood Donation System',
      receiver,
      bloodRequests,
      currentPage: page,
      hasNextPage: bloodRequests.length === limit
    });

  } catch (error) {
    console.error('Blood requests error:', error);
    req.flash('error_msg', 'An error occurred while loading blood requests');
    res.redirect('/receiver');
  }
});

// Search donors
router.get('/search-donors', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const { blood_group, city } = req.query;
    let donors = [];

    if (blood_group && city) {
      donors = await Donor.searchByBloodGroupAndCity(blood_group, city);
    }

    res.render('receiver/search-donors', {
      title: 'Search Donors - Blood Donation System',
      receiver,
      donors,
      searchParams: { blood_group, city }
    });

  } catch (error) {
    console.error('Search donors error:', error);
    req.flash('error_msg', 'An error occurred while searching donors');
    res.redirect('/receiver');
  }
});

// Contact donor
router.post('/contact-donor/:donorId', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const { donorId } = req.params;
    const { message } = req.body;
    const receiver = await Receiver.findByUserId(req.session.user.id);

    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver profile not found' });
    }

    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor not found' });
    }

    // Send notification to donor
    await Notification.create({
      user_id: donor.user_id,
      title: 'Contact Request',
      message: `${receiver.first_name} ${receiver.last_name} wants to contact you regarding blood donation. Message: ${message}. Contact: ${receiver.phone}`,
      type: 'info'
    });

    res.json({ 
      success: true, 
      message: 'Your contact request has been sent to the donor' 
    });

  } catch (error) {
    console.error('Contact donor error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while contacting donor' });
  }
});

// View blood request details
router.get('/request/:id', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const { id } = req.params;
    const receiver = await Receiver.findByUserId(req.session.user.id);

    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const bloodRequest = await BloodRequest.findById(id);

    if (!bloodRequest || bloodRequest.receiver_id !== receiver.id) {
      req.flash('error_msg', 'Blood request not found');
      return res.redirect('/receiver/requests');
    }

    // Get available donors for this request
    const availableDonors = await Donor.getAvailableForEmergency(
      bloodRequest.blood_group_required,
      bloodRequest.city
    );

    res.render('receiver/request-details', {
      title: 'Blood Request Details - Blood Donation System',
      receiver,
      bloodRequest,
      availableDonors
    });

  } catch (error) {
    console.error('Request details error:', error);
    req.flash('error_msg', 'An error occurred while loading request details');
    res.redirect('/receiver/requests');
  }
});

// Cancel blood request
router.post('/request/:id/cancel', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const { id } = req.params;
    const receiver = await Receiver.findByUserId(req.session.user.id);

    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver profile not found' });
    }

    const bloodRequest = await BloodRequest.findById(id);

    if (!bloodRequest || bloodRequest.receiver_id !== receiver.id) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    if (bloodRequest.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Cannot cancel this request' });
    }

    await bloodRequest.updateStatus('cancelled');

    res.json({ 
      success: true, 
      message: 'Blood request cancelled successfully' 
    });

  } catch (error) {
    console.error('Cancel request error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while cancelling request' });
  }
});

// Emergency requests
router.get('/emergency-requests', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const { city, blood_group } = req.query;
    const searchCity = city || receiver.city;
    const searchBloodGroup = blood_group || receiver.blood_group_required;

    const emergencyRequests = await BloodRequest.getEmergencyRequests(searchCity, searchBloodGroup, 20);

    res.render('receiver/emergency-requests', {
      title: 'Emergency Requests - Blood Donation System',
      receiver,
      emergencyRequests,
      searchParams: { city: searchCity, blood_group: searchBloodGroup }
    });

  } catch (error) {
    console.error('Emergency requests error:', error);
    req.flash('error_msg', 'An error occurred while loading emergency requests');
    res.redirect('/receiver');
  }
});

// Hospital stock check
router.get('/hospital-stock', isAuthenticated, requireVerification, requireRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.session.user.id);
    if (!receiver) {
      req.flash('error_msg', 'Receiver profile not found');
      return res.redirect('/dashboard');
    }

    const { city, blood_group } = req.query;
    const searchCity = city || receiver.city;
    const searchBloodGroup = blood_group || receiver.blood_group_required;

    const hospitals = await Hospital.searchByLocation(searchCity);

    // Get blood stock for each hospital
    const hospitalsWithStock = await Promise.all(
      hospitals.map(async (hospital) => {
        const bloodStock = await hospital.getBloodStock();
        return {
          ...hospital,
          bloodStock: bloodStock.find(stock => stock.blood_group === searchBloodGroup) || {
            blood_group: searchBloodGroup,
            units_available: 0,
            units_reserved: 0
          }
        };
      })
    );

    res.render('receiver/hospital-stock', {
      title: 'Hospital Blood Stock - Blood Donation System',
      receiver,
      hospitals: hospitalsWithStock,
      searchParams: { city: searchCity, blood_group: searchBloodGroup }
    });

  } catch (error) {
    console.error('Hospital stock error:', error);
    req.flash('error_msg', 'An error occurred while loading hospital stock');
    res.redirect('/receiver');
  }
});

module.exports = router;