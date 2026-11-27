# KlasUMKM - Backend PHP + MySQL

Backend API (PHP 8+ dan MariaDB/MySQL). Folder ini diletakkan di `backend/php/`, sejajar dengan `backend/js/`,
mengikuti struktur proyek PasKarir.

```
backend/php/
├── database.sql            skema database db_klasumkm (impor lewat phpMyAdmin)
├── index.php               pintu masuk API (?action=ping, login, data, dst.)
├── setup_akun.php          membuat akun Super Admin pertama (hanya lewat terminal)
├── tes_php.php             tes PHP berjalan
├── .htaccess
└── shared/                 kode bersama (tidak bisa dibuka dari browser)
    ├── config_database.php konfigurasi koneksi MySQL
    └── .htaccess
```

## Cara menjalankan (XAMPP / Laragon)
1. Letakkan folder proyek `KlasUMKM` di `htdocs`, sehingga ada `htdocs/KlasUMKM/backend/php/`.
2. Nyalakan Apache dan MySQL.
3. Buka `http://localhost/phpmyadmin`, tab **Import**, lalu impor `backend/php/database.sql`.
4. Periksa `backend/php/shared/config_database.php` (default XAMPP: host `127.0.0.1`, user `root`, password kosong).
5. Buat akun Super Admin dari terminal pada folder proyek:
   ```
   php backend/php/setup_akun.php
   ```
6. Tes koneksi: `http://localhost/KlasUMKM/backend/php/index.php?action=ping`
7. Rincian endpoint dan migrasi ada di `PANDUAN_PHP_MYSQL.md` (folder utama proyek).

> **Penting:** frontend (`frontend/`) masih memakai localStorage. API sudah tersedia tetapi frontend belum
> dialihkan ke API. Jangan hapus data browser lama atau file ekspor JSON sebelum migrasi dan pengujian selesai.
