import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { testConnection } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import orderRoutes from './routes/order.routes.js';
import userRoutes from './routes/user.routes.js';
import profileRoutes from './routes/profile.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';

// Muat variabel environment dari file .env
dotenv.config();

const app = express();
let PORT = Number(process.env.PORT) || 3000;
// Proteksi jika PORT tidak sengaja disamakan dengan DB_PORT database remote
if (process.env.DB_PORT && Number(process.env.PORT) === Number(process.env.DB_PORT)) {
  console.warn(`[Config Warning] Nilai PORT (${PORT}) sama dengan DB_PORT (${process.env.DB_PORT}). Server dialihkan ke port 3000 agar tidak terjadi konflik.`);
  PORT = 3000;
}

// ==========================================
// 1. GLOBAL MIDDLEWARES
// ==========================================
// Mengaktifkan CORS agar API dapat diakses dari Flutter Web & Mobile
app.use(cors());

// Parsing JSON body dan URL-encoded request
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// 2. ROOT & HEALTH CHECK ENDPOINTS
// ==========================================
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend Foodie - Hub API is running properly',
    version: '1.0.0',
    documentation: '/api',
  });
});

app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Foodie - Hub REST API Service v1.0.0',
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      categories: '/api/categories',
      orders: '/api/orders',
      users: '/api/users',
      profile: '/api/profile',
    },
  });
});

// ==========================================
// 3. API ROUTES
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profile', profileRoutes);

// ==========================================
// 4. ERROR HANDLING MIDDLEWARES
// ==========================================
// Tangani 404 Not Found untuk endpoint yang tidak terdaftar
app.use(notFoundHandler);

// Centralized error handler untuk menangkap unhandled errors
app.use(errorHandler);

// ==========================================
// 5. SERVER INITIALIZATION
// ==========================================
const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`====================================================`);
  console.log(`🚀 [Server] Foodie - Hub Backend berjalan pada port ${PORT}`);
  console.log(`📡 [API URL] http://localhost:${PORT}/api`);
  console.log(`====================================================`);

  // Uji koneksi ke database MySQL
  await testConnection();
});

export default app;
export { server };
