const { promisePool } = require('../config/database');
const moment = require('moment');

class Donor {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.first_name = data.first_name;
    this.last_name = data.last_name;
    this.phone = data.phone;
    this.date_of_birth = data.date_of_birth;
    this.gender = data.gender;
    this.blood_group = data.blood_group;
    this.address = data.address;
    this.city = data.city;
    this.state = data.state;
    this.zip_code = data.zip_code;
    this.emergency_contact_name = data.emergency_contact_name;
    this.emergency_contact_phone = data.emergency_contact_phone;
    this.medical_history = data.medical_history;
    this.last_donation_date = data.last_donation_date;
    this.next_eligible_date = data.next_eligible_date;
    this.is_available = data.is_available;
    this.total_donations = data.total_donations;
    this.points = data.points;
    this.profile_image = data.profile_image;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create a new donor
  static async create(donorData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO donors (
          user_id, first_name, last_name, phone, date_of_birth, gender, 
          blood_group, address, city, state, zip_code, emergency_contact_name, 
          emergency_contact_phone, medical_history, next_eligible_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          donorData.user_id,
          donorData.first_name,
          donorData.last_name,
          donorData.phone,
          donorData.date_of_birth,
          donorData.gender,
          donorData.blood_group,
          donorData.address,
          donorData.city,
          donorData.state,
          donorData.zip_code,
          donorData.emergency_contact_name,
          donorData.emergency_contact_phone,
          donorData.medical_history,
          donorData.next_eligible_date
        ]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating donor: ${error.message}`);
    }
  }

  // Find donor by user ID
  static async findByUserId(userId) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM donors WHERE user_id = ?',
        [userId]
      );
      return rows.length > 0 ? new Donor(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding donor by user ID: ${error.message}`);
    }
  }

  // Find donor by ID
  static async findById(id) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM donors WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? new Donor(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding donor by ID: ${error.message}`);
    }
  }

  // Search donors by blood group and city
  static async searchByBloodGroupAndCity(bloodGroup, city, limit = 20) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT d.*, u.email, u.is_verified 
         FROM donors d 
         JOIN users u ON d.user_id = u.id 
         WHERE d.blood_group = ? AND d.city = ? AND d.is_available = 1 AND u.is_active = 1
         ORDER BY d.last_donation_date ASC, d.total_donations DESC
         LIMIT ?`,
        [bloodGroup, city, limit]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error searching donors: ${error.message}`);
    }
  }

  // Get available donors for emergency
  static async getAvailableForEmergency(bloodGroup, city) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT d.*, u.email, u.is_verified,
         (SELECT COUNT(*) FROM donation_history dh WHERE dh.donor_id = d.id) as donation_count
         FROM donors d 
         JOIN users u ON d.user_id = u.id 
         WHERE d.blood_group = ? AND d.city = ? AND d.is_available = 1 
         AND u.is_active = 1 AND u.is_verified = 1
         AND (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURDATE())
         ORDER BY d.last_donation_date ASC, donation_count DESC
         LIMIT 10`,
        [bloodGroup, city]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting available donors for emergency: ${error.message}`);
    }
  }

  // Update donor profile
  async update(updateData) {
    try {
      const fields = [];
      const values = [];

      const allowedFields = [
        'first_name', 'last_name', 'phone', 'date_of_birth', 'gender',
        'blood_group', 'address', 'city', 'state', 'zip_code',
        'emergency_contact_name', 'emergency_contact_phone', 'medical_history',
        'is_available', 'profile_image'
      ];

      for (const field of allowedFields) {
        if (updateData[field] !== undefined) {
          fields.push(`${field} = ?`);
          values.push(updateData[field]);
        }
      }

      if (fields.length === 0) {
        throw new Error('No valid fields to update');
      }

      values.push(this.id);
      await promisePool.execute(
        `UPDATE donors SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Update local instance
      Object.assign(this, updateData);
      return true;
    } catch (error) {
      throw new Error(`Error updating donor: ${error.message}`);
    }
  }

  // Update availability status
  async updateAvailability(isAvailable) {
    try {
      await promisePool.execute(
        'UPDATE donors SET is_available = ? WHERE id = ?',
        [isAvailable, this.id]
      );
      this.is_available = isAvailable;
      return true;
    } catch (error) {
      throw new Error(`Error updating donor availability: ${error.message}`);
    }
  }

  // Get donation history
  async getDonationHistory(limit = 10, offset = 0) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT dh.*, h.hospital_name, h.city as hospital_city
         FROM donation_history dh
         JOIN hospitals h ON dh.hospital_id = h.id
         WHERE dh.donor_id = ?
         ORDER BY dh.donation_date DESC
         LIMIT ? OFFSET ?`,
        [this.id, limit, offset]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting donation history: ${error.message}`);
    }
  }

  // Add donation record
  async addDonation(donationData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO donation_history (
          donor_id, hospital_id, blood_group, units_donated, 
          hemoglobin_level, blood_pressure, weight, temperature, notes, points_earned
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          this.id,
          donationData.hospital_id,
          this.blood_group,
          donationData.units_donated || 1.0,
          donationData.hemoglobin_level,
          donationData.blood_pressure,
          donationData.weight,
          donationData.temperature,
          donationData.notes,
          donationData.points_earned || 10
        ]
      );

      // Update donor statistics
      const nextEligibleDate = moment().add(56, 'days').format('YYYY-MM-DD');
      await promisePool.execute(
        `UPDATE donors SET 
          total_donations = total_donations + 1,
          points = points + ?,
          last_donation_date = CURDATE(),
          next_eligible_date = ?
         WHERE id = ?`,
        [donationData.points_earned || 10, nextEligibleDate, this.id]
      );

      // Update local instance
      this.total_donations += 1;
      this.points += (donationData.points_earned || 10);
      this.last_donation_date = new Date();
      this.next_eligible_date = nextEligibleDate;

      return result.insertId;
    } catch (error) {
      throw new Error(`Error adding donation: ${error.message}`);
    }
  }

  // Get badges
  async getBadges() {
    try {
      const [rows] = await promisePool.execute(
        `SELECT b.*, ub.earned_at
         FROM user_badges ub
         JOIN badges b ON ub.badge_id = b.id
         WHERE ub.user_id = ?
         ORDER BY ub.earned_at DESC`,
        [this.user_id]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting badges: ${error.message}`);
    }
  }

  // Check and award badges
  async checkAndAwardBadges() {
    try {
      const badges = await this.getBadges();
      const earnedBadgeIds = badges.map(b => b.id);

      // Get all available badges
      const [allBadges] = await promisePool.execute('SELECT * FROM badges ORDER BY points_required ASC');
      
      for (const badge of allBadges) {
        if (earnedBadgeIds.includes(badge.id)) continue;

        let shouldAward = false;

        switch (badge.name) {
          case 'First Donation':
            shouldAward = this.total_donations >= 1;
            break;
          case 'Regular Donor':
            shouldAward = this.total_donations >= 5;
            break;
          case 'Life Saver':
            shouldAward = this.total_donations >= 10;
            break;
          case 'Hero':
            shouldAward = this.total_donations >= 25;
            break;
          case 'Legend':
            shouldAward = this.total_donations >= 50;
            break;
          default:
            shouldAward = this.points >= badge.points_required;
        }

        if (shouldAward) {
          await promisePool.execute(
            'INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)',
            [this.user_id, badge.id]
          );
        }
      }

      return true;
    } catch (error) {
      throw new Error(`Error checking and awarding badges: ${error.message}`);
    }
  }

  // Get donor statistics
  static async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          blood_group,
          COUNT(*) as total_donors,
          SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END) as available_donors,
          AVG(total_donations) as avg_donations,
          SUM(total_donations) as total_donations_count
        FROM donors 
        GROUP BY blood_group
        ORDER BY blood_group
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting donor statistics: ${error.message}`);
    }
  }

  // Get leaderboard
  static async getLeaderboard(limit = 10) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT d.*, u.email, u.is_verified
         FROM donors d
         JOIN users u ON d.user_id = u.id
         WHERE u.is_active = 1
         ORDER BY d.points DESC, d.total_donations DESC
         LIMIT ?`,
        [limit]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting leaderboard: ${error.message}`);
    }
  }
}

module.exports = Donor;