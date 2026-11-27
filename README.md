# KlasUMKM — HTML, CSS, JavaScript & PHP/MySQL
Dibuat ulang dari desain Figma Make "KlasUMKM Classification Dashboard".
Tampilan sama persis dengan versi Figma (sudah dibandingkan screenshot
per halaman, desktop & HP). Versi ini tidak butuh React / Node.js:
cukup buka frontend/user/index.html di browser (atau lewat index.php di folder utama).

## Struktur folder
```
KlasUMKM/
├── index.php                   pintu masuk: mengarahkan ke frontend/user/index.html
├── README.md
├── PANDUAN_PHP_MYSQL.md        panduan API dan migrasi database
│
├── frontend/                   tampilan (HTML + CSS)
│   ├── assets/
│   │   ├── css/                reset.css (WAJIB, jangan dihapus) dan style.css
│   │   └── img/                favicon.svg
│   ├── user/                   Beranda, Login, Daftar, dan halaman peran PENGGUNA
│   │   └── css/                reset.css dan style.css (salinan identik untuk peran pengguna)
│   │   ├── index.html login.html daftar.html
│   │   └── klasifikasi.html hasil.html ringkasan.html
│   ├── admin/                  halaman peran ADMIN
│   │   └── css/                reset.css dan style.css (salinan identik untuk peran admin)
│   │   └── data-umkm.html evaluasi.html
│   └── super-admin/            halaman peran SUPER ADMIN
│       └── css/                reset.css dan style.css (salinan identik untuk super-admin)
│       └── beranda.html kelola-pengguna.html evaluasi.html laporan.html pengaturan.html
│
└── backend/
    ├── js/                     logika JavaScript, dipisah per peran
    │   ├── shared/             common.js (fungsi umum KU)
    │   │   └── halaman/        login.js, data-umkm.js, evaluasi.js (logika halaman yang dipakai lebih dari satu peran)
    │   ├── user/               landing.js, daftar.js, login-pengguna.js, klasifikasi.js, hasil.js, ringkasan.js
    │   ├── admin/              login-admin.js, data-umkm.js, evaluasi.js
    │   └── super-admin/        login-superadmin.js, beranda.js, kelola-pengguna.js, evaluasi.js, laporan.js, pengaturan.js
    └── php/                    API PHP + MySQL (lihat backend/php/README.md)
        ├── database.sql  index.php  setup_akun.php  tes_php.php
        └── shared/config_database.php
```

STRUKTUR CSS PER PERAN
Setiap folder frontend/user/, frontend/admin/, dan frontend/super-admin/ memiliki
folder css/ berisi reset.css dan style.css. Kedua file merupakan salinan identik
dari frontend/assets/css/ agar pengelompokan mengikuti pola PasKarir tanpa
mengubah aturan visual. File sumber bersama tetap dipertahankan di assets/css/.

FOLDER halaman (backend/js/shared/halaman/)
Meniru backend/php/shared/halaman di PasKarir: logika halaman yang dipakai
bersama diletakkan di satu tempat, lalu tiap peran hanya punya file tipis
yang menentukan perannya.
- login.js      -> dipakai halaman login; diteruskan ke login-pengguna.js,
                   login-admin.js, login-superadmin.js sesuai peran
- data-umkm.js  -> tabel Data UMKM; dipanggil admin/data-umkm.js
                   dengan initDataUmkm('admin')
- evaluasi.js   -> evaluasi dan model Random Forest; dipanggil
                   admin/evaluasi.js dan super-admin/evaluasi.js lewat
                   initEvaluasi(). Juga dimuat user/klasifikasi.html
                   (memakai window.KUForest).
common.js tetap di shared/ karena dimuat semua halaman.

CARA KERJA LOGIN
1. login.js memeriksa email & password.
2. Bila email terdaftar (dibuat lewat halaman Daftar), peran diambil dari
   akun tersebut. Bila tidak, dipakai peran yang dipilih di kotak pilihan
   (mode pratinjau, sama seperti desain asli).
3. backend/js/shared/halaman/login.js memanggil file login sesuai peran, misalnya LoginAdmin.masuk().
4. File itu menyimpan sesi lalu membuka halaman awal perannya.
5. Setiap halaman di frontend/user, frontend/admin, dan frontend/super-admin memeriksa sesi: belum login -> ke
   login.html, beda peran -> dikembalikan ke halaman perannya sendiri.

HAK AKSES (sama dengan desain asli)
- Pengguna    : Klasifikasi, Ringkasan Kategori
- Admin       : Data UMKM (penuh), Evaluasi Model
- Super Admin : Semua menu + Kelola Pengguna, Laporan, Pengaturan Sistem

PENYIMPANAN
Semua data (akun, data UMKM, pengaturan) disimpan di localStorage browser,
sama seperti versi Figma. Belum terhubung ke server/database.

CATATAN
- Font Manrope dimuat dari Google Fonts, jadi perlu internet agar huruf
  tampil sama.
- Teks dalam desain (termasuk salah ketik seperti "iformasi usaha") sengaja
  dibiarkan persis seperti aslinya.


CATATAN PENTING - VERSI LANGSUNG DIBUKA
=======================================
Versi ini mempertahankan cara menjalankan program awal: buka frontend/user/index.html
langsung dari folder proyek. Tidak memerlukan Python, Flask, server, atau
instalasi dependensi.

Penyimpanan memakai localStorage browser. Karena itu:
- Akun, data UMKM, dan model tersimpan pada browser/perangkat yang sama.
- Pengguna dan Admin dapat melihat data yang sama jika memakai browser
  dan profil browser yang sama pada perangkat tersebut.
- Data tidak otomatis tersinkron antarperangkat atau antarbrowser.
- Admin perlu memeriksa data dan mengisi label kategori aktual serta
  mengubah status menjadi 'Sudah diperiksa' sebelum data dipakai melatih.
- Pelatihan Random Forest memakai 80% data latih dan 20% data uji.
- Minimal 10 data berlabel dari minimal 2 kategori diperlukan untuk melatih.
- Model tersimpan pada localStorage browser dan digunakan pada klasifikasi
  berikutnya di browser yang sama.
- Akun demo/akun lama yang tersimpan di localStorage tetap mengikuti
  mekanisme akun lokal dari program awal.

Untuk penggunaan banyak perangkat secara bersamaan diperlukan backend/
database online. Versi ini sengaja tidak menambahkan server agar tetap
sesuai permintaan: dapat langsung dibuka seperti program semula.
