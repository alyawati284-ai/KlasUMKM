/* =====================================================
   SUPER ADMIN — Kelola Pengguna
   Cari akun, ubah peran, hapus akun lokal.
   ===================================================== */

(() => {
  if (!KU.guard(['superadmin'])) return;

  let accounts = KU.loadAccounts();
  const cari = document.getElementById('cariAkun');
  const tbody = document.getElementById('tabelAkun');
  const kosong = document.getElementById('akunKosong');
  const tanggal = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });
  const PERAN = [['pengguna', 'Pengguna'], ['superadmin', 'Super Admin'], ['admin', 'Admin']];

  function simpan(next) {
    accounts = next;
    KU.saveAccounts(next);
  }

  function render() {
    const e = KU.escapeHtml;
    const filtered = accounts.filter((a) => `${a.name} ${a.email}`.toLowerCase().includes(cari.value.toLowerCase()));
    document.getElementById('jumlahAkun').textContent = `${accounts.length} akun terdaftar`;
    tbody.innerHTML = filtered.map((a) => `<tr>`
      + `<td><strong>${e(a.name)}</strong></td><td>${e(a.email)}</td>`
      + `<td><select class="user-role-select" data-id="${e(a.id)}">`
      + PERAN.map(([v, l]) => `<option value="${v}"${a.role === v ? ' selected' : ''}>${l}</option>`).join('')
      + `</select></td>`
      + `<td>${tanggal.format(new Date(a.createdAt))}</td>`
      + `<td>${KU.badge('Aktif', null, 'good')}</td>`
      + `<td><div class="row-actions"><button class="delete" data-hapus="${e(a.id)}" title="Hapus">${KU.icon('trash', 17)}</button></div></td>`
      + `</tr>`).join('');
    kosong.hidden = filtered.length > 0;
  }

  cari.addEventListener('input', render);

  tbody.addEventListener('change', (ev) => {
    const select = ev.target.closest('.user-role-select');
    if (!select) return;
    const akun = accounts.find((a) => a.id === select.dataset.id);
    simpan(accounts.map((a) => (a.id === akun.id ? { ...a, role: select.value } : a)));
    KU.notify(`Peran ${akun.name} diperbarui menjadi ${KU.roleLabels[select.value]}.`);
    render();
  });

  tbody.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-hapus]');
    if (!btn) return;
    const akun = accounts.find((a) => a.id === btn.dataset.hapus);
    if (!confirm(`Hapus akun lokal ${akun.name}?`)) return;
    simpan(accounts.filter((a) => a.id !== akun.id));
    KU.notify('Akun lokal berhasil dihapus.');
    render();
  });

  render();
})();
