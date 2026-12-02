-- ===================================================
-- DATABASE SCHEMA: FOODIE-HUB (db_matche / db_foodiehub)
-- Proyek Uji Level Kompetensi Keahlian RPL SMK Taruna Bhakti
-- Tahun Pelajaran 2026/2027
-- ===================================================

CREATE DATABASE IF NOT EXISTS `db_foodiehub` 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `db_foodiehub`;

-- ---------------------------------------------------
-- 1. Table: users
-- Role: admin, customer
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
  `photo_url` VARCHAR(255) NULL,
  `photo_public_id` VARCHAR(255) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 2. Table: categories
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_categories_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 3. Table: products
-- Relasi: categories(id) -> ON UPDATE CASCADE ON DELETE RESTRICT
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `image_url` VARCHAR(255) NULL,
  `image_public_id` VARCHAR(255) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_products_category_id` (`category_id`),
  INDEX `idx_products_name` (`name`),
  CONSTRAINT `fk_products_category` 
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) 
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 4. Table: orders
-- Relasi: users(id) -> ON UPDATE CASCADE ON DELETE RESTRICT
-- Status Pesanan: pending, processing, ready, completed, cancelled
-- Metode Pembayaran: bank_transfer, e_wallet, qris
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,
  `total_price` DECIMAL(12, 2) NOT NULL,
  `payment_method` ENUM('bank_transfer', 'e_wallet', 'qris') NOT NULL,
  `payment_status` ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  `order_status` ENUM('pending', 'processing', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `shipping_address` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_orders_user_id` (`user_id`),
  INDEX `idx_orders_order_number` (`order_number`),
  INDEX `idx_orders_order_status` (`order_status`),
  CONSTRAINT `fk_orders_user` 
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) 
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------
-- 5. Table: order_details
-- Snapshot nama dan harga produk saat pemesanan terjadi
-- Relasi: orders(id) -> ON DELETE CASCADE ON UPDATE CASCADE
-- Relasi: products(id) -> ON DELETE RESTRICT ON UPDATE CASCADE
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS `order_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `product_id` INT NULL,
  `product_name` VARCHAR(150) NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `quantity` INT NOT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL,
  INDEX `idx_order_details_order_id` (`order_id`),
  INDEX `idx_order_details_product_id` (`product_id`),
  CONSTRAINT `fk_order_details_order` 
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_details_product` 
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
