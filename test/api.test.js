import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cors from 'cors';
import authRoutes from '../routes/auth.routes.js';
import categoryRoutes from '../routes/category.routes.js';
import productRoutes from '../routes/product.routes.js';
import orderRoutes from '../routes/order.routes.js';
import userRoutes from '../routes/user.routes.js';
import profileRoutes from '../routes/profile.routes.js';
import { notFoundHandler, errorHandler } from '../middleware/error.middleware.js';
import { generateToken } from '../utils/generateToken.js';

// Setup test app instance without binding to DB pool
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.status(200).json({ success: true, message: 'Backend Foodie - Hub API is running properly' });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profile', profileRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

test('1. GET / - Health Check Endpoint', async () => {
  const res = await fetch(`${baseUrl}/`);
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.match(data.message, /Foodie - Hub/);
});

test('2. 404 Not Found Middleware', async () => {
  const res = await fetch(`${baseUrl}/api/rute-yang-tidak-ada`);
  const data = await res.json();

  assert.equal(res.status, 404);
  assert.equal(data.success, false);
  assert.match(data.message, /tidak ditemukan/);
});

test('3. POST /api/auth/register - Input Validation Fails (422)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '',
      email: 'bukan-email-valid',
      password: '123', // kurang dari 6 karakter
      confirm_password: '456', // tidak cocok
    }),
  });

  const data = await res.json();
  assert.equal(res.status, 422);
  assert.equal(data.success, false);
  assert.ok(Array.isArray(data.errors));
  assert.ok(data.errors.length >= 3);
});

test('4. POST /api/auth/login - Input Validation Fails (422)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'salah-format',
      password: '',
    }),
  });

  const data = await res.json();
  assert.equal(res.status, 422);
  assert.equal(data.success, false);
  assert.ok(Array.isArray(data.errors));
});

test('5. Protected Routes - Reject Missing Token (401)', async () => {
  const endpoints = [
    { url: '/api/auth/me', method: 'GET' },
    { url: '/api/profile', method: 'GET' },
    { url: '/api/users', method: 'GET' },
    { url: '/api/orders', method: 'POST' },
    { url: '/api/categories', method: 'POST' },
    { url: '/api/products', method: 'POST' },
  ];

  for (const ep of endpoints) {
    const res = await fetch(`${baseUrl}${ep.url}`, {
      method: ep.method,
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await res.json();

    assert.equal(res.status, 401, `Endpoint ${ep.url} harus ditolak dengan status 401`);
    assert.equal(data.success, false);
    assert.match(data.message, /Akses ditolak/);
  }
});

test('6. Protected Routes - Reject Invalid Token Format (401)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/me`, {
    method: 'GET',
    headers: { Authorization: 'Bearer token_ngawur_palsu_12345' },
  });
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.match(data.message, /Token autentikasi tidak valid/);
});

test('7. Role Middleware - Customer Forbidden from Admin Endpoints (403)', async () => {
  // Buat token customer palsu tapi valid secara cryptographic
  // Supaya middleware authenticate lolos sampai role check, kita mock UserModel di test ini
  const customerToken = generateToken({ id: 99, email: 'customer@test.com', role: 'customer' });

  // Import UserModel untuk mock findById sementara
  const { default: UserModel } = await import('../models/user.model.js');
  const originalFindById = UserModel.findById;
  UserModel.findById = async (id) => ({
    id,
    name: 'Customer Tester',
    email: 'customer@test.com',
    role: 'customer',
  });

  try {
    // 1. Customer mencoba melihat semua users -> harus 403
    const resUsers = await fetch(`${baseUrl}/api/users`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const dataUsers = await resUsers.json();
    assert.equal(resUsers.status, 403);
    assert.equal(dataUsers.success, false);
    assert.match(dataUsers.message, /tidak memiliki izin/);

    // 2. Customer mencoba melihat semua order (GET /api/orders) -> harus 403
    const resAllOrders = await fetch(`${baseUrl}/api/orders`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const dataAllOrders = await resAllOrders.json();
    assert.equal(resAllOrders.status, 403);
    assert.equal(dataAllOrders.success, false);

    // 3. Customer mencoba menambah kategori (POST /api/categories) -> harus 403
    const resCreateCat = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Kategori Ilegal' }),
    });
    const dataCreateCat = await resCreateCat.json();
    assert.equal(resCreateCat.status, 403);
    assert.equal(dataCreateCat.success, false);

    // 4. Customer mencoba menambah produk (POST /api/products) -> harus 403
    const resCreateProd = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Produk Ilegal', price: 10000, category_id: 1 }),
    });
    const dataCreateProd = await resCreateProd.json();
    assert.equal(resCreateProd.status, 403);
    assert.equal(dataCreateProd.success, false);

    // 5. Customer mencoba mengubah status pesanan (PATCH /api/orders/1/status) -> harus 403
    const resPatchOrder = await fetch(`${baseUrl}/api/orders/1/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ order_status: 'completed' }),
    });
    const dataPatchOrder = await resPatchOrder.json();
    assert.equal(resPatchOrder.status, 403);
    assert.equal(dataPatchOrder.success, false);
  } finally {
    UserModel.findById = originalFindById;
  }
});

test('8. POST /api/orders - Order Input Validation Fails (422)', async () => {
  const customerToken = generateToken({ id: 99, email: 'customer@test.com', role: 'customer' });

  const { default: UserModel } = await import('../models/user.model.js');
  const originalFindById = UserModel.findById;
  UserModel.findById = async (id) => ({
    id,
    name: 'Customer Tester',
    email: 'customer@test.com',
    role: 'customer',
  });

  try {
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [], // kosong
        payment_method: 'bitcoin', // tidak didukung
        shipping_address: 'pendek', // kurang dari 5 karakter
      }),
    });

    const data = await res.json();
    assert.equal(res.status, 422);
    assert.equal(data.success, false);
    assert.ok(Array.isArray(data.errors));
    assert.ok(data.errors.length >= 2);
  } finally {
    UserModel.findById = originalFindById;
  }
});

test('9. Admin Allowed to Access Admin Routes Authorization Check', async () => {
  const adminToken = generateToken({ id: 1, email: 'admin@foodie.com', role: 'admin' });

  const { default: UserModel } = await import('../models/user.model.js');
  const originalFindById = UserModel.findById;
  const originalFindAll = UserModel.findAll;

  UserModel.findById = async (id) => ({
    id,
    name: 'Admin Tester',
    email: 'admin@foodie.com',
    role: 'admin',
  });

  UserModel.findAll = async () => [
    { id: 1, name: 'Admin Tester', email: 'admin@foodie.com', role: 'admin' },
  ];

  try {
    const res = await fetch(`${baseUrl}/api/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.data));
    assert.equal(data.data[0].email, 'admin@foodie.com');
  } finally {
    UserModel.findById = originalFindById;
    UserModel.findAll = originalFindAll;
  }
});
