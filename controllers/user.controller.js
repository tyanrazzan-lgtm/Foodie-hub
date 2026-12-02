import UserModel from '../models/user.model.js';
import { successResponse } from '../utils/response.js';

export const UserController = {
  /**
   * Menampilkan daftar semua pengguna terdaftar (Khusus Admin)
   * GET /api/users
   */
  async getAll(req, res, next) {
    try {
      // UserModel.findAll secara eksplisit tidak menyertakan kolom password demi keamanan
      const users = await UserModel.findAll();
      return successResponse(res, 200, 'Daftar pengguna berhasil diambil', users);
    } catch (error) {
      next(error);
    }
  },
};

export default UserController;
