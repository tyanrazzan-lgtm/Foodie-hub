import { Router } from 'express';
import { body, param } from 'express-validator';
import CategoryController from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Aturan validasi ID parameter
const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID kategori harus berupa angka positif'),
];

// Aturan validasi input kategori
const categoryValidations = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama kategori wajib diisi')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nama kategori harus antara 2 hingga 100 karakter'),
  body('description')
    .optional({ nullable: true })
    .trim(),
];

// GET /api/categories - Dapat diakses publik/customer/admin
router.get('/', CategoryController.getAll);

// GET /api/categories/:id - Dapat diakses publik/customer/admin
router.get('/:id', validate(idParamValidation), CategoryController.getById);

// POST /api/categories - Khusus Admin
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(categoryValidations),
  CategoryController.create
);

// PUT /api/categories/:id - Khusus Admin
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate([...idParamValidation, ...categoryValidations]),
  CategoryController.update
);

// DELETE /api/categories/:id - Khusus Admin
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(idParamValidation),
  CategoryController.delete
);

export default router;
