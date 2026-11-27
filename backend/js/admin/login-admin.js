/* =====================================================
   LOGIN Admin
   Kode login khusus peran "Admin".
   Dipanggil oleh login.js setelah email & password lolos
   pemeriksaan. Tugas file ini:
   1. menyimpan sesi dengan peran Admin,
   2. menampilkan notifikasi berhasil masuk,
   3. mengarahkan ke halaman awal Admin (admin/data-umkm.html).
   ===================================================== */

window.LoginAdmin = {
  role: 'admin',
  label: 'Admin',
  halamanAwal: 'admin/data-umkm.html',

  masuk(nama = this.label) {
    KU.setSession(this.role, nama);
    KU.notify(`Berhasil masuk sebagai ${this.label}.`);
    KU.go(this.halamanAwal);
  },
};
