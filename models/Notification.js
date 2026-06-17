const { promisePool } = require('../config/database');

class Notification {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.title = data.title;
    this.message = data.message;
    this.type = data.type;
    this.is_read = data.is_read;
    this.created_at = data.created_at;
  }

  // Create a new notification
  static async create(notificationData) {
    try {
      const [result] = await promisePool.execute(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [notificationData.user_id, notificationData.title, notificationData.message, notificationData.type]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating notification: ${error.message}`);
    }
  }

  // Create multiple notifications
  static async createMultiple(notifications) {
    try {
      const values = notifications.map(n => [n.user_id, n.title, n.message, n.type]);
      const [result] = await promisePool.execute(
        'INSERT INTO notifications (user_id, title, message, type) VALUES ?',
        [values]
      );
      return result.affectedRows;
    } catch (error) {
      throw new Error(`Error creating multiple notifications: ${error.message}`);
    }
  }

  // Get notifications for a user
  static async getByUserId(userId, limit = 20, offset = 0, unreadOnly = false) {
    try {
      let query = 'SELECT * FROM notifications WHERE user_id = ?';
      const params = [userId];

      if (unreadOnly) {
        query += ' AND is_read = 0';
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const [rows] = await promisePool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error getting notifications: ${error.message}`);
    }
  }

  // Mark notification as read
  async markAsRead() {
    try {
      await promisePool.execute(
        'UPDATE notifications SET is_read = 1 WHERE id = ?',
        [this.id]
      );
      this.is_read = 1;
      return true;
    } catch (error) {
      throw new Error(`Error marking notification as read: ${error.message}`);
    }
  }

  // Mark all notifications as read for a user
  static async markAllAsRead(userId) {
    try {
      const [result] = await promisePool.execute(
        'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
        [userId]
      );
      return result.affectedRows;
    } catch (error) {
      throw new Error(`Error marking all notifications as read: ${error.message}`);
    }
  }

  // Get unread count for a user
  static async getUnreadCount(userId) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
        [userId]
      );
      return rows[0].count;
    } catch (error) {
      throw new Error(`Error getting unread count: ${error.message}`);
    }
  }

  // Delete notification
  async delete() {
    try {
      await promisePool.execute('DELETE FROM notifications WHERE id = ?', [this.id]);
      return true;
    } catch (error) {
      throw new Error(`Error deleting notification: ${error.message}`);
    }
  }

  // Delete old notifications
  static async deleteOld(daysOld = 30) {
    try {
      const [result] = await promisePool.execute(
        'DELETE FROM notifications WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)',
        [daysOld]
      );
      return result.affectedRows;
    } catch (error) {
      throw new Error(`Error deleting old notifications: ${error.message}`);
    }
  }

  // Send emergency notification to donors
  static async sendEmergencyNotification(bloodGroup, city, message) {
    try {
      const [donors] = await promisePool.execute(
        `SELECT d.user_id FROM donors d
         JOIN users u ON d.user_id = u.id
         WHERE d.blood_group = ? AND d.city = ? AND d.is_available = 1 
         AND u.is_active = 1 AND u.is_verified = 1`,
        [bloodGroup, city]
      );

      if (donors.length === 0) {
        return 0;
      }

      const notifications = donors.map(donor => ({
        user_id: donor.user_id,
        title: '🚨 Emergency Blood Request',
        message: message,
        type: 'emergency'
      }));

      return await Notification.createMultiple(notifications);
    } catch (error) {
      throw new Error(`Error sending emergency notification: ${error.message}`);
    }
  }

  // Send donation reminder
  static async sendDonationReminder(donorId) {
    try {
      const [donors] = await promisePool.execute(
        `SELECT d.*, u.email FROM donors d
         JOIN users u ON d.user_id = u.id
         WHERE d.id = ? AND d.next_eligible_date <= CURDATE() AND d.is_available = 1`,
        [donorId]
      );

      if (donors.length === 0) {
        return 0;
      }

      const donor = donors[0];
      const notifications = [{
        user_id: donor.user_id,
        title: '💉 Donation Reminder',
        message: `Hello ${donor.first_name}, you are now eligible to donate blood again. Your next donation date is ${donor.next_eligible_date}.`,
        type: 'info'
      }];

      return await Notification.createMultiple(notifications);
    } catch (error) {
      throw new Error(`Error sending donation reminder: ${error.message}`);
    }
  }

  // Send request status update
  static async sendRequestStatusUpdate(receiverId, requestId, status) {
    try {
      const statusMessages = {
        'approved': 'Your blood request has been approved by the hospital.',
        'declined': 'Your blood request has been declined by the hospital.',
        'fulfilled': 'Your blood request has been fulfilled successfully.'
      };

      const notifications = [{
        user_id: receiverId,
        title: '📋 Blood Request Update',
        message: statusMessages[status] || `Your blood request status has been updated to ${status}.`,
        type: status === 'approved' ? 'success' : status === 'declined' ? 'error' : 'info'
      }];

      return await Notification.createMultiple(notifications);
    } catch (error) {
      throw new Error(`Error sending request status update: ${error.message}`);
    }
  }

  // Get notification statistics
  static async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          type,
          COUNT(*) as total_notifications,
          SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as read_notifications,
          SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread_notifications
        FROM notifications 
        GROUP BY type
        ORDER BY total_notifications DESC
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting notification statistics: ${error.message}`);
    }
  }
}

module.exports = Notification;