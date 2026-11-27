/* =====================================================
   LOGIN Pengguna
   Kode login khusus peran "Pengguna".
   Dipanggil oleh login.js setelah email & password lolos
   pemeriksaan. Tugas file ini:
   1. menyimpan sesi dengan peran Pengguna,
   2. menampilkan notifikasi berhasil masuk,
   3. mengarahkan ke halaman awal Pengguna (user/klasifikasi.html).
   ===================================================== */

window.LoginPengguna = {
  role: 'pengguna',
  label: 'Pengguna',
  halamanAwal: 'user/klasifikasi.html',

  masuk(nama = this.label) {
    KU.setSession(this.role, nama);
    KU.notify(`Berhasil masuk sebagai ${this.label}.`);
    KU.go(this.halamanAwal);
  },
};
