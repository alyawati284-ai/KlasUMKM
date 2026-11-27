/* =====================================================
   SUPER ADMIN — Laporan
   ===================================================== */

(() => {
  if (!KU.guard(['superadmin'])) return;

  const data = KU.loadData();
  const diperiksa = data.filter((x) => x.status === 'Sudah diperiksa').length;

  KU.animateNumber(document.getElementById('lapTotal'), data.length);
  KU.animateNumber(document.getElementById('lapDiperiksa'), diperiksa);
  KU.animateNumber(document.getElementById('lapAkun'), KU.loadAccounts().length);
  document.getElementById('lapPersen').textContent = data.length ? Math.round((diperiksa / data.length) * 100) : 0;

  document.querySelector('[data-action="cetak"]').addEventListener('click', () => window.print());
})();
