import jwt from 'jsonwebtoken';

/**
 * Menghasilkan JWT token untuk autentikasi pengguna
 * @param {object} payload - Data user yang disimpan dalam token
 * @returns {string} token JWT
 */
export const generateToken = (payload) => {
  const secret = process.env.JWT_SECRET || 'foodie_hub_super_secret_jwt_key_2026';
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Memverifikasi keabsahan JWT token
 * @param {string} token 
 * @returns {object} payload terdekripsi
 */
export const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET || 'foodie_hub_super_secret_jwt_key_2026';
  return jwt.verify(token, secret);
};
