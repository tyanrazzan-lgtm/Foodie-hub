import ProductModel from '../models/product.model.js';
import CategoryModel from '../models/category.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/uploadToCloudinary.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const ProductController = {
  /**
   * Menampilkan seluruh produk (dengan filter search & category_id)
   * GET /api/products
   */
  async getAll(req, res, next) {
    try {
      const { search, category_id } = req.query;
      const products = await ProductModel.findAll({
        search,
        category_id: category_id ? Number(category_id) : null,
      });

      return successResponse(res, 200, 'Daftar produk berhasil diambil', products);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menampilkan detail produk berdasarkan ID
   * GET /api/products/:id
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductModel.findById(id);

      if (!product) {
        return errorResponse(res, 404, 'Produk tidak ditemukan');
      }

      return successResponse(res, 200, 'Detail produk berhasil diambil', product);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menambahkan produk baru (Khusus Admin)
   * POST /api/products
   */
  async create(req, res, next) {
    try {
      const { category_id, name, description, price } = req.body;

      // 1. Validasi & normalisasi category_id (bisa berupa angka ID atau nama string)
      let catId = Number(category_id);
      if (isNaN(catId) || !catId) {
        if (typeof category_id === 'string') {
          const catByName = await CategoryModel.findByName(category_id);
          if (catByName) catId = catByName.id;
        }
      }
      if (!catId) catId = 1;

      const category = await CategoryModel.findById(catId);
      if (!category) {
        return errorResponse(res, 400, 'Kategori yang dipilih tidak valid atau tidak ditemukan');
      }

      // 2. Upload gambar produk ke Cloudinary jika disertakan file
      let imageUrl = req.body.image_url || req.body.image || null;
      let imagePublicId = null;

      if (req.file) {
        try {
          const uploadResult = await uploadToCloudinary(req.file.buffer, 'foodiehub/products');
          imageUrl = uploadResult.secure_url;
          imagePublicId = uploadResult.public_id;
        } catch (uploadErr) {
          return errorResponse(res, 500, `Gagal upload gambar produk ke Cloudinary: ${uploadErr.message}`);
        }
      }

      // 3. Simpan ke database MySQL
      const insertId = await ProductModel.create({
        category_id: catId,
        name,
        description,
        price: Number(price),
        image_url: imageUrl,
        image_public_id: imagePublicId,
      });

      const newProduct = await ProductModel.findById(insertId);
      return successResponse(res, 201, 'Produk berhasil ditambahkan', newProduct);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Mengedit produk (Khusus Admin)
   * PUT /api/products/:id
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { category_id, name, description, price } = req.body;

      // 1. Cek keberadaan produk
      const product = await ProductModel.findById(id);
      if (!product) {
        return errorResponse(res, 404, 'Produk tidak ditemukan');
      }

      // 2. Jika category_id diubah, pastikan kategori baru ada (bisa berupa angka ID atau nama string)
      let catId = undefined;
      if (category_id) {
        catId = Number(category_id);
        if (isNaN(catId) || !catId) {
          if (typeof category_id === 'string') {
            const catByName = await CategoryModel.findByName(category_id);
            if (catByName) catId = catByName.id;
          }
        }
        if (catId) {
          const category = await CategoryModel.findById(catId);
          if (!category) {
            return errorResponse(res, 400, 'Kategori yang dipilih tidak valid atau tidak ditemukan');
          }
        }
      }

      // 3. Tangani pergantian gambar ke Cloudinary
      let newImageUrl = req.body.image_url || req.body.image || undefined;
      let newImagePublicId = undefined;
      const oldPublicId = product.image_public_id;

      if (req.file) {
        try {
          const uploadResult = await uploadToCloudinary(req.file.buffer, 'foodiehub/products');
          newImageUrl = uploadResult.secure_url;
          newImagePublicId = uploadResult.public_id;
        } catch (uploadErr) {
          return errorResponse(res, 500, `Gagal upload gambar baru ke Cloudinary: ${uploadErr.message}`);
        }
      }

      // 4. Update database
      await ProductModel.update(id, {
        category_id: catId !== undefined ? catId : undefined,
        name: name !== undefined ? name : undefined,
        description: description !== undefined ? description : undefined,
        price: price !== undefined ? Number(price) : undefined,
        image_url: newImageUrl,
        image_public_id: newImagePublicId,
      });

      // 5. Jika gambar baru berhasil diunggah & disimpan di DB, hapus gambar lama dari Cloudinary
      if (newImagePublicId && oldPublicId) {
        deleteFromCloudinary(oldPublicId).catch((err) => {
          console.error('[Cloudinary Warning] Gagal menghapus gambar lama:', err.message);
        });
      }

      const updatedProduct = await ProductModel.findById(id);
      return successResponse(res, 200, 'Produk berhasil diperbarui', updatedProduct);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menghapus produk (Khusus Admin)
   * DELETE /api/products/:id
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;

      // 1. Cek produk
      const product = await ProductModel.findById(id);
      if (!product) {
        return errorResponse(res, 404, 'Produk tidak ditemukan');
      }

      // 2. Cek apakah produk memiliki riwayat transaksi di order_details
      const orderCount = await ProductModel.countOrderDetails(id);
      if (orderCount > 0) {
        return errorResponse(
          res,
          400,
          `Produk tidak dapat dihapus karena tersimpan pada ${orderCount} riwayat transaksi pesanan.`
        );
      }

      // 3. Hapus data dari MySQL
      await ProductModel.delete(id);

      // 4. Hapus aset gambar dari Cloudinary jika ada
      if (product.image_public_id) {
        deleteFromCloudinary(product.image_public_id).catch((err) => {
          console.error('[Cloudinary Warning] Gagal menghapus file saat delete produk:', err.message);
        });
      }

      return successResponse(res, 200, 'Produk berhasil dihapus');
    } catch (error) {
      next(error);
    }
  },
};

export default ProductController;
