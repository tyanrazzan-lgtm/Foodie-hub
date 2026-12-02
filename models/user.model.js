import pool from '../config/db.js';

export const UserModel = {
  /**
   * Cari pengguna berdasarkan email
   * @param {string} email 
   */
  async findByEmail(email) {
    const [rows] = await pool.query(
      'SELECT id, name, email, password, role, photo_url, photo_public_id, created_at, updated_at FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Cari pengguna berdasarkan ID (tanpa mengembalikan password secara default)
   * @param {number} id 
   * @param {boolean} includePassword 
   */
  async findById(id, includePassword = false) {
    const fields = includePassword
      ? 'id, name, email, password, role, photo_url, photo_url AS photo, photo_public_id, created_at, updated_at'
      : 'id, name, email, role, photo_url, photo_url AS photo, photo_public_id, created_at, updated_at';

    const [rows] = await pool.query(
      `SELECT ${fields} FROM users WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Buat pengguna baru (register)
   * @param {object} userData 
   */
  async create({ name, email, password, role = 'customer', photo_url = null, photo_public_id = null }) {
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role, photo_url, photo_public_id) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, password, role, photo_url, photo_public_id]
    );
    return result.insertId;
  },

  /**
   * Ambil semua pengguna untuk Admin (tanpa password)
   */
  async findAll() {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, photo_url, photo_url AS photo, photo_public_id, created_at, updated_at FROM users ORDER BY created_at DESC'
    );
    return rows;
  },

  /**
   * Perbarui informasi profil (nama & opsional password)
   * @param {number} id 
   * @param {object} updateData 
   */
  async update(id, { name, password = null }) {
    if (password) {
      const [result] = await pool.query(
        'UPDATE users SET name = ?, password = ? WHERE id = ?',
        [name, password, id]
      );
      return result.affectedRows > 0;
    } else {
      const [result] = await pool.query(
        'UPDATE users SET name = ? WHERE id = ?',
        [name, id]
      );
      return result.affectedRows > 0;
    }
  },

  /**
   * Perbarui foto profil pengguna
   * @param {number} id 
   * @param {string} photoUrl 
   * @param {string} photoPublicId 
   */
  async updatePhoto(id, photoUrl, photoPublicId) {
    const [result] = await pool.query(
      'UPDATE users SET photo_url = ?, photo_public_id = ? WHERE id = ?',
      [photoUrl, photoPublicId, id]
    );
    return result.affectedRows > 0;
  },
};

export default UserModel;
