import { errorResponse } from '../utils/response.js';

/**
 * Middleware untuk membatasi akses endpoint berdasarkan role pengguna
 * @param  {...string} roles - Daftar role yang diizinkan (cth: 'admin', 'customer')
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'Autentikasi diperlukan sebelum otorisasi.');
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Akses terlarang. Peran '${req.user.role}' tidak memiliki izin untuk mengakses fitur ini.`
      );
    }

    next();
  };
};

export default authorize;
