import bcrypt from 'bcryptjs';
import UserModel from '../models/user.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/uploadToCloudinary.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const ProfileController = {
  /**
   * Melihat profil akun sendiri
   * GET /api/profile
   */
  async getProfile(req, res, next) {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) {
        return errorResponse(res, 404, 'Data pengguna tidak ditemukan');
      }

      return successResponse(res, 200, 'Profil berhasil diambil', user);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Mengedit nama profil dan opsional password
   * PUT /api/profile
   */
  async updateProfile(req, res, next) {
    try {
      const { name, old_password, new_password } = req.body;
      const userId = req.user.id;

      let hashedNewPassword = null;

      // Jika pengguna ingin mengganti kata sandi
      if (new_password) {
        if (!old_password) {
          return errorResponse(res, 400, 'Password lama wajib disertakan untuk melakukan penggantian password.');
        }

        const userWithPassword = await UserModel.findById(userId, true);
        const isMatch = await bcrypt.compare(old_password, userWithPassword.password);

        if (!isMatch) {
          return errorResponse(res, 400, 'Password lama tidak sesuai.');
        }

        const salt = await bcrypt.genSalt(10);
        hashedNewPassword = await bcrypt.hash(new_password, salt);
      }

      await UserModel.update(userId, {
        name: name || req.user.name,
        password: hashedNewPassword,
      });

      const updatedUser = await UserModel.findById(userId);
      return successResponse(res, 200, 'Profil berhasil diperbarui', updatedUser);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Mengganti foto profil dengan upload ke Cloudinary dan menghapus foto lama
   * PUT /api/profile/photo
   */
  async updatePhoto(req, res, next) {
    try {
      const userId = req.user.id;

      if (!req.file) {
        return errorResponse(res, 400, 'File foto profil wajib diunggah.');
      }

      const currentUser = await UserModel.findById(userId);
      const oldPublicId = currentUser?.photo_public_id;

      // 1. Upload foto baru ke Cloudinary
      let uploadResult;
      try {
        uploadResult = await uploadToCloudinary(req.file.buffer, 'foodiehub/profiles');
      } catch (uploadErr) {
        return errorResponse(res, 500, `Gagal mengunggah foto baru ke Cloudinary: ${uploadErr.message}`);
      }

      // 2. Perbarui data di MySQL
      await UserModel.updatePhoto(userId, uploadResult.secure_url, uploadResult.public_id);

      // 3. Hapus foto lama di Cloudinary jika sebelumnya ada
      if (oldPublicId) {
        deleteFromCloudinary(oldPublicId).catch((err) => {
          console.error('[Cloudinary Warning] Gagal menghapus foto profil lama:', err.message);
        });
      }

      const updatedUser = await UserModel.findById(userId);
      return successResponse(res, 200, 'Foto profil berhasil diperbarui', updatedUser);
    } catch (error) {
      next(error);
    }
  },
};

export default ProfileController;
