const { promisePool } = require('../config/database');

class BloodRequest {
  constructor(data) {
    this.id = data.id;
    this.receiver_id = data.receiver_id;
    this.hospital_id = data.hospital_id;
    this.blood_group_required = data.blood_group_required;
    this.units_required = data.units_required;
    this.urgency = data.urgency;
    this.status = data.status;
    this.request_date = data.request_date;
    this.required_date = data.required_date;
    this.description = data.description;
    this.contact_phone = data.contact_phone;
    this.address = data.address;
    this.city = data.city;
    this.approved_by = data.approved_by;
    this.approved_at = data.approved_at;
    this.fulfilled_at = data.fulfilled_at;
  }

  // Create a new blood request
  static async create(requestData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO blood_requests (
          receiver_id, hospital_id, blood_group_required, units_required,
          urgency, required_date, description, contact_phone, address, city
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          requestData.receiver_id,
          requestData.hospital_id || null,
          requestData.blood_group_required,
          requestData.units_required,
          requestData.urgency,
          requestData.required_date,
          requestData.description,
          requestData.contact_phone,
          requestData.address,
          requestData.city
        ]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating blood request: ${error.message}`);
    }
  }

  // Find blood request by ID
  static async findById(id) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT br.*, r.first_name, r.last_name, r.phone as receiver_phone,
         h.hospital_name, h.city as hospital_city,
         u.first_name as approved_by_name, u.last_name as approved_by_last_name
         FROM blood_requests br
         LEFT JOIN receivers r ON br.receiver_id = r.id
         LEFT JOIN hospitals h ON br.hospital_id = h.id
         LEFT JOIN users u ON br.approved_by = u.id
         WHERE br.id = ?`,
        [id]
      );
      return rows.length > 0 ? new BloodRequest(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding blood request by ID: ${error.message}`);
    }
  }

  // Get all blood requests with filters
  static async getAll(filters = {}, limit = 20, offset = 0) {
    try {
      let query = `
        SELECT br.*, r.first_name, r.last_name, r.phone as receiver_phone,
         h.hospital_name, h.city as hospital_city,
         u.first_name as approved_by_name, u.last_name as approved_by_last_name
        FROM blood_requests br
        LEFT JOIN receivers r ON br.receiver_id = r.id
        LEFT JOIN hospitals h ON br.hospital_id = h.id
        LEFT JOIN users u ON br.approved_by = u.id
        WHERE 1=1
      `;
      const params = [];

      if (filters.status) {
        query += ' AND br.status = ?';
        params.push(filters.status);
      }

      if (filters.urgency) {
        query += ' AND br.urgency = ?';
        params.push(filters.urgency);
      }

      if (filters.blood_group) {
        query += ' AND br.blood_group_required = ?';
        params.push(filters.blood_group);
      }

      if (filters.city) {
        query += ' AND br.city = ?';
        params.push(filters.city);
      }

      if (filters.hospital_id) {
        query += ' AND br.hospital_id = ?';
        params.push(filters.hospital_id);
      }

      if (filters.receiver_id) {
        query += ' AND br.receiver_id = ?';
        params.push(filters.receiver_id);
      }

      query += ' ORDER BY br.urgency DESC, br.request_date DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const [rows] = await promisePool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error getting blood requests: ${error.message}`);
    }
  }

  // Update blood request status
  async updateStatus(status, approvedBy = null) {
    try {
      const updateData = { status };
      
      if (status === 'approved' && approvedBy) {
        updateData.approved_by = approvedBy;
        updateData.approved_at = new Date();
      } else if (status === 'fulfilled') {
        updateData.fulfilled_at = new Date();
      }

      const fields = [];
      const values = [];

      for (const [key, value] of Object.entries(updateData)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }

      values.push(this.id);

      await promisePool.execute(
        `UPDATE blood_requests SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Update local instance
      Object.assign(this, updateData);
      return true;
    } catch (error) {
      throw new Error(`Error updating blood request status: ${error.message}`);
    }
  }

  // Get emergency requests
  static async getEmergencyRequests(city = null, bloodGroup = null, limit = 10) {
    try {
      let query = `
        SELECT br.*, r.first_name, r.last_name, r.phone as receiver_phone,
         h.hospital_name, h.city as hospital_city
        FROM blood_requests br
        LEFT JOIN receivers r ON br.receiver_id = r.id
        LEFT JOIN hospitals h ON br.hospital_id = h.id
        WHERE br.status = 'pending' AND br.urgency IN ('high', 'critical')
      `;
      const params = [];

      if (city) {
        query += ' AND br.city = ?';
        params.push(city);
      }

      if (bloodGroup) {
        query += ' AND br.blood_group_required = ?';
        params.push(bloodGroup);
      }

      query += ' ORDER BY br.urgency DESC, br.request_date ASC LIMIT ?';
      params.push(limit);

      const [rows] = await promisePool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error getting emergency requests: ${error.message}`);
    }
  }

  // Get statistics
  static async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          status,
          urgency,
          blood_group_required,
          COUNT(*) as count,
          SUM(units_required) as total_units
        FROM blood_requests 
        GROUP BY status, urgency, blood_group_required
        ORDER BY status, urgency DESC
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting blood request statistics: ${error.message}`);
    }
  }

  // Get city-wise statistics
  static async getCityStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          city,
          COUNT(*) as total_requests,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_requests,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_requests,
          SUM(CASE WHEN status = 'fulfilled' THEN 1 ELSE 0 END) as fulfilled_requests,
          SUM(CASE WHEN urgency = 'critical' THEN 1 ELSE 0 END) as critical_requests
        FROM blood_requests 
        GROUP BY city
        ORDER BY total_requests DESC
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting city statistics: ${error.message}`);
    }
  }

  // Get blood group demand statistics
  static async getBloodGroupDemand() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          blood_group_required,
          COUNT(*) as total_requests,
          SUM(units_required) as total_units_demanded,
          AVG(units_required) as avg_units_per_request,
          SUM(CASE WHEN status = 'fulfilled' THEN units_required ELSE 0 END) as fulfilled_units
        FROM blood_requests 
        GROUP BY blood_group_required
        ORDER BY total_requests DESC
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting blood group demand statistics: ${error.message}`);
    }
  }
}

module.exports = BloodRequest;