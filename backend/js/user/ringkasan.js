/* =====================================================
   PENGGUNA — Ringkasan Kategori UMKM
   Hitung jumlah data per label kategori.
   ===================================================== */

(() => {
  if (!KU.guard(['pengguna'])) return;

  const data = KU.loadData();
  const counts = {};
  KU.categories.forEach((c) => { counts[c] = data.filter((x) => x.labelKategori === c).length; });
  const max = Math.max(...Object.values(counts), 1);

  KU.animateNumber(document.getElementById('totalUmkm'), data.length);

  document.querySelectorAll('.summary-card').forEach((card) => {
    const cat = card.dataset.kategori;
    KU.animateNumber(card.querySelector('.big-number'), counts[cat]);
    card.querySelector('.progress i').style.setProperty('--value', `${(counts[cat] / max) * 100}%`);
    card.querySelector('[data-persen]').textContent = data.length ? Math.round((counts[cat] / data.length) * 100) : 0;
  });
})();
