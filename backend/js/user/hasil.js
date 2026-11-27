/* =====================================================
   PENGGUNA — Hasil Klasifikasi
   Menampilkan hasil yang disimpan oleh klasifikasi.js.
   ===================================================== */

(() => {
  if (!KU.guard(['pengguna'])) return;

  let hasil = null;
  try { hasil = JSON.parse(sessionStorage.getItem(KU.STORAGE.result) || 'null'); } catch { hasil = null; }
  if (!hasil) return; // belum ada hasil: halaman dibiarkan kosong

  document.getElementById('hasilKategori').textContent = hasil.category;
  const badge = document.querySelector('.result-hero .badge');
  if (badge) badge.textContent = hasil.modelUsed ? 'Prediksi Random Forest' : 'Estimasi awal';
  document.getElementById('hasilNamaUsaha').textContent = hasil.namaUsaha;
  document.getElementById('hasilKategoriKecil').textContent = hasil.category.toLowerCase();

  const rows = [
    ['Jenis produk', hasil.jenisProduk],
    ['Bidang usaha', hasil.bidangUsaha],
    ['Jumlah tenaga kerja', `${hasil.tenagaKerja} orang`],
    ['Modal usaha', KU.rupiah(hasil.modalUsaha)],
    ['Kegiatan utama', hasil.kegiatanUtama],
  ];
  document.getElementById('hasilKarakteristik').innerHTML = rows
    .map(([a, b]) => `<div><dt>${KU.escapeHtml(a)}</dt><dd>${KU.escapeHtml(b)}</dd></div>`)
    .join('');

  document.querySelectorAll('.score-row').forEach((row) => {
    const nilai = hasil.scores[row.dataset.kategori];
    row.querySelector('strong').textContent = `${nilai}%`;
    row.querySelector('.progress i').style.setProperty('--value', `${nilai}%`);
  });

  document.getElementById('hasilKlasifikasi').hidden = false;
})();
