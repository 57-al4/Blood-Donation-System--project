const { promisePool } = require('../config/database');

class Hospital {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.hospital_name = data.hospital_name;
    this.license_number = data.license_number;
    this.phone = data.phone;
    this.email = data.email;
    this.address = data.address;
    this.city = data.city;
    this.state = data.state;
    this.zip_code = data.zip_code;
    this.latitude = data.latitude;
    this.longitude = data.longitude;
    this.is_verified = data.is_verified;
    this.is_active = data.is_active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create a new hospital
  static async create(hospitalData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO hospitals (
          user_id, hospital_name, license_number, phone, email, address,
          city, state, zip_code, latitude, longitude
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          hospitalData.user_id,
          hospitalData.hospital_name,
          hospitalData.license_number,
          hospitalData.phone,
          hospitalData.email,
          hospitalData.address,
          hospitalData.city,
          hospitalData.state,
          hospitalData.zip_code,
          hospitalData.latitude,
          hospitalData.longitude
        ]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating hospital: ${error.message}`);
    }
  }

  // Find hospital by user ID
  static async findByUserId(userId) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM hospitals WHERE user_id = ?',
        [userId]
      );
      return rows.length > 0 ? new Hospital(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding hospital by user ID: ${error.message}`);
    }
  }

  // Find hospital by ID
  static async findById(id) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM hospitals WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? new Hospital(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding hospital by ID: ${error.message}`);
    }
  }

  // Get all hospitals
  static async getAll(limit = 50, offset = 0, filters = {}) {
    try {
      let query = `
        SELECT h.*, u.email, u.is_verified as user_verified
        FROM hospitals h
        JOIN users u ON h.user_id = u.id
        WHERE h.is_active = 1
      `;
      const params = [];

      if (filters.city) {
        query += ' AND h.city = ?';
        params.push(filters.city);
      }

      if (filters.state) {
        query += ' AND h.state = ?';
        params.push(filters.state);
      }

      if (filters.verified !== undefined) {
        query += ' AND h.is_verified = ?';
        params.push(filters.verified);
      }

      query += ' ORDER BY h.created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const [rows] = await promisePool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error getting hospitals: ${error.message}`);
    }
  }

  // Search hospitals by location
  static async searchByLocation(city, state = null) {
    try {
      let query = `
        SELECT h.*, u.email, u.is_verified as user_verified
        FROM hospitals h
        JOIN users u ON h.user_id = u.id
        WHERE h.is_active = 1 AND h.is_verified = 1 AND h.city = ?
      `;
      const params = [city];

      if (state) {
        query += ' AND h.state = ?';
        params.push(state);
      }

      query += ' ORDER BY h.hospital_name';

      const [rows] = await promisePool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error searching hospitals by location: ${error.message}`);
    }
  }

  // Update hospital profile
  async update(updateData) {
    try {
      const fields = [];
      const values = [];

      const allowedFields = [
        'hospital_name', 'license_number', 'phone', 'email', 'address',
        'city', 'state', 'zip_code', 'latitude', 'longitude'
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
        `UPDATE hospitals SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Update local instance
      Object.assign(this, updateData);
      return true;
    } catch (error) {
      throw new Error(`Error updating hospital: ${error.message}`);
    }
  }

  // Verify hospital
  async verify(isVerified = true) {
    try {
      await promisePool.execute(
        'UPDATE hospitals SET is_verified = ? WHERE id = ?',
        [isVerified, this.id]
      );
      this.is_verified = isVerified;
      return true;
    } catch (error) {
      throw new Error(`Error verifying hospital: ${error.message}`);
    }
  }

  // Get blood stock
  async getBloodStock() {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM blood_stock WHERE hospital_id = ? ORDER BY blood_group',
        [this.id]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting blood stock: ${error.message}`);
    }
  }

  // Update blood stock
  async updateBloodStock(bloodGroup, unitsAvailable, unitsReserved = 0, expiryDate = null) {
    try {
      await promisePool.execute(
        `INSERT INTO blood_stock (hospital_id, blood_group, units_available, units_reserved, expiry_date)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         units_available = VALUES(units_available),
         units_reserved = VALUES(units_reserved),
         expiry_date = VALUES(expiry_date),
         last_updated = CURRENT_TIMESTAMP`,
        [this.id, bloodGroup, unitsAvailable, unitsReserved, expiryDate]
      );
      return true;
    } catch (error) {
      throw new Error(`Error updating blood stock: ${error.message}`);
    }
  }

  // Get pending requests
  async getPendingRequests(limit = 20, offset = 0) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT br.*, r.first_name, r.last_name, r.phone as receiver_phone,
         r.emergency_contact_name, r.emergency_contact_phone
         FROM blood_requests br
         JOIN receivers r ON br.receiver_id = r.id
         WHERE br.hospital_id = ? AND br.status = 'pending'
         ORDER BY br.urgency DESC, br.request_date ASC
         LIMIT ? OFFSET ?`,
        [this.id, limit, offset]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting pending requests: ${error.message}`);
    }
  }

  // Approve/decline blood request
  async processBloodRequest(requestId, action, approvedBy) {
    try {
      const status = action === 'approve' ? 'approved' : 'declined';
      const approvedAt = action === 'approve' ? new Date() : null;

      await promisePool.execute(
        `UPDATE blood_requests 
         SET status = ?, approved_by = ?, approved_at = ?
         WHERE id = ? AND hospital_id = ?`,
        [status, approvedBy, approvedAt, requestId, this.id]
      );

      return true;
    } catch (error) {
      throw new Error(`Error processing blood request: ${error.message}`);
    }
  }

  // Get donation history
  async getDonationHistory(limit = 20, offset = 0) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT dh.*, d.first_name, d.last_name, d.phone, d.blood_group
         FROM donation_history dh
         JOIN donors d ON dh.donor_id = d.id
         WHERE dh.hospital_id = ?
         ORDER BY dh.donation_date DESC
         LIMIT ? OFFSET ?`,
        [this.id, limit, offset]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting donation history: ${error.message}`);
    }
  }

  // Get statistics
  async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          COUNT(DISTINCT dh.donor_id) as total_donors,
          COUNT(dh.id) as total_donations,
          SUM(dh.units_donated) as total_units_collected,
          AVG(dh.units_donated) as avg_units_per_donation,
          COUNT(DISTINCT br.id) as total_requests,
          SUM(CASE WHEN br.status = 'approved' THEN 1 ELSE 0 END) as approved_requests,
          SUM(CASE WHEN br.status = 'fulfilled' THEN 1 ELSE 0 END) as fulfilled_requests
        FROM hospitals h
        LEFT JOIN donation_history dh ON h.id = dh.hospital_id
        LEFT JOIN blood_requests br ON h.id = br.hospital_id
        WHERE h.id = ?
      `, [this.id]);
      return rows[0];
    } catch (error) {
      throw new Error(`Error getting hospital statistics: ${error.message}`);
    }
  }

  // Get all hospital statistics (admin)
  static async getAllStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          h.city,
          COUNT(DISTINCT h.id) as total_hospitals,
          SUM(CASE WHEN h.is_verified = 1 THEN 1 ELSE 0 END) as verified_hospitals,
          COUNT(DISTINCT dh.donor_id) as total_donors,
          COUNT(dh.id) as total_donations,
          SUM(dh.units_donated) as total_units_collected
        FROM hospitals h
        LEFT JOIN donation_history dh ON h.id = dh.hospital_id
        WHERE h.is_active = 1
        GROUP BY h.city
        ORDER BY total_donations DESC
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting all hospital statistics: ${error.message}`);
    }
  }
}

module.exports = Hospital;