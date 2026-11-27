/* =====================================================
   SUPER ADMIN — Beranda (pusat kendali)
   ===================================================== */

(() => {
  if (!KU.guard(['superadmin'])) return;
  document.querySelector('[data-meta="akun"]').textContent = `${KU.loadAccounts().length} akun lokal`;
  document.querySelector('[data-meta="data"]').textContent = `${KU.loadData().length} data tersimpan`;
})();
