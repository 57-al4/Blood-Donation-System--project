const express = require('express');
const router = express.Router();
const { verifyToken, requireApiRole, requireApiVerification } = require('../middleware/auth');
const Donor = require('../models/Donor');
const Receiver = require('../models/Receiver');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Notification = require('../models/Notification');

// API Routes for mobile app and external integrations

// Get emergency requests (public API)
router.get('/emergency-requests', async (req, res) => {
  try {
    const { city, blood_group, limit = 10 } = req.query;
    const emergencyRequests = await BloodRequest.getEmergencyRequests(city, blood_group, parseInt(limit));

    res.json({
      success: true,
      data: emergencyRequests
    });
  } catch (error) {
    console.error('Emergency requests API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching emergency requests'
    });
  }
});

// Search donors (public API)
router.get('/search-donors', async (req, res) => {
  try {
    const { blood_group, city, limit = 20 } = req.query;

    if (!blood_group || !city) {
      return res.status(400).json({
        success: false,
        message: 'Blood group and city are required'
      });
    }

    const donors = await Donor.searchByBloodGroupAndCity(blood_group, city, parseInt(limit));

    res.json({
      success: true,
      data: donors
    });
  } catch (error) {
    console.error('Search donors API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while searching donors'
    });
  }
});

// Get hospitals (public API)
router.get('/hospitals', async (req, res) => {
  try {
    const { city, state, limit = 50 } = req.query;
    const hospitals = await Hospital.getAll(parseInt(limit), 0, { city, state, verified: true });

    res.json({
      success: true,
      data: hospitals
    });
  } catch (error) {
    console.error('Hospitals API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching hospitals'
    });
  }
});

// Get blood stock for hospital
router.get('/hospitals/:id/blood-stock', async (req, res) => {
  try {
    const { id } = req.params;
    const hospital = await Hospital.findById(id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }

    const bloodStock = await hospital.getBloodStock();

    res.json({
      success: true,
      data: bloodStock
    });
  } catch (error) {
    console.error('Blood stock API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching blood stock'
    });
  }
});

// Get statistics (public API)
router.get('/statistics', async (req, res) => {
  try {
    const donorStats = await Donor.getStatistics();
    const hospitalStats = await Hospital.getAllStatistics();
    const requestStats = await BloodRequest.getStatistics();

    res.json({
      success: true,
      data: {
        donors: donorStats,
        hospitals: hospitalStats,
        requests: requestStats
      }
    });
  } catch (error) {
    console.error('Statistics API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching statistics'
    });
  }
});

// Protected API routes (require authentication)

// Get user profile
router.get('/profile', verifyToken, requireApiVerification, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    const profile = await user.getProfile();

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          is_verified: user.is_verified,
          is_active: user.is_active
        },
        profile
      }
    });
  } catch (error) {
    console.error('Profile API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching profile'
    });
  }
});

// Update user profile
router.put('/profile', verifyToken, requireApiVerification, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.id);
    const profile = await user.getProfile();

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found'
      });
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

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update profile API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating profile'
    });
  }
});

// Get notifications
router.get('/notifications', verifyToken, requireApiVerification, async (req, res) => {
  try {
    const { page = 1, limit = 20, unread_only = false } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const notifications = await Notification.getByUserId(
      req.user.id,
      parseInt(limit),
      offset,
      unread_only === 'true'
    );

    const unreadCount = await Notification.getUnreadCount(req.user.id);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasNextPage: notifications.length === parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Notifications API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching notifications'
    });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', verifyToken, requireApiVerification, async (req, res) => {
  try {
    const { id } = req.params;
    const { promisePool } = require('../config/database');

    // Verify notification belongs to user
    const [notifications] = await promisePool.execute(
      'SELECT * FROM notifications WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (notifications.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    const notification = new Notification(notifications[0]);
    await notification.markAsRead();

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Mark notification as read API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating notification'
    });
  }
});

// Mark all notifications as read
router.put('/notifications/mark-all-read', verifyToken, requireApiVerification, async (req, res) => {
  try {
    const updatedCount = await Notification.markAllAsRead(req.user.id);

    res.json({
      success: true,
      message: `${updatedCount} notifications marked as read`
    });
  } catch (error) {
    console.error('Mark all notifications as read API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating notifications'
    });
  }
});

// Donor specific API routes
router.get('/donor/donation-history', verifyToken, requireApiVerification, requireApiRole('donor'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const donor = await Donor.findByUserId(req.user.id);
    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor profile not found'
      });
    }

    const donationHistory = await donor.getDonationHistory(parseInt(limit), offset);

    res.json({
      success: true,
      data: {
        donor: {
          id: donor.id,
          first_name: donor.first_name,
          last_name: donor.last_name,
          blood_group: donor.blood_group,
          total_donations: donor.total_donations,
          points: donor.points,
          is_available: donor.is_available,
          next_eligible_date: donor.next_eligible_date
        },
        donationHistory,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasNextPage: donationHistory.length === parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Donation history API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching donation history'
    });
  }
});

