import { Router } from 'express';
import { body } from 'express-validator';
import AuthController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { uploadSingle } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = Router();

// Aturan validasi register (Mendukung confirm_password, confirmPassword, dan password_confirmation)
const registerValidations = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nama harus antara 2 hingga 100 karakter'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi')
    .isEmail()
    .withMessage('Format email tidak valid')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi')
    .isLength({ min: 6 })
    .withMessage('Password minimal 6 karakter'),
  body()
    .custom((reqBody) => {
      const confirmation =
        reqBody.confirm_password ||
        reqBody.confirmPassword ||
        reqBody.password_confirmation;
      if (!confirmation) {
        throw new Error('Konfirmasi password wajib diisi');
      }
      if (confirmation !== reqBody.password) {
        throw new Error('Konfirmasi password tidak cocok');
      }
      return true;
    }),
];

// Aturan validasi login
const loginValidations = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi')
    .isEmail()
    .withMessage('Format email tidak valid')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi'),
];

// Endpoint POST /api/auth/register (mendukung upload foto profil multipart/form-data)
router.post('/register', uploadSingle('photo'), validate(registerValidations), AuthController.register);

// Endpoint POST /api/auth/login
router.post('/login', validate(loginValidations), AuthController.login);

// Endpoint GET /api/auth/me (Memeriksa data user yang sedang login via token)
router.get('/me', authenticate, AuthController.getMe);

export default router;
