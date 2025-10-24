const express = require('express');
const router = express.Router();
const { isNotAuthenticated } = require('../middleware/auth');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');

// Home page
router.get('/', isNotAuthenticated, async (req, res) => {
  try {
    // Get recent emergency requests
    const emergencyRequests = await BloodRequest.getEmergencyRequests(null, null, 5);
    
    // Get statistics
    const donorStats = await Donor.getStatistics();
    const hospitalStats = await Hospital.getAllStatistics();
    
    res.render('index', {
      title: 'Blood Donation Management System',
      emergencyRequests,
      donorStats,
      hospitalStats
    });
  } catch (error) {
    console.error('Error loading home page:', error);
    res.render('index', {
      title: 'Blood Donation Management System',
      emergencyRequests: [],
      donorStats: [],
      hospitalStats: []
    });
  }
});

// About page
router.get('/about', (req, res) => {
  res.render('about', {
    title: 'About Us - Blood Donation Management System'
  });
});

// Contact page
router.get('/contact', (req, res) => {
  res.render('contact', {
    title: 'Contact Us - Blood Donation Management System'
  });
});

// Search donors page
router.get('/search-donors', async (req, res) => {
  try {
    const { blood_group, city } = req.query;
    let donors = [];

    if (blood_group && city) {
      donors = await Donor.searchByBloodGroupAndCity(blood_group, city);
    }

    res.render('search-donors', {
      title: 'Search Donors',
      donors,
      searchParams: { blood_group, city }
    });
  } catch (error) {
    console.error('Error searching donors:', error);
    res.render('search-donors', {
      title: 'Search Donors',
      donors: [],
      searchParams: {}
    });
  }
});

// Emergency requests page
router.get('/emergency-requests', async (req, res) => {
  try {
    const { city, blood_group } = req.query;
    const emergencyRequests = await BloodRequest.getEmergencyRequests(city, blood_group, 20);

    res.render('emergency-requests', {
      title: 'Emergency Blood Requests',
      emergencyRequests,
      searchParams: { city, blood_group }
    });
  } catch (error) {
    console.error('Error loading emergency requests:', error);
    res.render('emergency-requests', {
      title: 'Emergency Blood Requests',
      emergencyRequests: [],
      searchParams: {}
    });
  }
});

// Hospitals page
router.get('/hospitals', async (req, res) => {
  try {
    const { city, state } = req.query;
    const hospitals = await Hospital.getAll(50, 0, { city, state, verified: true });

    res.render('hospitals', {
      title: 'Hospitals & Blood Banks',
      hospitals,
      searchParams: { city, state }
    });
  } catch (error) {
    console.error('Error loading hospitals:', error);
    res.render('hospitals', {
      title: 'Hospitals & Blood Banks',
      hospitals: [],
      searchParams: {}
    });
  }
});

// Blood compatibility page
router.get('/blood-compatibility', (req, res) => {
  res.render('blood-compatibility', {
    title: 'Blood Type Compatibility'
  });
});

// Donation guidelines page
router.get('/donation-guidelines', (req, res) => {
  res.render('donation-guidelines', {
    title: 'Blood Donation Guidelines'
  });
});

// FAQ page
router.get('/faq', (req, res) => {
  res.render('faq', {
    title: 'Frequently Asked Questions'
  });
});

// Privacy policy page
router.get('/privacy-policy', (req, res) => {
  res.render('privacy-policy', {
    title: 'Privacy Policy'
  });
});

// Terms of service page
router.get('/terms-of-service', (req, res) => {
  res.render('terms-of-service', {
    title: 'Terms of Service'
  });
});

module.exports = router;