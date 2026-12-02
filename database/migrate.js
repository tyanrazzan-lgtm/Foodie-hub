import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  console.log('Target host:', process.env.DB_HOST);
  console.log('Database:', process.env.DB_NAME);

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    ssl: process.env.DB_HOST?.includes('aivencloud.com') ? { rejectUnauthorized: false } : undefined,
  });

  const tables = [
    {
      name: 'users',
      sql: `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
        photo_url VARCHAR(255) NULL,
        photo_public_id VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_users_email (email),
        INDEX idx_users_role (role)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    },
    {
      name: 'categories',
      sql: `CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_categories_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    },
    {
      name: 'products',
      sql: `CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_id INT NOT NULL,
        name VARCHAR(150) NOT NULL,
        description TEXT NULL,
        price DECIMAL(12, 2) NOT NULL,
        image_url VARCHAR(255) NULL,
        image_public_id VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_products_category_id (category_id),
        INDEX idx_products_name (name),
        CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id) ON UPDATE CASCADE ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    },
    {
      name: 'orders',
      sql: `CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        order_number VARCHAR(50) NOT NULL UNIQUE,
        total_price DECIMAL(12, 2) NOT NULL,
        payment_method ENUM('bank_transfer', 'e_wallet', 'qris') NOT NULL,
        payment_status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
        order_status ENUM('pending', 'processing', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
        shipping_address TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_orders_user_id (user_id),
        INDEX idx_orders_order_number (order_number),
        INDEX idx_orders_order_status (order_status),
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    },
    {
      name: 'order_details',
      sql: `CREATE TABLE IF NOT EXISTS order_details (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NULL,
        product_name VARCHAR(150) NOT NULL,
        price DECIMAL(12, 2) NOT NULL,
        quantity INT NOT NULL,
        subtotal DECIMAL(12, 2) NOT NULL,
        INDEX idx_order_details_order_id (order_id),
        INDEX idx_order_details_product_id (product_id),
        CONSTRAINT fk_order_details_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_order_details_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    },
  ];

  for (const t of tables) {
    try {
      await connection.query(t.sql);
      console.log(`✅ Table [${t.name}] berhasil dibuat.`);
    } catch (e) {
      console.error(`❌ Table [${t.name}] gagal:`, e.message);
    }
  }

  // Seed sample data
  try {
    console.log('Menjalankan seed akun pengujian & menu...');
    await connection.query(`
      INSERT IGNORE INTO users (id, name, email, password, role, photo_url, photo_public_id, created_at, updated_at) VALUES
      (1, 'Administrator Foodie Hub', 'admin@foodie.com', '$2a$10$KtMuTEtrY7ZEXdtIum6pL.xhtS9OXuaZtePecBuQVGHBWGkc0yTfK', 'admin', 'https://res.cloudinary.com/demo/image/upload/v1/foodiehub/profiles/admin_default.jpg', NULL, NOW(), NOW()),
      (2, 'Ahmad Customer', 'customer@foodie.com', '$2a$10$XG1vnwgTnc07dMmPrVvALeQ1IoO9lz5USKU/W0xXYyIxY3ObDx5Ca', 'customer', 'https://res.cloudinary.com/demo/image/upload/v1/foodiehub/profiles/user_default.jpg', NULL, NOW(), NOW()),
      (3, 'Budi Santoso', 'budi@foodie.com', '$2a$10$XG1vnwgTnc07dMmPrVvALeQ1IoO9lz5USKU/W0xXYyIxY3ObDx5Ca', 'customer', NULL, NULL, NOW(), NOW());
    `);

    await connection.query(`
      INSERT IGNORE INTO categories (id, name, description, created_at, updated_at) VALUES
      (1, 'Makanan Utama', 'Aneka olahan hidangan berat lezat khas Nusantara yang mengenyangkan.', NOW(), NOW()),
      (2, 'Minuman Segar', 'Minuman pelepas dahaga dari aneka teh, kopi, hingga olahan susu dingin.', NOW(), NOW()),
      (3, 'Camilan & Snack', 'Makanan ringan gurih dan renyah cocok dinikmati kapan saja.', NOW(), NOW()),
      (4, 'Dessert & Manisan', 'Aneka hidangan penutup manis untuk menyempurnakan santapan Anda.', NOW(), NOW());
    `);

    await connection.query(`
      INSERT IGNORE INTO products (id, category_id, name, description, price, image_url, image_public_id, created_at, updated_at) VALUES
      (1, 1, 'Nasi Goreng Spesial Foodie', 'Nasi goreng harum rempah istimewa dengan suwiran ayam, telur mata sapi, acar, dan kerupuk renyah.', 25000.00, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (2, 1, 'Ayam Geprek Sambal Korek', 'Ayam goreng tepung super crispy dengan ulekan cabai rawit pedas nagih dan nasi hangat.', 22000.00, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (3, 1, 'Mie Goreng Jawa Komplit', 'Mie telur kenyal dimasak bumbu tradisional dengan sayuran segar, bakso, dan suwiran ayam.', 20000.00, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (4, 2, 'Es Kopi Susu Gula Aren', 'Perpaduan espresso arabika pilihan, susu creamy segar, dan manis alami sirup aren murni.', 18000.00, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (5, 2, 'Matcha Latte Dingin', 'Bubuk matcha impor jepang dipadukan susu dingin lembut yang menyegarkan.', 20000.00, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (6, 2, 'Es Teh Manis Jasmine', 'Seduhan teh melati wangi pilihan dengan gula tebu asli dan es batu melimpah.', 6000.00, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (7, 3, 'Kentang Goreng Crispy', 'Potongan kentang pilihan digoreng garing keemasan dengan taburan bumbu gurih BBQ.', 15000.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (8, 3, 'Cireng Crispy Bumbu Rujak', 'Cireng renyah di luar kenyal di dalam disajikan bersama sambal rujak asam manis pedas.', 14000.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
      (9, 4, 'Pisang Bakar Cokelat Keju', 'Pisang kepok panggang beraroma wangi dengan taburan keju cheddar parut dan susu cokelat kental manis.', 16000.00, 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW());
    `);

    console.log('✅ Seed berhasil dijalankan!');
  } catch (seedErr) {
    console.error('Seed error:', seedErr.message);
  }

  const [tList] = await connection.query('SHOW TABLES;');
  console.log('Daftar tabel:', tList);

  await connection.end();
}

run();
