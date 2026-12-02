import { Router } from 'express';
import { body, param, query } from 'express-validator';
import ProductController from '../controllers/product.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { uploadSingle } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Validasi ID parameter
const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID produk harus berupa angka positif'),
];

// Validasi tambah produk
const createProductValidations = [
  body('category_id')
    .notEmpty()
    .withMessage('Kategori produk (category_id) wajib dipilih')
    .isInt({ min: 1 })
    .withMessage('category_id harus berupa angka bulat positif'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama produk wajib diisi')
    .isLength({ min: 2, max: 150 })
    .withMessage('Nama produk harus antara 2 hingga 150 karakter'),
  body('price')
    .notEmpty()
    .withMessage('Harga produk wajib diisi')
    .isFloat({ min: 0 })
    .withMessage('Harga produk harus berupa angka positif'),
  body('description')
    .optional({ nullable: true })
    .trim(),
];

// Validasi edit produk
const updateProductValidations = [
  ...idParamValidation,
  body('category_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('category_id harus berupa angka bulat positif'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Nama produk harus antara 2 hingga 150 karakter'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Harga produk harus berupa angka positif'),
  body('description')
    .optional({ nullable: true })
    .trim(),
];

// Validasi filter query GET /api/products
const queryValidations = [
  query('category_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Query parameter category_id harus berupa angka bulat'),
];

// GET /api/products - Diakses customer & admin
router.get('/', validate(queryValidations), ProductController.getAll);

// GET /api/products/:id - Diakses customer & admin
router.get('/:id', validate(idParamValidation), ProductController.getById);

// POST /api/products - Khusus Admin (Mendukung upload gambar multipart/form-data)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  uploadSingle('image'),
  validate(createProductValidations),
  ProductController.create
);

// PUT /api/products/:id - Khusus Admin (Mendukung ganti gambar)
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  uploadSingle('image'),
  validate(updateProductValidations),
  ProductController.update
);

// DELETE /api/products/:id - Khusus Admin
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(idParamValidation),
  ProductController.delete
);

export default router;
