import { validationResult } from 'express-validator';
import { errorResponse } from '../utils/response.js';

/**
 * Middleware untuk mengeksekusi aturan express-validator dan memformat error
 * @param {Array} validations - Array aturan validasi express-validator
 */
export const validate = (validations) => {
  return async (req, res, next) => {
    // Jalankan semua chain validasi pada request
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    // Ekstrak pesan kesalahan ke format array standar
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));

    return errorResponse(res, 422, 'Validasi input gagal. Silakan periksa kembali data Anda.', formattedErrors);
  };
};

export default validate;
