import { Router } from 'express';
import { body, param } from 'express-validator';
import OrderController from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Validasi ID parameter
const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID pesanan harus berupa angka bulat positif'),
];

// Validasi pembuatan pesanan baru (Mendukung delivery_address & shipping_address)
const createOrderValidations = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Item pesanan harus berupa array dan minimal memiliki 1 produk'),
  body('items.*.product_id')
    .isInt({ min: 1 })
    .withMessage('product_id pada item harus berupa angka bulat positif'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('quantity pada item harus bilangan bulat minimal 1'),
  body('payment_method')
    .notEmpty()
    .withMessage('Metode pembayaran wajib diisi'),
  body()
    .custom((reqBody) => {
      const address = reqBody.shipping_address || reqBody.delivery_address || reqBody.address;
      if (!address || address.trim().length < 5) {
        throw new Error('Alamat pengiriman/pengantaran wajib diisi minimal 5 karakter');
      }
      return true;
    }),
];

// Validasi perubahan status pesanan
const updateStatusValidations = [
  ...idParamValidation,
  body()
    .custom((reqBody) => {
      const status = reqBody.order_status || reqBody.status;
      const paymentStatus = reqBody.payment_status;
      if (!status && !paymentStatus) {
        throw new Error('Harap sertakan status pesanan atau status pembayaran yang ingin diubah');
      }
      return true;
    }),
];

// POST /api/orders - Membuat pesanan (Customer & Admin)
router.post(
  '/',
  authenticate,
  validate(createOrderValidations),
  OrderController.create
);

// GET /api/orders/my - Melihat riwayat pesanan sendiri (Wajib didefinisikan sebelum /:id)
router.get(
  '/my',
  authenticate,
  OrderController.getMyOrders
);

// GET /api/orders - Melihat semua pesanan dari semua pengguna (Khusus Admin)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  OrderController.getAllOrders
);

// GET /api/orders/:id - Melihat detail pesanan (Admin dapat melihat semua, Customer hanya miliknya)
router.get(
  '/:id',
  authenticate,
  validate(idParamValidation),
  OrderController.getById
);

// PATCH /api/orders/:id/status - Mengubah status pesanan (Khusus Admin)
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  validate(updateStatusValidations),
  OrderController.updateStatus
);

export default router;
