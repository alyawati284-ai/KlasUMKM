# Panduan Backend PHP & MySQL KlasUMKM

## Status pekerjaan

Paket ini menambahkan fondasi backend PHP 8+ dan MariaDB/MySQL tanpa mengubah logika HTML, CSS, atau JavaScript halaman yang sudah ada. **Halaman frontend saat ini masih menggunakan localStorage**; API backend tersedia untuk tahap integrasi berikutnya. Jangan menganggap aplikasi sudah sepenuhnya bermigrasi sebelum frontend dipindahkan ke API.

## 1. Instalasi database

1. Jalankan Apache dan MySQL di XAMPP.
2. Buka `http://localhost/phpmyadmin/`.
3. Pilih tab **Import**.
4. Pilih file `backend/php/database.sql` dari folder proyek.
5. Klik **Import/Go**. Database `db_klasumkm` dan tabel akan dibuat.

Tabel yang dibuat:
- `users`: akun, peran, dan password hash dari `password_hash()` PHP.
- `umkm`: data usaha, label aktual, status pemeriksaan, dan pemilik pengajuan.
- `app_settings`: penyimpanan pengaturan aplikasi.
- `model_evaluations`: catatan evaluasi/pelatihan model.

## 2. Konfigurasi koneksi

Periksa `backend/php/shared/config_database.php`. Konfigurasi bawaan XAMPP umumnya:
- host: `127.0.0.1`
- port: `3306`
- database: `db_klasumkm`
- username: `root`
- password: kosong (sesuaikan jika MySQL kamu memakai password)

## 3. Membuat akun Super Admin pertama

Buka terminal pada folder `C:\xampp\htdocs\KlasUMKM`, lalu jalankan:

```powershell
php backend/php/setup_akun.php
```

Masukkan nama, email, dan password minimal 10 karakter. File `setup_akun.php` hanya dapat dijalankan melalui PHP CLI, bukan browser. Setelah akun dibuat, jangan bagikan password.

## 4. Tes koneksi API

Buka:

`http://localhost/KlasUMKM/backend/php/index.php?action=ping`

Jika berhasil, respons JSON berisi `ok: true` dan versi MariaDB/MySQL.

## 5. Endpoint API yang tersedia

Semua endpoint menerima/merespons JSON. Endpoint mutasi membutuhkan token CSRF dari `GET ?action=csrf` di header `X-CSRF-Token` dan session cookie.

| Method | URL | Akses |
|---|---|---|
| GET | `?action=ping` | Publik, tes DB |
| GET | `?action=csrf` | Publik, token CSRF |
| POST | `?action=register` | Publik; pendaftaran selalu menjadi Pengguna |
| POST | `?action=login` | Publik; membuat session PHP |
| POST | `?action=logout` | Login |
| GET | `?action=me` | Session saat ini |
| GET | `?action=data` | Login; Pengguna hanya melihat miliknya, Admin/Super Admin melihat semua |
| POST | `?action=data` | Pengguna; mengajukan data UMKM |
| PUT | `?action=data` | Admin/Super Admin; memperbarui label dan status pemeriksaan |
| DELETE | `?action=data&id=...` | Admin/Super Admin |
| POST | `?action=import-legacy` | Admin/Super Admin; impor JSON lama |
| GET | `?action=metrics` | Admin/Super Admin |
| GET | `?action=users` | Super Admin |
| PUT | `?action=user-role` | Super Admin |

## 6. Migrasi data lama

Jangan menghapus localStorage atau file JSON sumber. Endpoint `import-legacy` tersedia untuk memindahkan data setelah jumlah dan isi data diverifikasi. Nilai `category` pada format lama dipetakan sebagai `kategori_utama`, **bukan otomatis sebagai label aktual**. Label aktual hanya diisi jika sumber memang memiliki `labelKategori` atau `label`.

File ekspor yang saat ini berhasil diterima berisi 2 record. Verifikasi sumber data lain sebelum mengimpor apabila seharusnya ada 10 record.

## 7. Catatan keamanan dan batasan

- Query menggunakan PDO prepared statements.
- Password backend disimpan memakai `password_hash()` dan diverifikasi dengan `password_verify()`.
- Session cookie menggunakan HttpOnly dan SameSite=Lax; CSRF token diwajibkan untuk mutasi.
- Pendaftaran publik tidak boleh memilih peran Admin/Super Admin; hanya Super Admin yang dapat mengubah peran melalui endpoint khusus.
- Gunakan password MySQL untuk lingkungan selain komputer lokal. Jangan mempublikasikan `backend/php/shared/config_database.php` dengan kredensial produksi.
- Frontend yang ada belum dihubungkan ke API pada paket tahap ini. Integrasi frontend perlu dilakukan dan diuji sebelum aplikasi dipakai sebagai sistem berbasis database.
