import { Router } from 'express';
import UserController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();

// GET /api/users - Melihat daftar seluruh pengguna (Khusus Admin)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  UserController.getAll
);

export default router;
