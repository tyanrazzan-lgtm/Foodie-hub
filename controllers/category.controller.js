import CategoryModel from '../models/category.model.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const CategoryController = {
  /**
   * Menampilkan seluruh kategori
   * GET /api/categories
   */
  async getAll(req, res, next) {
    try {
      const categories = await CategoryModel.findAll();
      return successResponse(res, 200, 'Daftar kategori berhasil diambil', categories);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menampilkan detail kategori berdasarkan ID
   * GET /api/categories/:id
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const category = await CategoryModel.findById(id);

      if (!category) {
        return errorResponse(res, 404, 'Kategori tidak ditemukan');
      }

      return successResponse(res, 200, 'Detail kategori berhasil diambil', category);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menambahkan kategori baru (Khusus Admin)
   * POST /api/categories
   */
  async create(req, res, next) {
    try {
      const { name, description } = req.body;

      // Cek apakah kategori dengan nama yang sama sudah ada
      const existingCategory = await CategoryModel.findByName(name);
      if (existingCategory) {
        return errorResponse(res, 409, 'Kategori dengan nama tersebut sudah ada');
      }

      const insertId = await CategoryModel.create({ name, description });
      const newCategory = await CategoryModel.findById(insertId);

      return successResponse(res, 201, 'Kategori berhasil ditambahkan', newCategory);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Mengedit data kategori (Khusus Admin)
   * PUT /api/categories/:id
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      const category = await CategoryModel.findById(id);
      if (!category) {
        return errorResponse(res, 404, 'Kategori tidak ditemukan');
      }

      // Cek apakah nama baru sudah dipakai oleh kategori lain
      if (name && name.toLowerCase() !== category.name.toLowerCase()) {
        const duplicate = await CategoryModel.findByName(name);
        if (duplicate && duplicate.id !== Number(id)) {
          return errorResponse(res, 409, 'Kategori dengan nama tersebut sudah ada');
        }
      }

      await CategoryModel.update(id, {
        name: name || category.name,
        description: description !== undefined ? description : category.description,
      });

      const updatedCategory = await CategoryModel.findById(id);
      return successResponse(res, 200, 'Kategori berhasil diperbarui', updatedCategory);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Menghapus kategori (Khusus Admin)
   * DELETE /api/categories/:id
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;

      const category = await CategoryModel.findById(id);
      if (!category) {
        return errorResponse(res, 404, 'Kategori tidak ditemukan');
      }

      // Lindungi integritas: Cek apakah masih ada produk yang bernaung di kategori ini
      const productCount = await CategoryModel.countProducts(id);
      if (productCount > 0) {
        return errorResponse(
          res,
          400,
          `Kategori tidak dapat dihapus karena masih digunakan oleh ${productCount} produk. Pindahkan atau hapus produk terlebih dahulu.`
        );
      }

      await CategoryModel.delete(id);
      return successResponse(res, 200, 'Kategori berhasil dihapus');
    } catch (error) {
      next(error);
    }
  },
};

export default CategoryController;
