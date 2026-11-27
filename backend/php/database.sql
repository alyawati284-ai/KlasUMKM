-- KlasUMKM database schema (MariaDB 10.4+ / MySQL 8+)
CREATE DATABASE IF NOT EXISTS db_klasumkm
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_klasumkm;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(64) NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('pengguna','admin','superadmin') NOT NULL DEFAULT 'pengguna',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY uq_users_public_id (public_id), UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS umkm (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(64) NOT NULL,
  nama_usaha VARCHAR(190) NOT NULL,
  sumber_data VARCHAR(120) NOT NULL DEFAULT 'Pengajuan pengguna',
  jenis_produk VARCHAR(190) NOT NULL,
  bidang_usaha VARCHAR(120) NOT NULL,
  kategori_utama ENUM('Kuliner','Perdagangan','Kerajinan','Jasa','Produksi') NOT NULL,
  tenaga_kerja INT UNSIGNED NOT NULL DEFAULT 0,
  modal_usaha DECIMAL(18,2) UNSIGNED NOT NULL DEFAULT 0,
  kegiatan_utama TEXT NOT NULL,
  label_kategori ENUM('Kuliner','Perdagangan','Kerajinan','Jasa','Produksi') NULL,
  status ENUM('Belum diperiksa','Sudah diperiksa') NOT NULL DEFAULT 'Belum diperiksa',
  submitted_by BIGINT UNSIGNED NULL,
  submitted_by_name VARCHAR(150) NULL,
  submitted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY uq_umkm_public_id (public_id),
  KEY idx_umkm_label_status (label_kategori, status), KEY idx_umkm_kategori (kategori_utama),
  KEY idx_umkm_submitter (submitted_by),
  CONSTRAINT fk_umkm_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS model_evaluations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  model_name VARCHAR(100) NOT NULL DEFAULT 'Random Forest',
  training_count INT UNSIGNED NOT NULL DEFAULT 0,
  testing_count INT UNSIGNED NOT NULL DEFAULT 0,
  category_count INT UNSIGNED NOT NULL DEFAULT 0,
  accuracy DECIMAL(8,5) NULL,
  precision_json LONGTEXT NULL,
  recall_json LONGTEXT NULL,
  f1_json LONGTEXT NULL,
  model_json LONGTEXT NULL,
  trained_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY idx_evaluations_created (created_at),
  CONSTRAINT fk_evaluations_user FOREIGN KEY (trained_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
