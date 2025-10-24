const { promisePool } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class User {
  constructor(data) {
    this.id = data.id;
    this.email = data.email;
    this.password = data.password;
    this.role = data.role;
    this.is_verified = data.is_verified;
    this.is_active = data.is_active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create a new user
  static async create(userData) {
    try {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const [result] = await promisePool.execute(
        'INSERT INTO users (email, password, role, is_verified) VALUES (?, ?, ?, ?)',
        [userData.email, hashedPassword, userData.role, userData.is_verified || false]
      );
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  // Find user by email
  static async findByEmail(email) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by email: ${error.message}`);
    }
  }

  // Find user by ID
  static async findById(id) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by ID: ${error.message}`);
    }
  }

  // Verify password
  async verifyPassword(password) {
    try {
      return await bcrypt.compare(password, this.password);
    } catch (error) {
      throw new Error(`Error verifying password: ${error.message}`);
    }
  }

  // Generate JWT token
  generateToken() {
    return jwt.sign(
      { 
        id: this.id, 
        email: this.email, 
        role: this.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
  }

  // Update user
  async update(updateData) {
    try {
      const fields = [];
      const values = [];

      if (updateData.email) {
        fields.push('email = ?');
        values.push(updateData.email);
      }
      if (updateData.password) {
        const hashedPassword = await bcrypt.hash(updateData.password, 12);
        fields.push('password = ?');
        values.push(hashedPassword);
      }
      if (updateData.is_verified !== undefined) {
        fields.push('is_verified = ?');
        values.push(updateData.is_verified);
      }
      if (updateData.is_active !== undefined) {
        fields.push('is_active = ?');
        values.push(updateData.is_active);
      }

      if (fields.length === 0) {
        throw new Error('No fields to update');
      }

      values.push(this.id);
      await promisePool.execute(
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Update local instance
      Object.assign(this, updateData);
      return true;
    } catch (error) {
      throw new Error(`Error updating user: ${error.message}`);
    }
  }

  // Delete user
  async delete() {
    try {
      await promisePool.execute('DELETE FROM users WHERE id = ?', [this.id]);
      return true;
    } catch (error) {
      throw new Error(`Error deleting user: ${error.message}`);
    }
  }

  // Get user profile based on role
  async getProfile() {
    try {
      let profileQuery = '';
      let profileParams = [this.id];

      switch (this.role) {
        case 'donor':
          profileQuery = 'SELECT * FROM donors WHERE user_id = ?';
          break;
        case 'receiver':
          profileQuery = 'SELECT * FROM receivers WHERE user_id = ?';
          break;
        case 'hospital':
          profileQuery = 'SELECT * FROM hospitals WHERE user_id = ?';
          break;
        default:
          return null;
      }

      const [rows] = await promisePool.execute(profileQuery, profileParams);
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error getting user profile: ${error.message}`);
    }
  }

  // Get all users (admin only)
  static async getAll(limit = 50, offset = 0) {
    try {
      const [rows] = await promisePool.execute(
        'SELECT id, email, role, is_verified, is_active, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      return rows;
    } catch (error) {
      throw new Error(`Error getting all users: ${error.message}`);
    }
  }

  // Get user statistics
  static async getStatistics() {
    try {
      const [rows] = await promisePool.execute(`
        SELECT 
          role,
          COUNT(*) as count,
          SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified_count,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count
        FROM users 
        GROUP BY role
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error getting user statistics: ${error.message}`);
    }
  }
}

module.exports = User;