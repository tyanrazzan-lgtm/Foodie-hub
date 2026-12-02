# BACKEND FOODIE - HUB REST API

Proyek Backend Aplikasi UMKM Kuliner **Foodie - Hub** sebagai pemenuhan Uji Level Kompetensi Keahlian Rekayasa Perangkat Lunak (RPL) SMK Taruna Bhakti Tahun Pelajaran 2026/2027.

Backend ini dirancang dengan arsitektur RESTful API yang aman, modular, terstruktur rapi, menerapkan prinsip ACID pada transaksi pemesanan, snapshotting data produk, otorisasi berbasis peran (Role-Based Access Control / RBAC), integrasi media penyimpanan cloud (Cloudinary), serta siap diintegrasikan secara langsung dengan frontend aplikasi mobile **Flutter**.

---

## DAFTAR ISI
1. [Teknologi yang Digunakan](#1-teknologi-yang-digunakan)
2. [Struktur Folder](#2-struktur-folder)
3. [Skema Database & Relasi](#3-skema-database--relasi)
4. [Akun Pengujian (Testing Accounts)](#4-akun-pengujian-testing-accounts)
5. [Instalasi dan Konfigurasi Lokal](#5-instalasi-dan-konfigurasi-lokal)
6. [Konfigurasi Cloudinary](#6-konfigurasi-cloudinary)
7. [Dokumentasi Lengkap Endpoint API](#7-dokumentasi-lengkap-endpoint-api)
8. [Panduan Integrasi dengan Flutter](#8-panduan-integrasi-dengan-flutter)
9. [Format Standar Response JSON](#9-format-standar-response-json)
10. [Pengujian Otomatis (Automated Testing)](#10-pengujian-otomatis-automated-testing)

---

## 1. TEKNOLOGI YANG DIGUNAKAN

- **Runtime & Framework**: [Node.js](https://nodejs.org/) (v18+) & [Express.js](https://expressjs.com/) (ES Modules)
- **Database**: [MySQL](https://www.mysql.com/) via `mysql2/promise` (Connection Pooling & Parameterized Query)
- **Cloud Storage**: [Cloudinary](https://cloudinary.com/) (Penyimpanan aset foto profil dan foto menu produk)
- **File Upload Handler**: [Multer](https://github.com/expressjs/multer) (Memory Storage Buffer)
- **Keamanan & Autentikasi**:
  - `bcryptjs` (Hashing password dengan salt rounds 10)
  - `jsonwebtoken` (JWT Bearer Token Authentication)
- **Validasi Data**: `express-validator` (Sanitasi & validasi input komprehensif)
- **Utilitas**:
  - `dotenv` (Pengelolaan environment variables)
  - `cors` (Cross-Origin Resource Sharing untuk Flutter Web & Desktop)

---

## 2. STRUKTUR FOLDER

```text
backend/
│
├── config/
│   ├── db.js                     # Konfigurasi MySQL connection pool & health check
│   └── cloudinary.js             # Konfigurasi Cloudinary SDK v2
│
├── controllers/
│   ├── auth.controller.js        # Controller login, register, dan cek profil token
│   ├── product.controller.js     # Controller CRUD katalog produk dan upload foto
│   ├── category.controller.js    # Controller CRUD kategori menu makanan/minuman
│   ├── order.controller.js       # Controller checkout transaksi ACID dan riwayat pesanan
│   ├── user.controller.js        # Controller daftar pengguna untuk Admin
│   └── profile.controller.js     # Controller manajemen profil dan ganti foto profil
│
├── middleware/
│   ├── auth.middleware.js        # Verifikasi JWT Bearer token
│   ├── role.middleware.js        # RBAC: Memeriksa hak akses (admin vs customer)
│   ├── upload.middleware.js      # Multer memory storage & filter gambar (JPG, PNG, WebP < 5MB)
│   ├── validation.middleware.js  # Ekstraktor error dari express-validator
│   └── error.middleware.js       # Global centralized error handler & 404 handler
│
├── models/
│   ├── user.model.js             # Query database untuk entitas users
│   ├── product.model.js          # Query database untuk entitas products
│   ├── category.model.js         # Query database untuk entitas categories
│   ├── order.model.js            # Query database untuk entitas orders & transaksi
│   └── orderDetail.model.js      # Query database untuk entitas order_details
│
├── routes/
│   ├── auth.routes.js            # Routing endpoint /api/auth
│   ├── product.routes.js         # Routing endpoint /api/products
│   ├── category.routes.js        # Routing endpoint /api/categories
│   ├── order.routes.js           # Routing endpoint /api/orders
│   ├── user.routes.js            # Routing endpoint /api/users
│   └── profile.routes.js         # Routing endpoint /api/profile
│
├── utils/
│   ├── response.js               # Helper standarisasi format response JSON (sukses/gagal)
│   ├── generateToken.js          # Helper pembuatan dan verifikasi JWT token
│   └── uploadToCloudinary.js     # Helper upload buffer ke Cloudinary & destroy asset
│
├── database/
│   ├── db_foodiehub.sql          # DDL Skema tabel basis data MySQL (atau db_matche.sql)
│   ├── db_matche.sql             # Duplikat skema kompatibilitas sesuai instruksi soal
│   ├── seed.sql                  # Data awal pengujian (Admin, Customer, Kategori, Produk)
│   └── erd.md                    # Dokumentasi lengkap ERD & diagram relasi
│
├── test/
│   ├── unit.test.js              # Pengujian unit logic (Token, Bcrypt, Response, Role)
│   └── api.test.js               # Pengujian integrasi API (HTTP Endpoint & Middleware)
│
├── .env                          # Konfigurasi environment lokal (Diabaikan git)
├── .env.example                  # Template variabel environment
├── .gitignore                    # Berkas pengecualian Git
├── package.json                  # Konfigurasi dependensi dan skrip proyek
└── server.js                     # Berkas utama entry-point aplikasi Express
```

---

## 3. SKEMA DATABASE & RELASI

Basis data dirancang untuk menjaga integritas data secara ketat:
1. **`users`**: Menyimpan kredensial otentikasi. Role dibatasi secara ketat hanya `'admin'` dan `'customer'`. Password di-hash menggunakan `bcrypt`.
2. **`categories`**: Menyimpan kategori makanan/minuman. Dilengkapi proteksi penghapusan (`ON DELETE RESTRICT`) agar kategori yang masih memiliki produk tidak dapat terhapus secara tidak sengaja.
3. **`products`**: Menyimpan katalog menu makanan/minuman dengan harga bertipe `DECIMAL(12, 2)`.
4. **`orders`**: Menyimpan header transaksi pesanan, nomor invoice unik, metode pembayaran (`bank_transfer`, `e_wallet`, `qris`), dan status pesanan (`pending`, `processing`, `ready`, `completed`, `cancelled`).
5. **`order_details`**: Menggunakan teknik **Snapshotting**. Menyimpan salinan `product_name` dan `price` saat transaksi berlangsung agar riwayat belanja pelanggan tetap akurat meskipun produk asli diubah/dihapus di masa mendatang.

*Detail lengkap diagram dan relasi dapat dilihat pada berkus:* [database/erd.md](file:///c:/Users/razzan/OneDrive/Documents/foodie-hub backend/database/erd.md).

---

## 4. AKUN PENGUJIAN (TESTING ACCOUNTS)

Database telah disiapkan dengan data bawaan pada file `database/seed.sql`:

| Role | Email | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@foodie.com` | `admin123` | Memiliki akses penuh CRUD Produk, Kategori, Status Order, dan Daftar User. |
| **CUSTOMER** | `customer@foodie.com` | `customer123` | Pelanggan biasa untuk pengujian checkout order dan profil. |
| **CUSTOMER 2**| `budi@foodie.com` | `customer123` | Pelanggan tambahan untuk pengujian isolasi riwayat pesanan pelanggan. |

> [!WARNING]
> Akun di atas hanya diperuntukkan untuk keperluan uji coba dan evaluasi Uji Level. Selalu ganti password sebelum merilis ke lingkungan produksi!

---

## 5. INSTALASI DAN KONFIGURASI LOKAL

### Langkah 1: Clone atau Buka Folder Proyek
Pastikan Node.js (v18+) dan MySQL (melalui XAMPP / Laragon / MySQL Service) telah aktif di komputer Anda.

### Langkah 2: Install Dependensi
Buka terminal pada direktori proyek backend ini, kemudian jalankan:
```bash
npm install
```

### Langkah 3: Import Database MySQL
1. Buka **phpMyAdmin** (`http://localhost/phpmyadmin`) atau **MySQL Workbench**.
2. Buat database baru bernama `db_foodiehub` (atau biarkan script SQL membuatnya secara otomatis).
3. Import file:
   - Pertama: `database/db_foodiehub.sql` (Membuat struktur 5 tabel dan relasinya).
   - Kedua: `database/seed.sql` (Mengisi data akun admin, customer, kategori, menu produk, dan contoh pesanan).

### Langkah 4: Konfigurasi File `.env`
Salin template `.env.example` menjadi `.env` (atau edit file `.env` yang sudah tersedia):
```bash
cp .env.example .env
```
Isi konfigurasi sesuai setup lokal komputer Anda:
```env
PORT=3000
NODE_ENV=development

# Konfigurasi MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=db_foodiehub

# Kunci Rahasia JWT
JWT_SECRET=foodie_hub_super_secret_jwt_key_2026
JWT_EXPIRES_IN=1d

# Kredensial Cloudinary (Opsional saat lokal, lihat panduan Bagian 6)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Langkah 5: Menjalankan Server
- Mode Pengembangan (dengan auto-reload Nodemon):
  ```bash
  npm run dev
  ```
- Mode Standar / Produksi:
  ```bash
  npm start
  ```
Server akan aktif di: `http://localhost:3000`

---

## 6. KONFIGURASI CLOUDINARY

Aplikasi menggunakan Cloudinary untuk menyimpan foto profil pengguna dan gambar produk kuliner.

### Cara Mendapatkan Kredensial:
1. Buat akun gratis di [Cloudinary](https://cloudinary.com/).
2. Masuk ke **Dashboard Console**.
3. Temukan parameter berikut pada bagian **Product Environment**:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
4. Masukkan ke dalam file `.env`:
   ```env
   CLOUDINARY_CLOUD_NAME=nama_cloud_anda
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz_123
   ```

Folder penyimpanan Cloudinary yang digunakan secara terisolasi:
- `foodiehub/profiles` : Untuk foto profil pengguna.
- `foodiehub/products` : Untuk foto menu makanan/minuman.

> [!NOTE]
> Jika kredensial Cloudinary belum diisi, endpoint teks (login, register tanpa foto, checkout pesanan, CRUD kategori) tetap dapat berjalan normal. Sistem akan memberikan pesan peringatan yang ramah jika endpoint upload foto dipanggil tanpa konfigurasi Cloudinary.

---

## 7. DOKUMENTASI LENGKAP ENDPOINT API

Base URL: `http://localhost:3000/api`

### A. Autentikasi (`/api/auth`)

#### 1. Registrasi Akun Customer
- **Method**: `POST`
- **Endpoint**: `/api/auth/register`
- **Akses**: Publik
- **Format Data**: `multipart/form-data` (jika upload foto) atau `application/json`
- **Request Body**:
  | Field | Tipe | Wajib | Keterangan |
  | :--- | :--- | :--- | :--- |
  | `name` | String | Ya | Minimal 2 karakter |
  | `email` | String | Ya | Format email valid, belum terdaftar |
  | `password` | String | Ya | Minimal 6 karakter |
  | `confirm_password` | String | Ya | Harus sama dengan password |
  | `photo` | File | Tidak | Format JPG/PNG/WebP, max 5MB |
- **Contoh Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Registrasi berhasil",
    "data": {
      "user": {
        "id": 4,
        "name": "Rina Melati",
        "email": "rina@example.com",
        "role": "customer",
        "photo_url": null,
        "photo_public_id": null,
        "created_at": "2026-11-23T08:00:00.000Z",
        "updated_at": "2026-11-23T08:00:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

#### 2. Login Pengguna
- **Method**: `POST`
- **Endpoint**: `/api/auth/login`
- **Akses**: Publik
- **Format Data**: `application/json`
- **Request Body**:
  ```json
  {
    "email": "admin@foodie.com",
    "password": "admin123"
  }
  ```
- **Contoh Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Login berhasil",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Administrator Foodie Hub",
        "email": "admin@foodie.com",
        "role": "admin",
        "photo_url": "https://res.cloudinary.com/..."
      }
    }
  }
  ```

#### 3. Cek Profil Pengguna dari Token
- **Method**: `GET`
- **Endpoint**: `/api/auth/me`
- **Akses**: Authenticated (`Bearer <token>`)
- **Contoh Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Data profil berhasil diambil",
    "data": {
      "user": {
        "id": 1,
        "name": "Administrator Foodie Hub",
        "email": "admin@foodie.com",
        "role": "admin",
        "photo_url": "https://res.cloudinary.com/..."
      }
    }
  }
  ```

---

### B. Kategori Makanan & Minuman (`/api/categories`)

| Method | Endpoint | Hak Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Publik / Semua User | Mengambil seluruh daftar kategori |
| `GET` | `/api/categories/:id` | Publik / Semua User | Mengambil detail satu kategori |
| `POST` | `/api/categories` | **Admin Only** | Menambahkan kategori baru |
| `PUT` | `/api/categories/:id` | **Admin Only** | Mengubah nama atau deskripsi kategori |
| `DELETE`| `/api/categories/:id` | **Admin Only** | Menghapus kategori (dilindungi jika masih ada produk) |

- **Body POST / PUT**:
  ```json
  {
    "name": "Aneka Jus Segar",
    "description": "Jus buah segar pilihan tanpa pemanis buatan"
  }
  ```

---

### C. Katalog Produk Kuliner (`/api/products`)

| Method | Endpoint | Hak Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Publik / Semua User | Menampilkan katalog produk (Query: `?search=kopi&category_id=2`) |
| `GET` | `/api/products/:id` | Publik / Semua User | Menampilkan detail produk lengkap |
| `POST` | `/api/products` | **Admin Only** | Menambah menu baru (Upload foto via field `image`) |
| `PUT` | `/api/products/:id` | **Admin Only** | Mengedit produk (Dapat menyertakan gambar baru pada `image`) |
| `DELETE`| `/api/products/:id` | **Admin Only** | Menghapus produk (Dilindungi jika ada pada riwayat pesanan) |

- **Body POST (`multipart/form-data`)**:
  - `name`: "Nasi Bakar Cakalang"
  - `category_id`: 1
  - `price`: 28000
  - `description`: "Nasi bakar harum daun pisang dengan isian cakalang pedas"
  - `image`: *(File Gambar opsional)*

---

### D. Manajemen Pesanan & Transaksi (`/api/orders`)

| Method | Endpoint | Hak Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | **Customer** | Checkout pesanan baru dengan transaksi database ACID |
| `GET` | `/api/orders/my` | **Customer** | Melihat riwayat pesanan milik diri sendiri |
| `GET` | `/api/orders` | **Admin Only** | Melihat semua pesanan dari seluruh pelanggan |
| `GET` | `/api/orders/:id` | **Customer (Miliknya) / Admin (Semua)** | Melihat rincian faktur & item pesanan |
| `PATCH`| `/api/orders/:id/status`| **Admin Only** | Mengubah status pemrosesan pesanan atau pembayaran |

#### Contoh Body Checkout Pesanan (`POST /api/orders`):
```json
{
  "payment_method": "qris",
  "shipping_address": "Jl. Kamboja No. 7, RT 03/01, Beji, Depok",
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    },
    {
      "product_id": 4,
      "quantity": 1
    }
  ]
}
```
*Catatan Keamanan: Total harga dihitung langsung oleh database backend berdasarkan harga produk resmi, sehingga kebal terhadap manipulasi nominal harga dari sisi klien.*

#### Contoh Body Ubah Status (`PATCH /api/orders/:id/status`):
```json
{
  "order_status": "completed",
  "payment_status": "paid"
}
```
Pilihan `order_status`: `'pending'`, `'processing'`, `'ready'`, `'completed'`, `'cancelled'`.
Pilihan `payment_status`: `'unpaid'`, `'paid'`.

---

### E. Profil & Pengguna (`/api/profile` & `/api/users`)

| Method | Endpoint | Hak Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/profile` | Authenticated | Melihat profil akun sendiri (tanpa password) |
| `PUT` | `/api/profile` | Authenticated | Mengubah nama akun dan opsi ganti password |
| `PUT` | `/api/profile/photo`| Authenticated | Mengganti foto profil (Upload file pada field `photo`) |
| `GET` | `/api/users` | **Admin Only** | Melihat daftar semua pengguna terdaftar |

---

## 8. PANDUAN INTEGRASI DENGAN FLUTTER

Aplikasi mobile Flutter dapat langsung berkomunikasi dengan REST API ini menggunakan package standar `http` atau `dio`.

### A. Penentuan Base URL yang Benar
Jangan pernah menggunakan `http://localhost:3000` pada perangkat Android fisik!

| Lingkungan Target Flutter | Konfigurasi Base URL |
| :--- | :--- |
| **Android Emulator (AVD)** | `http://10.0.2.2:3000/api` |
| **iOS Simulator** | `http://localhost:3000/api` |
| **Flutter Web Browser** | `http://localhost:3000/api` |
| **HP Android Fisik (USB Debugging / WiFi)** | `http://<IP_KOMPUTER_ANDA>:3000/api`<br>*(Cth: `http://192.168.1.15:3000/api`)* |

> [!TIP]
> Untuk mengetahui IP komputer lokal Anda di Windows, jalankan perintah `ipconfig` di Command Prompt, dan cari nilai **IPv4 Address** (misalnya `192.168.1.10`). Pastikan smartphone dan laptop terhubung pada jaringan Wi-Fi yang sama.

### B. Menyimpan & Mengirimkan JWT Token
Setelah sukses login (`/api/auth/login`), simpan token ke dalam penyimpanan lokal Flutter (cth: `flutter_secure_storage` atau `shared_preferences`).
Pada setiap request berikutnya ke endpoint yang memerlukan autentikasi, sertakan header:
```http
Authorization: Bearer <TOKEN_JWT_DISINI>
Content-Type: application/json
```

### C. Contoh Integrasi Upload Foto Produk (Flutter Multipart)
```dart
import 'package:http/http.dart' as http;

Future<void> uploadProductWithImage({
  required String token,
  required String name,
  required int categoryId,
  required double price,
  required String description,
  String? imagePath,
}) async {
  final uri = Uri.parse('http://10.0.2.2:3000/api/products');
  final request = http.MultipartRequest('POST', uri);

  request.headers['Authorization'] = 'Bearer $token';
  request.fields['name'] = name;
  request.fields['category_id'] = categoryId.toString();
  request.fields['price'] = price.toString();
  request.fields['description'] = description;

  if (imagePath != null) {
    request.files.add(await http.MultipartFile.fromPath('image', imagePath));
  }

  final streamedResponse = await request.send();
  final response = await http.Response.fromStream(streamedResponse);
  print(response.body);
}
```

---

## 9. FORMAT STANDAR RESPONSE JSON

Semua endpoint memberikan respon seragam dan konsisten.

### Format Berhasil:
```json
{
  "success": true,
  "message": "Operasi berhasil dilakukan",
  "data": { ... }
}
```

### Format Gagal / Error Validasi:
```json
{
  "success": false,
  "message": "Validasi input gagal. Silakan periksa kembali data Anda.",
  "errors": [
    {
      "field": "email",
      "message": "Format email tidak valid"
    }
  ]
}
```

### Standar HTTP Status Codes:
- `200 OK`: Permintaan berhasil.
- `201 Created`: Data baru berhasil dibuat (register, order, produk).
- `400 Bad Request`: Parameter atau input bisnis tidak sesuai.
- `401 Unauthorized`: Token tidak ada, tidak valid, atau kedaluwarsa.
- `403 Forbidden`: Role pengguna tidak memiliki hak akses (cth: customer mencoba endpoint admin).
- `404 Not Found`: Data atau rute URL tidak ditemukan.
- `409 Conflict`: Data unik sudah terdaftar (email atau nama duplikat).
- `422 Unprocessable Entity`: Input gagal melewati aturan validasi.
- `500 Internal Server Error`: Kesalahan sistem internal tak terduga.

---

## 10. PENGUJIAN OTOMATIS (AUTOMATED TESTING)

Proyek ini telah dilengkapi dengan unit test dan integration test menyeluruh untuk memastikan semua controller, model, validator, middleware otorisasi, dan format response berjalan 100%:

Untuk menjalankan unit test:
```bash
npm test
```

Untuk menjalankan integration test:
```bash
npm run test:integration
```

Hasil pengujian mencakup:
- [x] Generator dan Verifikasi JWT Token
- [x] Hashing password `bcryptjs`
- [x] Konsistensi format helper response (200, 201, 422, 500)
- [x] Otorisasi role: Customer mutlak diblokir (403 Forbidden) dari endpoint Admin
- [x] Penolakan akses endpoint privat tanpa Bearer token (401 Unauthorized)
- [x] Validasi input register, login, produk, dan checkout order (422 Unprocessable Entity)
- [x] Perhitungan transaksi subtotal dan total harga pemesanan

---

*Selamat menggunakan Backend Foodie - Hub. Dibuat dengan standar industri untuk Uji Level RPL SMK Taruna Bhakti 2026/2027.*
