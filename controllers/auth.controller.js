import bcrypt from 'bcryptjs';
import UserModel from '../models/user.model.js';
import { generateToken } from '../utils/generateToken.js';
import { uploadToCloudinary } from '../utils/uploadToCloudinary.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const AuthController = {
  /**
   * Registrasi akun baru (selalu role customer)
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { name, email, password } = req.body;

      // 1. Cek apakah email sudah terdaftar
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return errorResponse(res, 409, 'Email sudah terdaftar. Silakan gunakan email lain atau login.');
      }

      // 2. Hash password menggunakan bcrypt
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // 3. Tangani upload foto profil opsional
      let photoUrl = null;
      let photoPublicId = null;

      if (req.file) {
        try {
          const uploadResult = await uploadToCloudinary(req.file.buffer, 'foodiehub/profiles');
          photoUrl = uploadResult.secure_url;
          photoPublicId = uploadResult.public_id;
        } catch (uploadErr) {
          return errorResponse(res, 500, `Gagal mengunggah foto profil: ${uploadErr.message}`);
        }
      }

      // 4. Buat user baru di database (role mutlak 'customer')
      const userId = await UserModel.create({
        name,
        email,
        password: hashedPassword,
        role: 'customer',
        photo_url: photoUrl,
        photo_public_id: photoPublicId,
      });

      // 5. Ambil data user yang baru dibuat tanpa kolom password
      const newUser = await UserModel.findById(userId);

      // 6. Buat JWT token untuk kemudahan auto-login
      const token = generateToken({
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
      });

      return successResponse(res, 201, 'Registrasi berhasil', {
        user: newUser,
        token,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Autentikasi dan login pengguna
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      // 1. Cari user berdasarkan email
      const user = await UserModel.findByEmail(email);
      if (!user) {
        return errorResponse(res, 401, 'Email atau password salah.');
      }

      // 2. Verifikasi password dengan bcrypt
      const isPasswordMatch = await bcrypt.compare(password, user.password);
      if (!isPasswordMatch) {
        return errorResponse(res, 401, 'Email atau password salah.');
      }

      // 3. Generate token JWT
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // 4. Format data user tanpa password (dilengkapi alias photo untuk Flutter)
      const safeUserData = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        photo_url: user.photo_url,
        photo: user.photo_url,
      };

      return successResponse(res, 200, 'Login berhasil', {
        token,
        user: safeUserData,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Ambil data pengguna yang sedang login berdasarkan JWT
   * GET /api/auth/me
   */
  async getMe(req, res, next) {
    try {
      return successResponse(res, 200, 'Data profil berhasil diambil', {
        user: req.user,
      });
    } catch (error) {
      next(error);
    }
  },
};

export default AuthController;
