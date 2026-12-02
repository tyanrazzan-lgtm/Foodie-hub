import OrderModel from '../models/order.model.js';
import OrderDetailModel from '../models/orderDetail.model.js';
import ProductModel from '../models/product.model.js';
import { successResponse, errorResponse } from '../utils/response.js';

/**
 * Format objek pesanan agar kompatibel ganda (Backend Spec & Flutter OrderModel)
 */
const formatOrder = (order, items = []) => {
  if (!order) return null;
  const totalPrice = Number(order.total_price) || 0;
  const shippingFee = 5000;
  const subtotal = Math.max(0, totalPrice - shippingFee);

  return {
    ...order,
    invoice_number: order.order_number,
    status: order.order_status,
    total_amount: totalPrice,
    total: totalPrice,
    subtotal,
    shipping_fee: shippingFee,
    delivery_address: order.shipping_address,
    items: items.map((item) => ({
      ...item,
      product_image: item.current_image_url || null,
      total_price: Number(item.subtotal) || Number(item.price) * (item.quantity || 1),
    })),
  };
};

export const OrderController = {
  /**
   * Membuat pesanan baru (Customer)
   * POST /api/orders
   */
  async create(req, res, next) {
    try {
      const { items, payment_method } = req.body;
      const shippingAddress = req.body.shipping_address || req.body.delivery_address || req.body.address;
      const userId = req.user.id;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return errorResponse(res, 400, 'Daftar item pesanan wajib disertakan dan tidak boleh kosong.');
      }

      // Normalisasi metode pembayaran agar ramah Flutter (cth: 'QRIS' -> 'qris')
      let normalizedPayment = (payment_method || '').toLowerCase().replace(/[\s-]/g, '_');
      if (normalizedPayment.includes('qris')) {
        normalizedPayment = 'qris';
      } else if (normalizedPayment.includes('transfer') || normalizedPayment.includes('bank')) {
        normalizedPayment = 'bank_transfer';
      } else if (normalizedPayment.includes('wallet') || normalizedPayment.includes('gopay') || normalizedPayment.includes('ovo')) {
        normalizedPayment = 'e_wallet';
      } else {
        normalizedPayment = 'qris';
      }

      // Validasi dan hitung total harga secara aman di backend dari data produk di DB
      let totalPrice = 0;
      const verifiedItems = [];

      for (const item of items) {
        const productId = Number(item.product_id);
        const quantity = Number(item.quantity);

        if (!productId || isNaN(productId)) {
          return errorResponse(res, 400, 'ID produk tidak valid.');
        }

        if (!quantity || isNaN(quantity) || quantity <= 0) {
          return errorResponse(res, 400, 'Jumlah kuantitas produk harus bilangan bulat positif.');
        }

        const product = await ProductModel.findById(productId);
        if (!product) {
          return errorResponse(res, 404, `Produk dengan ID ${productId} tidak ditemukan.`);
        }

        const price = Number(product.price);
        const subtotal = price * quantity;
        totalPrice += subtotal;

        // Simpan snapshot nama dan harga produk saat pesanan dilakukan
        verifiedItems.push({
          product_id: product.id,
          product_name: product.name,
          price,
          quantity,
          subtotal,
        });
      }

      // Format nomor pesanan unik: ORD-YYYYMMDD-XXXXX
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(10000 + Math.random() * 90000);
      const orderNumber = `ORD-${dateStr}-${randomSuffix}`;

      // Eksekusi transaksi database
      const orderId = await OrderModel.createWithDetails({
        userId,
        orderNumber,
        totalPrice,
        paymentMethod: normalizedPayment,
        shippingAddress: shippingAddress,
        items: verifiedItems,
      });

      // Ambil kembali data lengkap pesanan yang berhasil dibuat
      const createdOrder = await OrderModel.findById(orderId);
      const orderDetails = await OrderDetailModel.findByOrderId(orderId);

      return successResponse(res, 201, 'Pesanan berhasil dibuat', formatOrder(createdOrder, orderDetails));
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menampilkan riwayat pesanan milik pengguna yang sedang login
   * GET /api/orders/my
   */
  async getMyOrders(req, res, next) {
    try {
      const orders = await OrderModel.findByUserId(req.user.id);

      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          const items = await OrderDetailModel.findByOrderId(order.id);
          return formatOrder(order, items);
        })
      );

      return successResponse(res, 200, 'Riwayat pesanan berhasil diambil', ordersWithDetails);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menampilkan semua pesanan dari seluruh pengguna (Khusus Admin)
   * GET /api/orders
   */
  async getAllOrders(req, res, next) {
    try {
      const orders = await OrderModel.findAll();

      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          const items = await OrderDetailModel.findByOrderId(order.id);
          return formatOrder(order, items);
        })
      );

      return successResponse(res, 200, 'Seluruh data pesanan berhasil diambil', ordersWithDetails);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menampilkan detail satu pesanan
   * GET /api/orders/:id
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const order = await OrderModel.findById(id);

      if (!order) {
        return errorResponse(res, 404, 'Pesanan tidak ditemukan');
      }

      // Pembatasan Otorisasi: Customer HANYA boleh melihat pesanannya sendiri
      if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
        return errorResponse(
          res,
          403,
          'Akses terlarang. Anda tidak memiliki izin untuk melihat pesanan milik pelanggan lain.'
        );
      }

      const items = await OrderDetailModel.findByOrderId(id);

      return successResponse(res, 200, 'Detail pesanan berhasil diambil', formatOrder(order, items));
    } catch (error) {
      next(error);
    }
  },

  /**
   * Memperbarui status pesanan dan status pembayaran (Khusus Admin)
   * PATCH /api/orders/:id/status
   */
  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      let statusInput = req.body.order_status || req.body.status;
      const paymentStatus = req.body.payment_status;

      const order = await OrderModel.findById(id);
      if (!order) {
        return errorResponse(res, 404, 'Pesanan tidak ditemukan');
      }

      // Normalisasi status dari bahasa Indonesia atau Inggris
      if (statusInput) {
        const s = statusInput.toLowerCase();
        if (s === 'diproses' || s === 'processing') statusInput = 'processing';
        else if (s === 'dikirim' || s === 'ready') statusInput = 'ready';
        else if (s === 'selesai' || s === 'completed') statusInput = 'completed';
        else if (s === 'dibatalkan' || s === 'cancelled') statusInput = 'cancelled';
        else statusInput = 'pending';
      }

      await OrderModel.updateStatus(id, { order_status: statusInput, payment_status: paymentStatus });
      const updatedOrder = await OrderModel.findById(id);
      const items = await OrderDetailModel.findByOrderId(id);

      return successResponse(res, 200, 'Status pesanan berhasil diperbarui', formatOrder(updatedOrder, items));
    } catch (error) {
      next(error);
    }
  },
};

export default OrderController;
