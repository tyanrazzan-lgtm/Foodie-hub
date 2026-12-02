import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { generateToken, verifyToken } from '../utils/generateToken.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { authorize } from '../middleware/role.middleware.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

test('1. JWT Token Generator & Verifier', async (t) => {
  const payload = { id: 1, email: 'admin@foodie.com', role: 'admin' };
  const token = generateToken(payload);

  assert.ok(token, 'Token harus berupa string');
  assert.equal(typeof token, 'string');

  const decoded = verifyToken(token);
  assert.equal(decoded.id, payload.id);
  assert.equal(decoded.email, payload.email);
  assert.equal(decoded.role, payload.role);
});

test('2. Response Helpers Format Consistency', async (t) => {
  const mockRes = () => {
    const res = {};
    res.statusCode = 200;
    res.jsonData = null;
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      res.jsonData = data;
      return res;
    };
    return res;
  };

  // Test format sukses
  const resSuccess = mockRes();
  successResponse(resSuccess, 201, 'Data berhasil disimpan', { id: 10, name: 'Nasi Goreng' });
  assert.equal(resSuccess.statusCode, 201);
  assert.equal(resSuccess.jsonData.success, true);
  assert.equal(resSuccess.jsonData.message, 'Data berhasil disimpan');
  assert.deepEqual(resSuccess.jsonData.data, { id: 10, name: 'Nasi Goreng' });

  // Test format gagal dengan array error
  const resError = mockRes();
  errorResponse(resError, 422, 'Validasi gagal', [{ field: 'email', message: 'Email tidak valid' }]);
  assert.equal(resError.statusCode, 422);
  assert.equal(resError.jsonData.success, false);
  assert.equal(resError.jsonData.message, 'Validasi gagal');
  assert.equal(resError.jsonData.errors.length, 1);
});

test('3. Role Middleware Authorization Logic', async (t) => {
  const mockRes = () => {
    const res = {};
    res.statusCode = 200;
    res.jsonData = null;
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      res.jsonData = data;
      return res;
    };
    return res;
  };

  const adminUser = { user: { id: 1, role: 'admin' } };
  const customerUser = { user: { id: 2, role: 'customer' } };

  let nextCalled = false;
  const adminOnly = authorize('admin');

  // Customer mengakses endpoint admin -> harus 403 Forbidden
  const resForbidden = mockRes();
  adminOnly(customerUser, resForbidden, () => { nextCalled = true; });
  assert.equal(resForbidden.statusCode, 403);
  assert.equal(resForbidden.jsonData.success, false);
  assert.equal(nextCalled, false);

  // Admin mengakses endpoint admin -> harus lanjut next()
  const resAllowed = mockRes();
  nextCalled = false;
  adminOnly(adminUser, resAllowed, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('4. Password Hashing with Bcrypt & Verification', async (t) => {
  const plainPassword = 'admin123';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(plainPassword, salt);

  assert.ok(hash.startsWith('$2a$') || hash.startsWith('$2b$'));
  const isMatch = await bcrypt.compare(plainPassword, hash);
  assert.equal(isMatch, true);

  const isWrongMatch = await bcrypt.compare('wrong_pass', hash);
  assert.equal(isWrongMatch, false);
});

test('5. Order Calculation & Snapshot Integrity Check', async (t) => {
  const cartItems = [
    { product_id: 1, name: 'Nasi Goreng', price: 25000, quantity: 2 },
    { product_id: 4, name: 'Es Kopi Susu', price: 18000, quantity: 1 },
  ];

  let totalPrice = 0;
  const snapshots = cartItems.map((item) => {
    const subtotal = item.price * item.quantity;
    totalPrice += subtotal;
    return {
      product_id: item.product_id,
      product_name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal,
    };
  });

  assert.equal(totalPrice, 68000);
  assert.equal(snapshots[0].subtotal, 50000);
  assert.equal(snapshots[1].subtotal, 18000);
});

test('6. Cloudinary Configuration Safe Check', async (t) => {
  const isConfigured = isCloudinaryConfigured();
  assert.equal(typeof isConfigured, 'boolean');
});
