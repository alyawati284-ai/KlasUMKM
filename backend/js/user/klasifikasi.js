/* =====================================================
   PENGGUNA — Formulir Klasifikasi
   Hitung kategori dari karakteristik usaha, simpan hasil,
   lalu buka halaman Hasil Klasifikasi.
   ===================================================== */

(() => {
  if (!KU.guard(['pengguna'])) return;

  const form = document.getElementById('formKlasifikasi');
  const KOLOM = ['namaUsaha', 'jenisProduk', 'bidangUsaha', 'tenagaKerja', 'modalUsaha', 'kegiatanUtama'];
  const field = (name) => form.querySelector(`[data-field="${name}"]`);

  function ambilForm() {
    const el = form.elements;
    return {
      namaUsaha: el.namaUsaha.value,
      jenisProduk: el.jenisProduk.value,
      bidangUsaha: el.bidangUsaha.value,
      tenagaKerja: Number(el.tenagaKerja.value),
      modalUsaha: Number(el.modalUsaha.value),
      kegiatanUtama: el.kegiatanUtama.value,
    };
  }

  /* Aturan pembobotan kategori (sama dengan desain asli) */
  function klasifikasikan(data) {
    const text = `${data.jenisProduk} ${data.bidangUsaha} ${data.kegiatanUtama}`.toLowerCase();
    const weights = { Kuliner: 12, Perdagangan: 12, Kerajinan: 12, Jasa: 12, Produksi: 12 };
    if (/makan|minum|pangan|kue|kopi|catering/.test(text)) weights.Kuliner += 48;
    if (/jual|dagang|retail|toko|reseller/.test(text)) weights.Perdagangan += 45;
    if (/kerajinan|kriya|anyam|ukir|batik/.test(text)) weights.Kerajinan += 48;
    if (/jasa|layanan|servis|konsultan|salon/.test(text)) weights.Jasa += 48;
    if (/produksi|olah|pabrik|manufaktur|buat/.test(text)) weights.Produksi += 45;

    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    const scores = {};
    KU.categories.forEach((c) => { scores[c] = Math.round((weights[c] / total) * 100); });
    const diff = 100 - Object.values(scores).reduce((a, b) => a + b, 0);
    scores.Kuliner += diff;
    const category = KU.categories.reduce((a, b) => (scores[a] >= scores[b] ? a : b));
    return { ...data, category, scores };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = ambilForm();
    const errors = {};
    Object.entries(data).forEach(([key, value]) => {
      if (value === '' || (typeof value === 'number' && value < 0)) errors[key] = 'Kolom ini wajib diisi.';
    });
    if (Object.keys(errors).length) {
      KOLOM.forEach((key) => KU.setFieldError(field(key), errors[key] || ''));
      return;
    }
    const hasil = klasifikasikan(data);

    // Simpan pengajuan pengguna ke dataset bersama agar dapat dilihat Admin.
    const pengajuan = {
      id: KU.uuid(),
      namaUsaha: data.namaUsaha.trim(),
      sumberData: 'Pengajuan pengguna',
      jenisProduk: data.jenisProduk,
      bidangUsaha: data.bidangUsaha,
      kategoriUtama: hasil.category,
      tenagaKerja: data.tenagaKerja,
      modalUsaha: data.modalUsaha,
      kegiatanUtama: data.kegiatanUtama,
      // Label aktual ditetapkan Admin setelah memeriksa data.
      labelKategori: '',
      status: 'Belum diperiksa',
      submittedBy: KU.getSession().name,
      submittedAt: new Date().toISOString()
    };

    const dataset = KU.loadData();
    dataset.unshift(pengajuan);
    KU.saveData(dataset);

    sessionStorage.setItem(KU.STORAGE.result, JSON.stringify(hasil));
    KU.go('user/hasil.html');
  });

  form.querySelector('[data-action="reset"]').addEventListener('click', () => {
    form.reset();
    form.elements.tenagaKerja.value = 0;
    form.elements.modalUsaha.value = 0;
    KU.clearFieldErrors(form);
  });
})();
