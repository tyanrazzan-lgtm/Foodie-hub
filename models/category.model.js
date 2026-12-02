import pool from '../config/db.js';

export const CategoryModel = {
  /**
   * Ambil semua kategori
   */
  async findAll() {
    const [rows] = await pool.query(
      'SELECT id, name, description, description AS icon, created_at, updated_at FROM categories ORDER BY name ASC'
    );
    return rows;
  },

  /**
   * Ambil detail kategori berdasarkan ID
   * @param {number} id 
   */
  async findById(id) {
    const [rows] = await pool.query(
      'SELECT id, name, description, description AS icon, created_at, updated_at FROM categories WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Cari kategori berdasarkan nama
   * @param {string} name 
   */
  async findByName(name) {
    const [rows] = await pool.query(
      'SELECT id, name, description FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1',
      [name]
    );
    return rows[0] || null;
  },

  /**
   * Tambah kategori baru
   * @param {object} data 
   */
  async create({ name, description }) {
    const [result] = await pool.query(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    return result.insertId;
  },

  /**
   * Perbarui kategori
   * @param {number} id 
   * @param {object} data 
   */
  async update(id, { name, description }) {
    const [result] = await pool.query(
      'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      [name, description || null, id]
    );
    return result.affectedRows > 0;
  },

  /**
   * Hitung berapa produk yang masih menggunakan kategori ini
   * @param {number} categoryId 
   */
  async countProducts(categoryId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
      [categoryId]
    );
    return rows[0]?.count || 0;
  },

  /**
   * Hapus kategori
   * @param {number} id 
   */
  async delete(id) {
    const [result] = await pool.query(
      'DELETE FROM categories WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  },
};

export default CategoryModel;
