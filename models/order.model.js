import pool from '../config/db.js';

export const OrderModel = {
  /**
   * Membuat pesanan beserta detail item dengan transaksi database (ACID)
   * @param {object} param0
   */
  async createWithDetails({ userId, orderNumber, totalPrice, paymentMethod, shippingAddress, items }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Simpan Header Pesanan
      const [orderResult] = await connection.query(
        `INSERT INTO orders 
          (user_id, order_number, total_price, payment_method, payment_status, order_status, shipping_address)
         VALUES (?, ?, ?, ?, 'unpaid', 'pending', ?)`,
        [userId, orderNumber, totalPrice, paymentMethod, shippingAddress]
      );
      const orderId = orderResult.insertId;

      // 2. Simpan Detail Pesanan (Snapshotting)
      const detailValues = items.map((item) => [
        orderId,
        item.product_id,
        item.product_name,
        item.price,
        item.quantity,
        item.subtotal,
      ]);

      await connection.query(
        `INSERT INTO order_details 
          (order_id, product_id, product_name, price, quantity, subtotal)
         VALUES ?`,
        [detailValues]
      );

      await connection.commit();
      return orderId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  /**
   * Mengambil semua pesanan (khusus Admin) beserta info pelanggan
   */
  async findAll() {
    const sql = `
      SELECT 
        o.id,
        o.user_id,
        u.name AS customer_name,
        u.email AS customer_email,
        o.order_number,
        CAST(o.total_price AS DOUBLE) AS total_price,
        o.payment_method,
        o.payment_status,
        o.order_status,
        o.shipping_address,
        o.created_at,
        o.updated_at
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `;
    const [rows] = await pool.query(sql);
    return rows;
  },

  /**
   * Mengambil riwayat pesanan milik pelanggan tertentu
   * @param {number} userId 
   */
  async findByUserId(userId) {
    const sql = `
      SELECT 
        o.id,
        o.user_id,
        o.order_number,
        CAST(o.total_price AS DOUBLE) AS total_price,
        o.payment_method,
        o.payment_status,
        o.order_status,
        o.shipping_address,
        o.created_at,
        o.updated_at
      FROM orders o
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `;
    const [rows] = await pool.query(sql, [userId]);
    return rows;
  },

  /**
   * Mengambil satu pesanan berdasarkan ID
   * @param {number} id 
   */
  async findById(id) {
    const sql = `
      SELECT 
        o.id,
        o.user_id,
        u.name AS customer_name,
        u.email AS customer_email,
        o.order_number,
        CAST(o.total_price AS DOUBLE) AS total_price,
        o.payment_method,
        o.payment_status,
        o.order_status,
        o.shipping_address,
        o.created_at,
        o.updated_at
      FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE o.id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(sql, [id]);
    return rows[0] || null;
  },

  /**
   * Memperbarui status pesanan dan/atau status pembayaran
   * @param {number} id 
   * @param {object} param1 
   */
  async updateStatus(id, { order_status, payment_status }) {
    const fields = [];
    const params = [];

    if (order_status) {
      fields.push('order_status = ?');
      params.push(order_status);
    }

    if (payment_status) {
      fields.push('payment_status = ?');
      params.push(payment_status);
    }

    if (fields.length === 0) return false;

    params.push(id);
    const sql = `UPDATE orders SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, params);
    return result.affectedRows > 0;
  },
};

export default OrderModel;
