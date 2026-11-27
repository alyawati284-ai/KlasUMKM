/* =====================================================
   BERANDA
   Tombol navbar & "Lihat Kategori" diatur common.js
   (atribut data-section / data-href).
   File ini hanya menggulir ke section bila beranda dibuka
   dari halaman lain lewat alamat seperti index.html#kategori.
   ===================================================== */

(() => {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id) return;
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50);
})();
