-- ===================================================
-- SEED DATA: FOODIE-HUB
-- Data Awal Pengujian Sistem & Evaluasi Uji Level RPL
-- ===================================================

USE `db_foodiehub`;

-- ---------------------------------------------------
-- 1. Hapus data lama dengan memperhatikan integritas FK
-- ---------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `order_details`;
TRUNCATE TABLE `orders`;
TRUNCATE TABLE `products`;
TRUNCATE TABLE `categories`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------
-- 2. Seed Users
-- Password:
-- admin@foodie.com    -> admin123
-- customer@foodie.com -> customer123
-- budi@foodie.com     -> customer123
-- (Hash menggunakan bcryptjs 10 rounds)
-- ---------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `photo_url`, `photo_public_id`, `created_at`, `updated_at`) VALUES
(1, 'Administrator Foodie Hub', 'admin@foodie.com', '$2a$10$KtMuTEtrY7ZEXdtIum6pL.xhtS9OXuaZtePecBuQVGHBWGkc0yTfK', 'admin', 'https://res.cloudinary.com/demo/image/upload/v1/foodiehub/profiles/admin_default.jpg', NULL, NOW(), NOW()),
(2, 'Ahmad Customer', 'customer@foodie.com', '$2a$10$XG1vnwgTnc07dMmPrVvALeQ1IoO9lz5USKU/W0xXYyIxY3ObDx5Ca', 'customer', 'https://res.cloudinary.com/demo/image/upload/v1/foodiehub/profiles/user_default.jpg', NULL, NOW(), NOW()),
(3, 'Budi Santoso', 'budi@foodie.com', '$2a$10$XG1vnwgTnc07dMmPrVvALeQ1IoO9lz5USKU/W0xXYyIxY3ObDx5Ca', 'customer', NULL, NULL, NOW(), NOW());

-- ---------------------------------------------------
-- 3. Seed Categories
-- ---------------------------------------------------
INSERT INTO `categories` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'Makanan Utama', 'Aneka olahan hidangan berat lezat khas Nusantara yang mengenyangkan.', NOW(), NOW()),
(2, 'Minuman Segar', 'Minuman pelepas dahaga dari aneka teh, kopi, hingga olahan susu dingin.', NOW(), NOW()),
(3, 'Camilan & Snack', 'Makanan ringan gurih dan renyah cocok dinikmati kapan saja.', NOW(), NOW()),
(4, 'Dessert & Manisan', 'Aneka hidangan penutup manis untuk menyempurnakan santapan Anda.', NOW(), NOW());

-- ---------------------------------------------------
-- 4. Seed Products
-- ---------------------------------------------------
INSERT INTO `products` (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `image_public_id`, `created_at`, `updated_at`) VALUES
(1, 1, 'Nasi Goreng Spesial Foodie', 'Nasi goreng harum rempah istimewa dengan suwiran ayam, telur mata sapi, acar, dan kerupuk renyah.', 25000.00, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(2, 1, 'Ayam Geprek Sambal Korek', 'Ayam goreng tepung super crispy dengan ulekan cabai rawit pedas nagih dan nasi hangat.', 22000.00, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(3, 1, 'Mie Goreng Jawa Komplit', 'Mie telur kenyal dimasak bumbu tradisional dengan sayuran segar, bakso, dan suwiran ayam.', 20000.00, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(4, 2, 'Es Kopi Susu Gula Aren', 'Perpaduan espresso arabika pilihan, susu creamy segar, dan manis alami sirup aren murni.', 18000.00, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(5, 2, 'Matcha Latte Dingin', 'Bubuk matcha impor jepang dipadukan susu dingin lembut yang menyegarkan.', 20000.00, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(6, 2, 'Es Teh Manis Jasmine', 'Seduhan teh melati wangi pilihan dengan gula tebu asli dan es batu melimpah.', 6000.00, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(7, 3, 'Kentang Goreng Crispy', 'Potongan kentang pilihan digoreng garing keemasan dengan taburan bumbu gurih BBQ.', 15000.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(8, 3, 'Cireng Crispy Bumbu Rujak', 'Cireng renyah di luar kenyal di dalam disajikan bersama sambal rujak asam manis pedas.', 14000.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW()),
(9, 4, 'Pisang Bakar Cokelat Keju', 'Pisang kepok panggang beraroma wangi dengan taburan keju cheddar parut dan susu cokelat kental manis.', 16000.00, 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=80', NULL, NOW(), NOW());

-- ---------------------------------------------------
-- 5. Seed Orders (Sample riwayat transaksi)
-- ---------------------------------------------------
INSERT INTO `orders` (`id`, `user_id`, `order_number`, `total_price`, `payment_method`, `payment_status`, `order_status`, `shipping_address`, `created_at`, `updated_at`) VALUES
(1, 2, 'ORD-20261123-0001', 43000.00, 'qris', 'paid', 'completed', 'Jl. Taruna Bhakti No. 12, Curug, Depok', NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY),
(2, 2, 'ORD-20261123-0002', 38000.00, 'bank_transfer', 'unpaid', 'pending', 'Jl. Pekapuran Raya No. 45, RT 02/05, Cimanggis, Depok', NOW(), NOW());

-- ---------------------------------------------------
-- 6. Seed Order Details (Snapshotting data)
-- ---------------------------------------------------
INSERT INTO `order_details` (`id`, `order_id`, `product_id`, `product_name`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 1, 'Nasi Goreng Spesial Foodie', 25000.00, 1, 25000.00),
(2, 1, 4, 'Es Kopi Susu Gula Aren', 18000.00, 1, 18000.00),
(3, 2, 2, 'Ayam Geprek Sambal Korek', 22000.00, 1, 22000.00),
(4, 2, 9, 'Pisang Bakar Cokelat Keju', 16000.00, 1, 16000.00);
