CREATE DATABASE IF NOT EXISTS jasa_pindahan_kos_balunijuk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE jasa_pindahan_kos_balunijuk;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  username VARCHAR(40) NOT NULL UNIQUE,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  vehicle_type VARCHAR(60) NOT NULL,
  base_price DECIMAL(12,2) UNSIGNED NOT NULL,
  unit_label VARCHAR(50) NOT NULL DEFAULT 'per perjalanan',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS packages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  price DECIMAL(12,2) UNSIGNED NOT NULL,
  includes_json JSON NOT NULL,
  badge VARCHAR(60) NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS promotions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description VARCHAR(500) NOT NULL,
  promo_code VARCHAR(40) NULL UNIQUE,
  valid_until DATE NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS moving_guides (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  summary VARCHAR(800) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Persiapan',
  read_minutes TINYINT UNSIGNED NOT NULL DEFAULT 3,
  body TEXT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS map_locations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  category ENUM('kost', 'landmark') NOT NULL,
  address VARCHAR(500) NOT NULL,
  plus_code VARCHAR(20) NULL,
  district VARCHAR(100) NULL,
  regency VARCHAR(120) NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  price DECIMAL(12, 2) UNSIGNED NULL,
  amenities_json JSON NULL,
  photo_url VARCHAR(1000) NULL,
  owner_contact VARCHAR(80) NULL,
  label_direction ENUM('top', 'bottom') NOT NULL DEFAULT 'top',
  needs_pin_verification BOOLEAN NOT NULL DEFAULT TRUE,
  geocoding_status ENUM('pending', 'found', 'not_found', 'ambiguous', 'manual_verified') NOT NULL DEFAULT 'pending',
  geocoding_reason VARCHAR(255) NULL,
  geocoding_checked_at TIMESTAMP NULL DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_map_location_coordinates CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR
    (latitude IS NOT NULL AND longitude IS NOT NULL
      AND latitude BETWEEN -90 AND 90
      AND longitude BETWEEN -180 AND 180)
  ),
  INDEX idx_map_locations_category_active (category, is_active),
  INDEX idx_map_locations_region_active (regency, is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_type ENUM('crew', 'package') NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  origin_address VARCHAR(500) NOT NULL,
  destination_address VARCHAR(500) NOT NULL,
  origin_lat DECIMAL(10, 7) NULL,
  origin_lng DECIMAL(10, 7) NULL,
  destination_lat DECIMAL(10, 7) NULL,
  destination_lng DECIMAL(10, 7) NULL,
  distance_km DECIMAL(8, 2) NULL,
  move_date DATE NOT NULL,
  service_id INT UNSIGNED NULL,
  package_id INT UNSIGNED NULL,
  crew_count TINYINT UNSIGNED NULL,
  notes VARCHAR(2000) NULL,
  estimated_total DECIMAL(12,2) UNSIGNED NOT NULL,
  status ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE RESTRICT,
  CONSTRAINT chk_booking_selection CHECK (
    (booking_type = 'crew' AND service_id IS NOT NULL AND package_id IS NULL
      AND crew_count IS NOT NULL AND crew_count BETWEEN 1 AND 10)
    OR
    (booking_type = 'package' AND package_id IS NOT NULL AND service_id IS NULL AND crew_count IS NULL)
  ),
  INDEX idx_bookings_date_status (move_date, status),
  INDEX idx_bookings_phone (phone)
) ENGINE=InnoDB;

INSERT INTO services (id, name, description, vehicle_type, base_price, unit_label, sort_order) VALUES
  (1, 'Pick-up ringkas', 'Pas untuk barang kos esensial dan beberapa kardus.', 'Pick-up', 150000, 'per perjalanan', 1),
  (2, 'Mobil bak tertutup', 'Barang lebih terlindungi, lega untuk pindahan kamar kos.', 'Bak tertutup', 250000, 'per perjalanan', 2),
  (3, 'Armada + kru', 'Bantuan angkut praktis dari kamar sampai tujuan.', 'Bak tertutup + kru', 350000, 'per perjalanan', 3)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO packages (id, name, description, price, includes_json, badge, sort_order) VALUES
  (1, 'Pindah Santai', 'Untuk pindahan sederhana tanpa bikin hari terasa penuh.', 299000,
   JSON_ARRAY('Pick-up untuk barang kos', '2 kru angkut', 'Bantuan susun barang'), 'Favorit', 1),
  (2, 'Pindah Rapi', 'Paket lengkap untuk barang kos yang ingin tertata.', 499000,
   JSON_ARRAY('Mobil bak tertutup', '3 kru angkut', '4 kardus pindahan', 'Bantuan susun barang'), NULL, 2),
  (3, 'Pindah Komplit', 'Dari bungkus sampai beres, tinggal fokus ke tempat baru.', 699000,
   JSON_ARRAY('Mobil bak tertutup', '3 kru angkut', '8 kardus pindahan', 'Bantuan packing dan susun'), NULL, 3)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO promotions (id, title, description, promo_code, valid_until) VALUES
  (1, 'Diskon anak kos Balunijuk', 'Potongan Rp25.000 untuk pemesanan pertama di sekitar Balunijuk.', 'KOSBALUNIJUK', NULL),
  (2, 'Pindah bareng teman', 'Ajak teman pindahan di hari yang sama dan nikmati harga lebih hemat.', 'PINDAHBARENG', NULL)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), promo_code = VALUES(promo_code);

INSERT INTO moving_guides (id, title, summary, category, read_minutes, sort_order) VALUES
  (1, 'Checklist pindahan kos tanpa panik', 'Mulai sortir barang, siapkan kardus, dan tandai barang penting beberapa hari sebelum pindah.', 'Persiapan', 3, 1),
  (2, 'Tips pindahan saat hujan di Balunijuk', 'Lindungi barang elektronik dan dokumen dengan lapisan kedap air, lalu atur waktu angkut lebih awal.', 'Cuaca & rute', 4, 2),
  (3, 'Cara packing kamar kos yang ringkas', 'Pisahkan barang berdasarkan fungsi dan isi kardus secukupnya agar mudah diangkat kru.', 'Packing', 3, 3)
ON DUPLICATE KEY UPDATE title = VALUES(title), summary = VALUES(summary), category = VALUES(category), read_minutes = VALUES(read_minutes), sort_order = VALUES(sort_order);
