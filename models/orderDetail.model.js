import pool from '../config/db.js';

export const OrderDetailModel = {
  /**
   * Mengambil semua item rincian pesanan berdasarkan order_id
   * @param {number} orderId 
   */
  async findByOrderId(orderId) {
    const sql = `
      SELECT 
        od.id,
        od.order_id,
        od.product_id,
        od.product_name,
        CAST(od.price AS DOUBLE) AS price,
        od.quantity,
        CAST(od.subtotal AS DOUBLE) AS subtotal,
        p.image_url AS current_image_url
      FROM order_details od
      LEFT JOIN products p ON od.product_id = p.id
      WHERE od.order_id = ?
      ORDER BY od.id ASC
    `;
    const [rows] = await pool.query(sql, [orderId]);
    return rows;
  },
};

export default OrderDetailModel;
