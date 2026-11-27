/* =====================================================
   HALAMAN LOGIN — pengatur umum
   - Mengatur pilihan peran & teks tombol "Masuk sebagai ..."
   - Memeriksa email & password
   - Meneruskan ke kode login per peran:
       login-pengguna.js   -> LoginPengguna
       login-admin.js      -> LoginAdmin
       login-superadmin.js -> LoginSuperAdmin
   ===================================================== */

(() => {
  const modulLogin = {
    pengguna: window.LoginPengguna,
    admin: window.LoginAdmin,
    superadmin: window.LoginSuperAdmin,
  };

  const form = document.getElementById('formLogin');
  const emailInput = form.elements.email;
  const passwordInput = form.elements.password;
  const alertBox = document.getElementById('loginAlert');
  const tombol = document.getElementById('btnMasuk');
  const fieldEmail = form.querySelector('[data-field="email"]');
  const fieldPassword = form.querySelector('[data-field="password"]');
  const panelReset = document.getElementById('panelResetPassword');
  const btnLupaPassword = document.getElementById('btnLupaPassword');
  const btnBatalReset = document.getElementById('btnBatalReset');
  const btnResetPassword = document.getElementById('btnResetPassword');
  const resetEmail = document.getElementById('resetEmail');
  const resetPassword = document.getElementById('resetPassword');
  const resetPasswordConfirm = document.getElementById('resetPasswordConfirm');
  const resetAlert = document.getElementById('resetAlert');

  let peran = 'pengguna';
  let pesanError = '';
  let memuat = false;

  function renderTombol() {
    tombol.disabled = memuat;
    tombol.innerHTML = memuat
      ? '<span class="spinner"></span>Memeriksa akun...'
      : `Masuk sebagai ${KU.roleLabels[peran]} ${KU.icon('arrow', 17)}`;
  }

  // Pesan per kolom ikut berubah saat pengguna mengetik (seperti aslinya)
  function renderError() {
    KU.setFieldError(fieldEmail, pesanError && !emailInput.value.includes('@') ? 'Gunakan format email yang valid.' : '');
    KU.setFieldError(fieldPassword, pesanError && passwordInput.value.length < 4 ? 'Minimal 4 karakter.' : '');
    alertBox.hidden = !pesanError;
    alertBox.textContent = pesanError;
  }

  function setError(pesan) {
    pesanError = pesan;
    renderError();
  }

  /* ---------- Pilih peran ---------- */
  form.querySelectorAll('input[name="role"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      peran = radio.value;
      form.querySelectorAll('.role-picker label').forEach((label) => {
        label.className = label.querySelector('input').checked ? 'selected' : '';
      });
      renderTombol();
    });
  });

  emailInput.addEventListener('input', renderError);
  passwordInput.addEventListener('input', renderError);

  /* ---------- Lupa password (akun lokal pada perangkat ini) ---------- */
  btnLupaPassword.addEventListener('click', () => {
    resetEmail.value = emailInput.value.trim();
    resetAlert.hidden = true;
    resetAlert.textContent = '';
    panelReset.hidden = false;
    btnLupaPassword.closest('.form-switch').hidden = true;
    resetEmail.focus();
  });

  btnBatalReset.addEventListener('click', () => {
    panelReset.hidden = true;
    btnLupaPassword.closest('.form-switch').hidden = false;
    resetPassword.value = '';
    resetPasswordConfirm.value = '';
    resetAlert.hidden = true;
  });

  btnResetPassword.addEventListener('click', async () => {
    const email = resetEmail.value.trim().toLowerCase();
    const passwordBaru = resetPassword.value;
    const konfirmasi = resetPasswordConfirm.value;
    let pesan = '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) pesan = 'Masukkan alamat email yang valid.';
    else if (passwordBaru.length < 8) pesan = 'Password baru minimal 8 karakter.';
    else if (passwordBaru !== konfirmasi) pesan = 'Konfirmasi password belum cocok.';

    const akun = KU.loadAccounts();
    const indeks = akun.findIndex((item) => item.email.toLowerCase() === email);
    if (!pesan && indeks < 0) pesan = 'Email tidak ditemukan pada akun yang tersimpan di perangkat ini.';

    if (pesan) {
      resetAlert.textContent = pesan;
      resetAlert.hidden = false;
      return;
    }

    btnResetPassword.disabled = true;
    btnResetPassword.textContent = 'Menyimpan...';
    try {
      akun[indeks].passwordHash = await KU.hashPassword(passwordBaru);
      KU.saveAccounts(akun);
      resetAlert.textContent = 'Password berhasil diperbarui. Silakan masuk menggunakan password baru.';
      resetAlert.hidden = false;
      resetPassword.value = '';
      resetPasswordConfirm.value = '';
      emailInput.value = email;
      passwordInput.value = '';
    } catch {
      resetAlert.textContent = 'Password gagal diperbarui. Silakan coba kembali.';
      resetAlert.hidden = false;
    } finally {
      btnResetPassword.disabled = false;
      btnResetPassword.textContent = 'Simpan password baru';
    }
  });

  /* ---------- Kirim form ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value;
    const password = passwordInput.value;

    if (!email.includes('@') || password.length < 4) {
      return setError('Masukkan email valid dan password minimal 4 karakter.');
    }

    memuat = true;
    renderTombol();

    // Akun yang terdaftar di perangkat ini: peran mengikuti akun
    const akun = KU.loadAccounts().find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (akun) {
      const cocok = (await KU.hashPassword(password)) === akun.passwordHash;
      if (!cocok) {
        memuat = false;
        renderTombol();
        return setError('Password untuk akun lokal ini tidak sesuai.');
      }
      if (!modulLogin[akun.role]) {
        memuat = false;
        renderTombol();
        return setError('Peran akun ini sudah tidak tersedia. Hubungi Super Admin untuk memperbarui akses akun.');
      }
      // Pilihan peran harus cocok dengan peran yang tersimpan pada akun.
      // Jangan mengalihkan pengguna ke dashboard peran lain secara diam-diam.
      if (akun.role !== peran) {
        memuat = false;
        renderTombol();
        return setError(`Akun ini terdaftar sebagai ${KU.roleLabels[akun.role]}, bukan ${KU.roleLabels[peran]}. Pilih peran yang sesuai lalu coba lagi.`);
      }
      return modulLogin[akun.role].masuk(akun.name);
    }

    // Tanpa akun lokal: masuk sebagai peran yang dipilih (mode pratinjau)
    await new Promise((resolve) => setTimeout(resolve, 450));
    modulLogin[peran].masuk();
  });
})();
