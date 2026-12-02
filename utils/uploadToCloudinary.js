import { Readable } from 'stream';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

/**
 * Upload buffer gambar ke Cloudinary
 * @param {Buffer} buffer - Buffer file dari Multer memoryStorage
 * @param {string} folder - Folder tujuan di Cloudinary (cth: 'foodiehub/products' atau 'foodiehub/profiles')
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
export const uploadToCloudinary = (buffer, folder = 'foodiehub/products') => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      return reject(
        new Error('Kredensial Cloudinary belum dikonfigurasi di file .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)')
      );
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary Upload Error]', error);
          return reject(new Error(`Gagal upload gambar ke Cloudinary: ${error.message}`));
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    const stream = Readable.from(buffer);
    stream.pipe(uploadStream);
  });
};

/**
 * Hapus gambar dari Cloudinary berdasarkan public_id
 * @param {string} publicId - Public ID gambar di Cloudinary
 * @returns {Promise<any>}
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;

  if (!isCloudinaryConfigured()) {
    console.warn('[Cloudinary Warning] Kredensial tidak ditemukan, melewati penghapusan aset:', publicId);
    return null;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('[Cloudinary Delete Error]', error);
    // Kita tidak ingin melempar error fatal jika penghapusan gambar lama gagal,
    // cukup log agar proses database/update tidak terhambat
    return null;
  }
};
