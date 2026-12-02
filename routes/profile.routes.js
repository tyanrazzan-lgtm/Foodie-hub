import { Router } from 'express';
import { body } from 'express-validator';
import ProfileController from '../controllers/profile.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { uploadSingle } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Aturan validasi pembaruan profil
const updateProfileValidations = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nama tidak boleh kosong')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nama harus antara 2 hingga 100 karakter'),
  body('new_password')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password baru minimal 6 karakter'),
];

// GET /api/profile - Melihat profil sendiri
router.get('/', authenticate, ProfileController.getProfile);

// PUT /api/profile - Mengedit nama dan info profil
router.put('/', authenticate, validate(updateProfileValidations), ProfileController.updateProfile);

// PUT /api/profile/photo - Mengganti foto profil (Upload ke Cloudinary)
router.put('/photo', authenticate, uploadSingle('photo'), ProfileController.updatePhoto);

export default router;
