/* =====================================================
   LOGIN Super Admin
   Kode login khusus peran "Super Admin".
   Dipanggil oleh login.js setelah email & password lolos
   pemeriksaan. Tugas file ini:
   1. menyimpan sesi dengan peran Super Admin,
   2. menampilkan notifikasi berhasil masuk,
   3. mengarahkan ke halaman awal Super Admin (super-admin/beranda.html).
   ===================================================== */

window.LoginSuperAdmin = {
  role: 'superadmin',
  label: 'Super Admin',
  halamanAwal: 'super-admin/beranda.html',

  masuk(nama = this.label) {
    KU.setSession(this.role, nama);
    KU.notify(`Berhasil masuk sebagai ${this.label}.`);
    KU.go(this.halamanAwal);
  },
};
