import multer from 'multer';
import { errorResponse } from '../utils/response.js';

// Konfigurasi memory storage agar file disimpan sebagai Buffer di memori
const storage = multer.memoryStorage();

// Filter tipe file yang diizinkan (JPG, JPEG, PNG, WebP)
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error('Format file tidak didukung. Harap unggah gambar dengan format JPG, JPEG, PNG, atau WebP.'),
      false
    );
  }
};

// Batasan ukuran file maksimal 5 MB
const limits = {
  fileSize: 5 * 1024 * 1024, // 5 MB
};

const upload = multer({
  storage,
  fileFilter,
  limits,
});

/**
 * Middleware wrapper untuk upload single file dengan penanganan error Multer terstandarisasi
 * @param {string} fieldName - Nama field form-data (cth: 'image', 'photo')
 */
export const uploadSingle = (fieldName) => {
  return (req, res, next) => {
    const uploadMiddleware = upload.single(fieldName);

    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return errorResponse(res, 400, 'Ukuran file melebihi batas maksimal (5 MB).');
        }
        return errorResponse(res, 400, `Kesalahan Multer: ${err.message}`);
      } else if (err) {
        return errorResponse(res, 400, err.message);
      }
      next();
    });
  };
};

export default upload;
