/* =====================================================
   KlasUMKM — common.js
   Fungsi bersama yang dipakai SEMUA halaman:
   data & penyimpanan lokal, sesi login, notifikasi (toast),
   ikon, format rupiah, animasi angka, perilaku sidebar/topbar,
   dan penjaga halaman per peran.
   ===================================================== */

const KU = (() => {
  /* ---------- Konstanta ---------- */
  const categories = ['Kuliner', 'Perdagangan', 'Kerajinan', 'Jasa', 'Produksi'];

  const roleLabels = {
    superadmin: 'Super Admin',
    admin: 'Admin',
    pengguna: 'Pengguna',
  };

  // Halaman pertama setelah login, per peran (relatif dari folder frontend/)
  const roleHome = {
    superadmin: 'super-admin/beranda.html',
    admin: 'admin/data-umkm.html',
    pengguna: 'user/klasifikasi.html',
  };

  const STORAGE = {
    accounts: 'klasumkm-accounts',
    data: 'klasumkm-data',
    role: 'klasumkm-role',
    name: 'klasumkm-name',
    settings: 'klasumkm-settings',
    result: 'klasumkm-result',
    toast: 'klasumkm-toast',
  };

  /* ---------- Navigasi ---------- */
  const root = document.body.dataset.root || '';
  const url = (path) => root + path;
  const go = (path) => { window.location.href = url(path); };

  /* ---------- Ikon (sama dengan komponen Icon di desain) ---------- */
  const PATHS = {
    nodes: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M7 18l5-6 5 6"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h3M15 16h1"/>',
    chart: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 012 2v14a2 2 0 01-2 2h-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l4 4L19 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16v4zM13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  };
  function icon(name, size = 20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
  }

  /* ---------- Helper teks ---------- */
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function rupiah(value) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
  }

  function badge(text, category, tone) {
    const cls = `badge ${category ? `cat-${category.toLowerCase()}` : ''} ${tone || ''}`;
    return `<span class="${cls}">${escapeHtml(text)}</span>`;
  }

  /* ---------- Penyimpanan lokal (localStorage) ---------- */
  function loadAccounts() {
    try { return JSON.parse(localStorage.getItem(STORAGE.accounts) || '[]'); }
    catch { return []; }
  }
  function saveAccounts(accounts) {
    localStorage.setItem(STORAGE.accounts, JSON.stringify(accounts));
  }

  function loadData() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE.data) || '[]');
      return raw.map((item, index) => ({
        id: item.id || `legacy-${index}`,
        namaUsaha: item.namaUsaha || 'Tanpa nama',
        sumberData: item.sumberData || 'Data lama',
        jenisProduk: item.jenisProduk || 'Belum diisi',
        bidangUsaha: item.bidangUsaha || 'Belum dikategorikan',
        kategoriUtama: categories.includes(item.kategoriUtama) ? item.kategoriUtama : 'Produksi',
        tenagaKerja: Number(item.tenagaKerja) || 0,
        modalUsaha: Number(item.modalUsaha) || 0,
        kegiatanUtama: item.kegiatanUtama || 'Belum diisi',
        labelKategori: categories.includes(item.labelKategori) ? item.labelKategori : '',
        submittedBy: item.submittedBy || '',
        status: item.status === 'Sudah diperiksa' ? 'Sudah diperiksa' : 'Belum diperiksa',
      }));
    } catch { return []; }
  }
  function saveData(data) {
    localStorage.setItem(STORAGE.data, JSON.stringify(data));
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /* ---------- Hash password (SHA-256) ---------- */
  async function hashPassword(value) {
    if (window.crypto && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return sha256Fallback(value); // dipakai bila halaman dibuka tanpa HTTPS / localhost
  }

  function sha256Fallback(ascii) {
    const bytes = new TextEncoder().encode(ascii);
    const K = [];
    let n = 2, found = 0;
    const H = [];
    while (found < 64) {
      let prime = true;
      for (let f = 2; f * f <= n; f++) if (n % f === 0) { prime = false; break; }
      if (prime) {
        if (found < 8) H[found] = (Math.pow(n, 1 / 2) * 4294967296) | 0;
        K[found++] = (Math.pow(n, 1 / 3) * 4294967296) | 0;
      }
      n++;
    }
    const l = bytes.length;
    const words = new Array(((l + 8) >> 6) * 16 + 16).fill(0);
    for (let i = 0; i < l; i++) words[i >> 2] |= bytes[i] << ((3 - (i % 4)) * 8);
    words[l >> 2] |= 0x80 << ((3 - (l % 4)) * 8);
    words[((l + 8) >> 6) * 16 + 15] = l * 8;
    const ror = (v, a) => (v >>> a) | (v << (32 - a));
    for (let j = 0; j < words.length; j += 16) {
      const w = words.slice(j, j + 16);
      const old = H.slice(0);
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const w15 = w[i - 15], w2 = w[i - 2];
          w[i] = (w[i - 16] + (ror(w15, 7) ^ ror(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (ror(w2, 17) ^ ror(w2, 19) ^ (w2 >>> 10))) | 0;
        }
        const t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (old[i] + v) | 0; });
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* ---------- Sesi login ---------- */
  function getSession() {
    return {
      role: localStorage.getItem(STORAGE.role),
      name: localStorage.getItem(STORAGE.name) || 'Pengguna KlasUMKM',
    };
  }
  function setSession(role, name) {
    localStorage.setItem(STORAGE.role, role);
    localStorage.setItem(STORAGE.name, name);
  }
  function clearSession() {
    localStorage.removeItem(STORAGE.role);
    localStorage.removeItem(STORAGE.name);
  }

  /* ---------- Notifikasi (toast) ----------
     Disimpan sementara di sessionStorage supaya tetap tampil
     walau halaman berpindah (sama seperti versi aslinya). */
  let toastTimer = 0;
  function renderToast(message, type, duration) {
    document.querySelector('.toast')?.remove();
    clearTimeout(toastTimer);
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icon(type === 'success' ? 'check' : 'close', 16)}</span>${escapeHtml(message)}`;
    document.body.appendChild(el);
    toastTimer = setTimeout(() => {
      el.remove();
      sessionStorage.removeItem(STORAGE.toast);
    }, duration);
  }
  function notify(message, type = 'success') {
    sessionStorage.setItem(STORAGE.toast, JSON.stringify({ message, type, until: Date.now() + 3200 }));
    renderToast(message, type, 3200);
  }
  function restoreToast() {
    try {
      const t = JSON.parse(sessionStorage.getItem(STORAGE.toast) || 'null');
      if (t && t.until > Date.now()) renderToast(t.message, t.type, t.until - Date.now());
      else sessionStorage.removeItem(STORAGE.toast);
    } catch { /* abaikan */ }
  }

  /* ---------- Animasi angka (AnimatedNumber) ---------- */
  function animateNumber(el, value) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = value;
      return;
    }
    const started = performance.now();
    const step = (now) => {
      const progress = Math.min((now - started) / 500, 1);
      el.textContent = Math.round(value * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    el.textContent = 0;
    requestAnimationFrame(step);
  }

  /* ---------- Form field: pesan salah ---------- */
  function setFieldError(field, message) {
    if (!field) return;
    field.querySelector(':scope > small.field-error')?.remove();
    field.classList.toggle('has-error', Boolean(message));
    if (message) {
      const small = document.createElement('small');
      small.className = 'field-error';
      small.textContent = message;
      field.appendChild(small);
    }
  }
  function clearFieldErrors(form) {
    form.querySelectorAll('.field').forEach((f) => setFieldError(f, ''));
  }

  /* ---------- Tombol: data-href untuk pindah halaman ---------- */
  function bindLinks(scope = document) {
    scope.querySelectorAll('[data-href]').forEach((el) => {
      el.addEventListener('click', () => go(el.dataset.href));
    });
    // Menu navbar publik: gulir ke section bila ada di halaman ini,
    // kalau tidak ada (mis. di halaman Daftar) pindah ke beranda#section
    scope.querySelectorAll('[data-section]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = document.getElementById(el.dataset.section);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
        else go(`user/index.html#${el.dataset.section}`);
      });
    });
  }

  /* ---------- Penjaga halaman per peran ----------
     Belum login  -> ke halaman login.
     Beda peran   -> ke halaman awal peran yang sedang aktif. */
  function guard(allowedRoles) {
    const { role } = getSession();
    if (!role || !roleLabels[role]) { go('user/login.html'); return false; }
    if (!allowedRoles.includes(role)) { go(roleHome[role]); return false; }
    return true;
  }

  /* ---------- Sidebar + topbar dashboard ---------- */
  function logout() {
    clearSession();
    notify('Sesi lokal telah diakhiri.');
    go('user/index.html');
  }

  function initShell() {
    const shell = document.querySelector('.app-shell');
    if (!shell) return;
    const { role, name } = getSession();
    const label = roleLabels[role] || '';

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = name; });
    document.querySelectorAll('[data-user-initial]').forEach((el) => { el.textContent = name[0] || label[0]; });
    document.querySelectorAll('[data-user-initial-alt]').forEach((el) => { el.textContent = name[0] || 'S'; });

    const sidebar = document.getElementById('sidebar');
    const overlay = shell.querySelector('.overlay');
    const setMenu = (open) => {
      sidebar.classList.toggle('open', open);
      overlay.hidden = !open;
    };
    shell.querySelectorAll('[data-action="open-menu"]').forEach((b) => b.addEventListener('click', () => setMenu(true)));
    shell.querySelectorAll('[data-action="close-menu"]').forEach((b) => b.addEventListener('click', () => setMenu(false)));

    const chip = shell.querySelector('[data-action="toggle-profile"]');
    const dropdown = document.getElementById('profileDropdown');
    chip.addEventListener('click', () => {
      const open = dropdown.hidden;
      dropdown.hidden = !open;
      chip.classList.toggle('open', open);
      chip.setAttribute('aria-expanded', String(open));
    });

    shell.querySelectorAll('[data-action="logout"]').forEach((b) => b.addEventListener('click', logout));
  }

  /* ---------- Jalan otomatis di setiap halaman ---------- */
  bindLinks();
  restoreToast();
  initShell();

  return {
    categories, roleLabels, roleHome, STORAGE,
    url, go, icon, escapeHtml, rupiah, badge,
    loadAccounts, saveAccounts, loadData, saveData, uuid, hashPassword,
    getSession, setSession, clearSession,
    notify, animateNumber, setFieldError, clearFieldErrors, guard, logout,
  };
})();
