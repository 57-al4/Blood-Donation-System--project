const express = require('express');
const router = express.Router();
const { isAuthenticated, requireVerification, requireRole } = require('../middleware/auth');
const Donor = require('../models/Donor');
const BloodRequest = require('../models/BloodRequest');
const Notification = require('../models/Notification');
const { body, validationResult } = require('express-validator');

// Donor dashboard
router.get('/', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    const donationHistory = await donor.getDonationHistory(10);
    const badges = await donor.getBadges();
    const emergencyRequests = await BloodRequest.getEmergencyRequests(donor.city, donor.blood_group, 5);

    res.render('donor/dashboard', {
      title: 'Donor Dashboard - Blood Donation System',
      donor,
      donationHistory,
      badges,
      emergencyRequests
    });

  } catch (error) {
    console.error('Donor dashboard error:', error);
    req.flash('error_msg', 'An error occurred while loading donor dashboard');
    res.redirect('/dashboard');
  }
});

// Donation history
router.get('/donation-history', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const donationHistory = await donor.getDonationHistory(limit, offset);

    res.render('donor/donation-history', {
      title: 'Donation History - Blood Donation System',
      donor,
      donationHistory,
      currentPage: page,
      hasNextPage: donationHistory.length === limit
    });

  } catch (error) {
    console.error('Donation history error:', error);
    req.flash('error_msg', 'An error occurred while loading donation history');
    res.redirect('/donor');
  }
});

// Badges and achievements
router.get('/badges', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    const badges = await donor.getBadges();
    const leaderboard = await Donor.getLeaderboard(10);

    res.render('donor/badges', {
      title: 'Badges & Achievements - Blood Donation System',
      donor,
      badges,
      leaderboard
    });

  } catch (error) {
    console.error('Badges error:', error);
    req.flash('error_msg', 'An error occurred while loading badges');
    res.redirect('/donor');
  }
});

// Update availability
router.post('/availability', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const { is_available } = req.body;
    const donor = await Donor.findByUserId(req.session.user.id);

    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }

    await donor.updateAvailability(is_available === 'true');

    res.json({ 
      success: true, 
      message: `Availability updated to ${is_available === 'true' ? 'available' : 'unavailable'}` 
    });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while updating availability' });
  }
});

// Emergency requests
router.get('/emergency-requests', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    const { city, blood_group } = req.query;
    const searchCity = city || donor.city;
    const searchBloodGroup = blood_group || donor.blood_group;

    const emergencyRequests = await BloodRequest.getEmergencyRequests(searchCity, searchBloodGroup, 20);

    res.render('donor/emergency-requests', {
      title: 'Emergency Requests - Blood Donation System',
      donor,
      emergencyRequests,
      searchParams: { city: searchCity, blood_group: searchBloodGroup }
    });

  } catch (error) {
    console.error('Emergency requests error:', error);
    req.flash('error_msg', 'An error occurred while loading emergency requests');
    res.redirect('/donor');
  }
});

// Respond to emergency request
router.post('/respond-emergency/:requestId', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const { requestId } = req.params;
    const donor = await Donor.findByUserId(req.session.user.id);

    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }

    if (!donor.is_available) {
      return res.status(400).json({ success: false, message: 'You are not currently available for donation' });
    }

    // Get the blood request
    const bloodRequest = await BloodRequest.findById(requestId);
    if (!bloodRequest) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    // Check if donor is eligible
    const today = new Date();
    const nextEligibleDate = new Date(donor.next_eligible_date);
    
    if (nextEligibleDate > today) {
      return res.status(400).json({ 
        success: false, 
        message: `You are not eligible to donate until ${donor.next_eligible_date}` 
      });
    }

    // Send notification to receiver
    await Notification.create({
      user_id: bloodRequest.receiver_id,
      title: 'Donor Response',
      message: `${donor.first_name} ${donor.last_name} has responded to your emergency blood request. Contact: ${donor.phone}`,
      type: 'info'
    });

    res.json({ 
      success: true, 
      message: 'Your response has been sent to the requester' 
    });

  } catch (error) {
    console.error('Respond to emergency error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while responding to emergency request' });
  }
});

// Donation appointment
router.get('/appointment', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    res.render('donor/appointment', {
      title: 'Schedule Donation - Blood Donation System',
      donor
    });

  } catch (error) {
    console.error('Appointment error:', error);
    req.flash('error_msg', 'An error occurred while loading appointment page');
    res.redirect('/donor');
  }
});

// Schedule donation appointment
router.post('/appointment', isAuthenticated, requireVerification, requireRole('donor'), [
  body('hospital_id').isInt(),
  body('appointment_date').isISO8601(),
  body('appointment_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error_msg', 'Please provide valid appointment details');
      return res.redirect('/donor/appointment');
    }

    const { hospital_id, appointment_date, appointment_time, notes } = req.body;
    const donor = await Donor.findByUserId(req.session.user.id);

    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/donor');
    }

    // Check if donor is eligible
    const today = new Date();
    const appointmentDate = new Date(appointment_date);
    const nextEligibleDate = new Date(donor.next_eligible_date);
    
    if (nextEligibleDate > appointmentDate) {
      req.flash('error_msg', `You are not eligible to donate until ${donor.next_eligible_date}`);
      return res.redirect('/donor/appointment');
    }

    // In a real application, you would create an appointment record here
    // For now, we'll just show a success message

    req.flash('success_msg', 'Donation appointment scheduled successfully!');
    res.redirect('/donor');

  } catch (error) {
    console.error('Schedule appointment error:', error);
    req.flash('error_msg', 'An error occurred while scheduling appointment');
    res.redirect('/donor/appointment');
  }
});

// Donor statistics
router.get('/statistics', isAuthenticated, requireVerification, requireRole('donor'), async (req, res) => {
  try {
    const donor = await Donor.findByUserId(req.session.user.id);
    if (!donor) {
      req.flash('error_msg', 'Donor profile not found');
      return res.redirect('/dashboard');
    }

    const donationHistory = await donor.getDonationHistory(100); // Get all donations for statistics
    const badges = await donor.getBadges();

    // Calculate statistics
    const totalDonations = donor.total_donations;
    const totalPoints = donor.points;
    const lastDonation = donor.last_donation_date;
    const nextEligible = donor.next_eligible_date;
    const badgesCount = badges.length;

    // Calculate monthly donations for the last 12 months
    const monthlyDonations = {};
    const currentDate = new Date();
    
    for (let i = 0; i < 12; i++) {
      const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const monthKey = month.toISOString().substring(0, 7);
      monthlyDonations[monthKey] = 0;
    }

    donationHistory.forEach(donation => {
      const donationDate = new Date(donation.donation_date);
      const monthKey = donationDate.toISOString().substring(0, 7);
      if (monthlyDonations.hasOwnProperty(monthKey)) {
        monthlyDonations[monthKey]++;
      }
    });

    res.render('donor/statistics', {
      title: 'Donor Statistics - Blood Donation System',
      donor,
      statistics: {
        totalDonations,
        totalPoints,
        lastDonation,
        nextEligible,
        badgesCount,
        monthlyDonations
      }
    });

  } catch (error) {
    console.error('Donor statistics error:', error);
    req.flash('error_msg', 'An error occurred while loading statistics');
    res.redirect('/donor');
  }
});

module.exports = router;