import pool from '../config/db.js';

export const ProductModel = {
  /**
   * Ambil semua produk dengan opsi pencarian dan filter kategori
   * @param {object} filter 
   */
  async findAll({ search = '', category_id = null } = {}) {
    let sql = `
      SELECT 
        p.id, 
        p.category_id, 
        c.name AS category_name, 
        p.name, 
        p.description, 
        CAST(p.price AS DOUBLE) AS price, 
        p.image_url, 
        p.image_url AS image, 
        p.image_public_id, 
        4.8 AS rating,
        '1.2k' AS review_count,
        TRUE AS is_available,
        FALSE AS is_best_seller,
        0 AS sales_count,
        p.created_at, 
        p.updated_at
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(category_id);
    }

    sql += ' ORDER BY p.id DESC';

    const [rows] = await pool.query(sql, params);
    return rows;
  },

  /**
   * Ambil detail produk berdasarkan ID
   * @param {number} id 
   */
  async findById(id) {
    const sql = `
      SELECT 
        p.id, 
        p.category_id, 
        c.name AS category_name, 
        p.name, 
        p.description, 
        CAST(p.price AS DOUBLE) AS price, 
        p.image_url, 
        p.image_url AS image, 
        p.image_public_id, 
        4.8 AS rating,
        '1.2k' AS review_count,
        TRUE AS is_available,
        FALSE AS is_best_seller,
        0 AS sales_count,
        p.created_at, 
        p.updated_at
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(sql, [id]);
    return rows[0] || null;
  },

  /**
   * Tambah produk baru
   * @param {object} data 
   */
  async create({ category_id, name, description, price, image_url = null, image_public_id = null }) {
    const [result] = await pool.query(
      'INSERT INTO products (category_id, name, description, price, image_url, image_public_id) VALUES (?, ?, ?, ?, ?, ?)',
      [category_id, name, description || null, price, image_url, image_public_id]
    );
    return result.insertId;
  },

  /**
   * Perbarui produk
   * @param {number} id 
   * @param {object} data 
   */
  async update(id, { category_id, name, description, price, image_url, image_public_id }) {
    // Bangun dynamic query untuk mendukung pembaruan parsial jika foto tidak diubah
    const fields = [];
    const params = [];

    if (category_id !== undefined) {
      fields.push('category_id = ?');
      params.push(category_id);
    }
    if (name !== undefined) {
      fields.push('name = ?');
      params.push(name);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      params.push(description);
    }
    if (price !== undefined) {
      fields.push('price = ?');
      params.push(price);
    }
    if (image_url !== undefined) {
      fields.push('image_url = ?');
      params.push(image_url);
    }
    if (image_public_id !== undefined) {
      fields.push('image_public_id = ?');
      params.push(image_public_id);
    }

    if (fields.length === 0) return false;

    params.push(id);
    const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, params);
    return result.affectedRows > 0;
  },

  /**
   * Cek apakah produk pernah digunakan dalam transaksi pesanan
   * @param {number} productId 
   */
  async countOrderDetails(productId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) as count FROM order_details WHERE product_id = ?',
      [productId]
    );
    return rows[0]?.count || 0;
  },

  /**
   * Hapus produk dari database
   * @param {number} id 
   */
  async delete(id) {
    const [result] = await pool.query(
      'DELETE FROM products WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  },
};

export default ProductModel;