// Update donor availability
router.put('/donor/availability', verifyToken, requireApiVerification, requireApiRole('donor'), async (req, res) => {
  try {
    const { is_available } = req.body;

    if (typeof is_available !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'is_available must be a boolean value'
      });
    }

    const donor = await Donor.findByUserId(req.user.id);
    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor profile not found'
      });
    }

    await donor.updateAvailability(is_available);

    res.json({
      success: true,
      message: `Availability updated to ${is_available ? 'available' : 'unavailable'}`
    });
  } catch (error) {
    console.error('Update availability API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating availability'
    });
  }
});

// Receiver specific API routes
router.get('/receiver/blood-requests', verifyToken, requireApiVerification, requireApiRole('receiver'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const receiver = await Receiver.findByUserId(req.user.id);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver profile not found'
      });
    }

    const bloodRequests = await receiver.getBloodRequests(parseInt(limit), offset);

    res.json({
      success: true,
      data: {
        receiver: {
          id: receiver.id,
          first_name: receiver.first_name,
          last_name: receiver.last_name,
          blood_group_required: receiver.blood_group_required
        },
        bloodRequests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasNextPage: bloodRequests.length === parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Blood requests API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching blood requests'
    });
  }
});

// Create blood request
router.post('/receiver/blood-requests', verifyToken, requireApiVerification, requireApiRole('receiver'), async (req, res) => {
  try {
    const receiver = await Receiver.findByUserId(req.user.id);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver profile not found'
      });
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

    res.json({
      success: true,
      message: 'Blood request created successfully',
      data: { requestId }
    });
  } catch (error) {
    console.error('Create blood request API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while creating blood request'
    });
  }
});

// Hospital specific API routes
router.get('/hospital/blood-stock', verifyToken, requireApiVerification, requireApiRole('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findByUserId(req.user.id);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital profile not found'
      });
    }

    const bloodStock = await hospital.getBloodStock();

    res.json({
      success: true,
      data: {
        hospital: {
          id: hospital.id,
          hospital_name: hospital.hospital_name,
          city: hospital.city
        },
        bloodStock
      }
    });
  } catch (error) {
    console.error('Blood stock API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching blood stock'
    });
  }
});

// Update blood stock
router.put('/hospital/blood-stock', verifyToken, requireApiVerification, requireApiRole('hospital'), async (req, res) => {
  try {
    const { blood_group, units_available, units_reserved, expiry_date } = req.body;

    if (!blood_group || units_available === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Blood group and units available are required'
      });
    }

    const hospital = await Hospital.findByUserId(req.user.id);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital profile not found'
      });
    }

    await hospital.updateBloodStock(blood_group, units_available, units_reserved || 0, expiry_date);

    res.json({
      success: true,
      message: 'Blood stock updated successfully'
    });
  } catch (error) {
    console.error('Update blood stock API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating blood stock'
    });
  }
});

// Get pending requests for hospital
router.get('/hospital/pending-requests', verifyToken, requireApiVerification, requireApiRole('hospital'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const hospital = await Hospital.findByUserId(req.user.id);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital profile not found'
      });
    }

    const pendingRequests = await hospital.getPendingRequests(parseInt(limit), offset);

    res.json({
      success: true,
      data: {
        hospital: {
          id: hospital.id,
          hospital_name: hospital.hospital_name,
          city: hospital.city
        },
        pendingRequests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasNextPage: pendingRequests.length === parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Pending requests API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching pending requests'
    });
  }
});

// Process blood request
router.put('/hospital/requests/:id/process', verifyToken, requireApiVerification, requireApiRole('hospital'), async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    if (!action || !['approve', 'decline'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Valid action (approve/decline) is required'
      });
    }

    const hospital = await Hospital.findByUserId(req.user.id);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital profile not found'
      });
    }

    const bloodRequest = await BloodRequest.findById(id);
    if (!bloodRequest || bloodRequest.hospital_id !== hospital.id) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    await hospital.processBloodRequest(id, action, req.user.id);

    // Send notification to receiver
    await Notification.sendRequestStatusUpdate(bloodRequest.receiver_id, id, action === 'approve' ? 'approved' : 'declined');

    res.json({
      success: true,
      message: `Blood request ${action}d successfully`
    });
  } catch (error) {
    console.error('Process request API error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing request'
    });
  }
});

module.exports = router;