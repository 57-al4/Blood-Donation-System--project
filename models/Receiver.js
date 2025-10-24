const { promisePool } = require('../config/database');

class Receiver {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.first_name = data.first_name;
    this.last_name = data.last_name;
    this.phone = data.phone;
    this.relationship_to_patient = data.relationship_to_patient;
    this.patient_name = data.patient_name;
    this.patient_age = data.patient_age;
    this.patient_gender = data.patient_gender;
    this.blood_group_required = data.blood_group_required;
    this.address = data.address;
    this.city = data.city;
    this.state = data.state;
    this.zip_code = data.zip_code;
    this.emergency_contact_name = data.emergency_contact_name;
    this.emergency_contact_phone = data.emergency_contact_phone;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create a new receiver
  static async create(receiverData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO receivers (
          user_id, first_name, last_name, phone, relationship_to_patient,
          patient_name, patient_age, patient_gender, blood_group_required,
          address, city, state, zip_code, emergency_contact_name, emergency_contact_phone
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          receiverData.user_id,
          receiverData.first_name,
          receiverData.last_name,
          receiverData.phone,
          receiverData.relationship_to_patient,
          receiverData.patient_name,
          receiverData.patient_age,
          receiverData.patient_gender,
          receiverData.blood_group_required,
          receiverData.address,
          receiverData.city,
          receiverData.state,
          receiverData.zip_code,
          receiverData.emergency_contact_name,
          receiverData.emergency_contact_phone
        ]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating receiver: ${error.message}`);
    }
  }

  // Find receiver by user ID
  static async findByUserId(userId) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM receivers WHERE user_id = ?',
        [userId]
      );
      return rows.length > 0 ? new Receiver(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding receiver by user ID: ${error.message}`);
    }
  }

  // Find receiver by ID
  static async findById(id) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM receivers WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? new Receiver(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding receiver by ID: ${error.message}`);
    }
  }

  // Update receiver profile
  async update(updateData) {
    try {
      const fields = [];
      const values = [];

      const allowedFields = [
        'first_name', 'last_name', 'phone', 'relationship_to_patient',
        'patient_name', 'patient_age', 'patient_gender', 'blood_group_required',
        'address', 'city', 'state', 'zip_code', 'emergency_contact_name', 'emergency_contact_phone'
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
        `UPDATE receivers SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Update local instance
      Object.assign(this, updateData);
      return true;
    } catch (error) {
      throw new Error(`Error updating receiver: ${error.message}`);
    }
  }

  // Get blood requests by receiver
  async getBloodRequests(limit = 10, offset = 0) {
    try {
      const [rows] = await promisePool.execute(
        `SELECT br.*, h.hospital_name, h.city as hospital_city,
         u.first_name as approved_by_name, u.last_name as approved_by_last_name
         FROM blood_requests br
         LEFT JOIN hospitals h ON br.hospital_id = h.id
         LEFT JOIN users u ON br.approved_by = u.id
         WHERE br.receiver_id = ?
         ORDER BY br.request_date DESC
         LIMIT ? OFFSET ?`,
        [this.id, limit, offset]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting blood requests: ${error.message}`);
    }
  }

  // Create blood request
  async createBloodRequest(requestData) {
    try {
      const [result] = await promisePool.execute(
        `INSERT INTO blood_requests (
          receiver_id, hospital_id, blood_group_required, units_required,
          urgency, required_date, description, contact_phone, address, city
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          this.id,
          requestData.hospital_id || null,
          requestData.blood_group_required,
          requestData.units_required,
          requestData.urgency,
          requestData.required_date,
          requestData.description,
          requestData.contact_phone || this.phone,
          requestData.address || this.address,
          requestData.city || this.city
        ]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating blood request: ${error.message}`);
    }
  }

  // Get statistics
  static async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          blood_group_required,
          COUNT(*) as total_requests,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_requests,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_requests,
          SUM(CASE WHEN status = 'fulfilled' THEN 1 ELSE 0 END) as fulfilled_requests
        FROM blood_requests 
        GROUP BY blood_group_required
        ORDER BY blood_group_required
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting receiver statistics: ${error.message}`);
    }
  }
}

module.exports = Receiver;