# Entity Relationship Diagram (ERD) - Foodie - Hub Database

Dokumentasi rancangan basis data relasional untuk sistem backend **Foodie - Hub** (UMKM Food Application) - Proyek Uji Level Kompetensi Keahlian Rekayasa Perangkat Lunak (RPL) SMK Taruna Bhakti TP 2026/2027.

Nama Database: `db_foodiehub` (didukung juga sebagai `db_matche`)

---

## 1. Visualisasi Diagram ERD (Mermaid)

```mermaid
erDiagram
    users ||--o{ orders : "places (1:N)"
    categories ||--o{ products : "contains (1:N)"
    orders ||--|{ order_details : "includes (1:N)"
    products ||--o{ order_details : "referenced_in (1:N)"

    users {
        int id PK "AUTO_INCREMENT"
        varchar(100) name "NOT NULL"
        varchar(100) email "NOT NULL, UNIQUE"
        varchar(255) password "NOT NULL (Bcrypt Hash)"
        enum role "admin, customer (DEFAULT: customer)"
        varchar(255) photo_url "NULL"
        varchar(255) photo_public_id "NULL"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "DEFAULT CURRENT_TIMESTAMP ON UPDATE"
    }

    categories {
        int id PK "AUTO_INCREMENT"
        varchar(100) name "NOT NULL"
        text description "NULL"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "DEFAULT CURRENT_TIMESTAMP ON UPDATE"
    }

    products {
        int id PK "AUTO_INCREMENT"
        int category_id FK "REFERENCES categories(id)"
        varchar(150) name "NOT NULL"
        text description "NULL"
        decimal(12_2) price "NOT NULL"
        varchar(255) image_url "NULL"
        varchar(255) image_public_id "NULL"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "DEFAULT CURRENT_TIMESTAMP ON UPDATE"
    }

    orders {
        int id PK "AUTO_INCREMENT"
        int user_id FK "REFERENCES users(id)"
        varchar(50) order_number "NOT NULL, UNIQUE"
        decimal(12_2) total_price "NOT NULL"
        enum payment_method "bank_transfer, e_wallet, qris"
        enum payment_status "unpaid, paid (DEFAULT: unpaid)"
        enum order_status "pending, processing, ready, completed, cancelled"
        text shipping_address "NOT NULL"
        timestamp created_at "DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "DEFAULT CURRENT_TIMESTAMP ON UPDATE"
    }

    order_details {
        int id PK "AUTO_INCREMENT"
        int order_id FK "REFERENCES orders(id) ON DELETE CASCADE"
        int product_id FK "REFERENCES products(id) ON DELETE RESTRICT"
        varchar(150) product_name "NOT NULL (Snapshot)"
        decimal(12_2) price "NOT NULL (Snapshot)"
        int quantity "NOT NULL"
        decimal(12_2) subtotal "NOT NULL"
    }
```

---

## 2. Rincian Entitas dan Atribut

### A. Tabel `users`
Menyimpan data otentikasi dan profil pengguna aplikasi (Admin & Customer).
- **id** (`INT`, PK, Auto Increment): ID unik pengguna.
- **name** (`VARCHAR(100)`, Not Null): Nama lengkap pengguna.
- **email** (`VARCHAR(100)`, Not Null, Unique): Email unik untuk login.
- **password** (`VARCHAR(255)`, Not Null): Hash password menggunakan algoritma bcrypt.
- **role** (`ENUM('admin', 'customer')`, Not Null, Default `'customer'`): Peran otorisasi pengguna.
- **photo_url** (`VARCHAR(255)`, Nullable): URL foto profil di Cloudinary.
- **photo_public_id** (`VARCHAR(255)`, Nullable): Public ID Cloudinary untuk penghapusan/pembaruan gambar.
- **created_at** (`TIMESTAMP`): Waktu pendaftaran akun.
- **updated_at** (`TIMESTAMP`): Waktu pembaruan akun terakhir.

### B. Tabel `categories`
Menyimpan pengelompokan menu makanan dan minuman UMKM.
- **id** (`INT`, PK, Auto Increment): ID unik kategori.
- **name** (`VARCHAR(100)`, Not Null): Nama kategori (cth: Makanan Utama, Minuman Segar, Camilan).
- **description** (`TEXT`, Nullable): Deskripsi kategori.
- **created_at** (`TIMESTAMP`): Waktu pembuatan data.
- **updated_at** (`TIMESTAMP`): Waktu modifikasi data.

