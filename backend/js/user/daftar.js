/* =====================================================
   HALAMAN DAFTAR AKUN
   Validasi, simpan akun ke localStorage (password di-hash),
   lalu pindah ke halaman login.
   ===================================================== */

(() => {
  const form = document.getElementById('formRegister');
  const tombol = document.getElementById('btnDaftar');
  const field = (name) => form.querySelector(`[data-field="${name}"]`);

  /* ---------- Ikon mata: tampilkan / sembunyikan password ---------- */
  form.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const tampil = input.type === 'password';
      input.type = tampil ? 'text' : 'password';
      btn.setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
    });
  });

  function setLoading(aktif) {
    tombol.disabled = aktif;
    tombol.innerHTML = aktif
      ? '<span class="spinner"></span>Mendaftarkan akun...'
      : `Daftar ${KU.icon('arrow', 17)}`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      password: form.elements.password.value,
      confirmPassword: form.elements.confirmPassword.value,
      role: form.elements.role.value,
    };

    /* ---------- Validasi ---------- */
    const errors = {};
    if (data.name.trim().length < 3) errors.name = 'Nama lengkap minimal 3 karakter.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Masukkan alamat email yang valid.';
    if (data.password.length < 8) errors.password = 'Password minimal 8 karakter.';
    if (data.confirmPassword !== data.password) errors.confirmPassword = 'Konfirmasi password belum cocok.';
    const accounts = KU.loadAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === data.email.toLowerCase())) errors.email = 'Email ini sudah terdaftar pada perangkat ini.';

    ['name', 'email', 'password', 'confirmPassword'].forEach((key) => KU.setFieldError(field(key), errors[key] || ''));

    if (Object.keys(errors).length) {
      KU.notify('Pendaftaran belum berhasil. Periksa kembali formulir.', 'error');
      return;
    }

    /* ---------- Simpan akun ---------- */
    setLoading(true);
    try {
      const passwordHash = await KU.hashPassword(data.password);
      await new Promise((resolve) => setTimeout(resolve, 650));
      const account = {
        id: KU.uuid(),
        name: data.name.trim(),
        email: data.email.toLowerCase(),
        passwordHash,
        role: data.role,
        createdAt: new Date().toISOString(),
      };
      KU.saveAccounts([...accounts, account]);
      KU.notify('Akun lokal berhasil dibuat. Silakan login.');
      setTimeout(() => KU.go('user/login.html'), 700);
    } catch {
      KU.notify('Akun gagal dibuat pada perangkat ini.', 'error');
    } finally {
      setLoading(false);
    }
  });
})();
