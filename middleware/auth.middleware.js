import { verifyToken } from '../utils/generateToken.js';
import UserModel from '../models/user.model.js';
import { errorResponse } from '../utils/response.js';

/**
 * Middleware untuk memeriksa dan memvalidasi JWT Bearer Token
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 401, 'Akses ditolak. Token autentikasi tidak ditemukan.');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return errorResponse(res, 401, 'Akses ditolak. Format token tidak valid.');
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        return errorResponse(res, 401, 'Token autentikasi telah kedaluwarsa. Silakan login kembali.');
      }
      return errorResponse(res, 401, 'Token autentikasi tidak valid.');
    }

    // Ambil data user terkini dari database
    const user = await UserModel.findById(decoded.id);

    if (!user) {
      return errorResponse(res, 401, 'Pengguna pemilik token ini tidak ditemukan.');
    }

    // Tempelkan objek user ke dalam request
    req.user = user;
    next();
  } catch (error) {
    console.error('[Auth Middleware Error]', error);
    return errorResponse(res, 500, 'Terjadi kesalahan saat memverifikasi autentikasi.');
  }
};

export default authenticate;