### C. Tabel `products`
Menyimpan daftar item menu makanan/minuman yang dijual.
- **id** (`INT`, PK, Auto Increment): ID unik produk.
- **category_id** (`INT`, Not Null, FK): Relasi ke tabel `categories(id)`.
- **name** (`VARCHAR(150)`, Not Null): Nama makanan/minuman.
- **description** (`TEXT`, Nullable): Keterangan/komposisi/detail menu.
- **price** (`DECIMAL(12, 2)`, Not Null): Harga satuan produk.
- **image_url** (`VARCHAR(255)`, Nullable): URL gambar di Cloudinary.
- **image_public_id** (`VARCHAR(255)`, Nullable): Public ID Cloudinary aset produk.
- **created_at** (`TIMESTAMP`): Waktu penambahan produk.
- **updated_at** (`TIMESTAMP`): Waktu update data produk.

### D. Tabel `orders`
Menyimpan data pesanan (header transaksi belanja) yang dilakukan pelanggan.
- **id** (`INT`, PK, Auto Increment): ID unik pesanan.
- **user_id** (`INT`, Not Null, FK): Relasi ke pemesan pada tabel `users(id)`.
- **order_number** (`VARCHAR(50)`, Not Null, Unique): Kode unik pesanan (cth: `ORD-20261123-A1B2C`).
- **total_price** (`DECIMAL(12, 2)`, Not Null): Total tagihan yang dihitung otomatis oleh server backend.
- **payment_method** (`ENUM('bank_transfer', 'e_wallet', 'qris')`, Not Null): Metode pembayaran.
- **payment_status** (`ENUM('unpaid', 'paid')`, Not Null, Default `'unpaid'`): Status pelunasan.
- **order_status** (`ENUM('pending', 'processing', 'ready', 'completed', 'cancelled')`, Not Null, Default `'pending'`): Status proses pesanan.
- **shipping_address** (`TEXT`, Not Null): Alamat tujuan pengantaran atau instruksi pengambilan.
- **created_at** (`TIMESTAMP`): Waktu pesanan dibuat.
- **updated_at** (`TIMESTAMP`): Waktu pembaruan status pesanan.

### E. Tabel `order_details`
Menyimpan item rincian pesanan dengan teknik **Snapshotting**.
- **id** (`INT`, PK, Auto Increment): ID unik rincian item pesanan.
- **order_id** (`INT`, Not Null, FK): Relasi ke tabel `orders(id)`.
- **product_id** (`INT`, Nullable, FK): Relasi ke tabel `products(id)`.
- **product_name** (`VARCHAR(150)`, Not Null): Snapshot nama produk saat dipesan.
- **price** (`DECIMAL(12, 2)`, Not Null): Snapshot harga produk saat dipesan.
- **quantity** (`INT`, Not Null): Jumlah porsi/unit item yang dipesan.
- **subtotal** (`DECIMAL(12, 2)`, Not Null): Hasil perkalian `price * quantity`.

---

## 3. Relasi Antar Tabel dan Integritas Referensial (Referential Integrity)

| Tabel Asal | Foreign Key | Tabel Tujuan | On Delete | On Update | Alasan Arsitektur |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `products` | `category_id` | `categories(id)` | **RESTRICT** | **CASCADE** | Mencegah kategori terhapus jika masih ada produk di dalamnya, menjaga integritas katalog. |
| `orders` | `user_id` | `users(id)` | **RESTRICT** | **CASCADE** | Menjaga riwayat transaksi pesanan agar tidak hilang jika akun pengguna diproses. |
| `order_details` | `order_id` | `orders(id)` | **CASCADE** | **CASCADE** | Jika header pesanan dihapus, rincian pesanan otomatis ikut terhapus secara konsisten. |
| `order_details` | `product_id` | `products(id)` | **RESTRICT** | **CASCADE** | Melindungi integritas data riwayat belanja; riwayat pesanan memiliki snapshot `product_name` & `price`. |

---

## 4. Keunggulan Arsitektur Data
1. **Keamanan Transaksi Finansial**: Menggunakan tipe data `DECIMAL(12, 2)` pada nominal mata uang untuk menghindari *floating-point arithmetic rounding errors*.
2. **Data Snapshotting**: Menyimpan salinan nama dan harga pada `order_details` memastikan riwayat transaksi pelanggan di masa lampau tidak berubah meskipun admin mengubah harga atau nama produk di katalog di kemudian hari.
3. **Database Transaction**: Proses checkout menggunakan blok transaksi (`BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`) untuk menjamin sifat **ACID** (*Atomicity, Consistency, Isolation, Durability*).
