/* =====================================================
   DATA UMKM — dipakai bersama oleh Admin dan Super Admin.
   Keduanya memiliki hak untuk menghapus data dan mengubah status.
   ===================================================== */

function initDataUmkm(role) {
  const PER_HALAMAN = 6;
  const bolehKelola = role === 'admin';

  let data = KU.loadData();
  let halaman = 1;
  let sedangDiedit = null; // null = data baru

  const el = {
    jumlah: document.getElementById('jumlahData'),
    cari: document.getElementById('cariUsaha'),
    kategori: document.getElementById('filterKategori'),
    label: document.getElementById('filterLabel'),
    status: document.getElementById('filterStatus'),
    tbody: document.getElementById('tabelUmkm'),
    kosong: document.getElementById('dataKosong'),
    info: document.getElementById('infoHalaman'),
    nomor: document.getElementById('nomorHalaman'),
    sebelumnya: document.querySelector('[data-action="sebelumnya"]'),
    berikutnya: document.querySelector('[data-action="berikutnya"]'),
    modal: document.getElementById('modalUmkm'),
    form: document.getElementById('formUmkm'),
    detail: document.getElementById('modalDetail'),
  };

  function simpanData(next) {
    data = next;
    KU.saveData(next);
  }

  // Refresh daftar saat Pengguna mengirim pengajuan dari tab lain.
  window.addEventListener('storage', (event) => {
    if (event.key === KU.STORAGE.data) {
      data = KU.loadData();
      halaman = 1;
      render();
    }
  });

  function hasilFilter() {
    const cari = el.cari.value.toLowerCase();
    return data.filter((x) =>
      x.namaUsaha.toLowerCase().includes(cari) &&
      (!el.kategori.value || x.kategoriUtama === el.kategori.value) &&
      (!el.label.value || x.labelKategori === el.label.value) &&
      (!el.status.value || x.status === el.status.value));
  }

  /* ---------- Tampilkan tabel ---------- */
  function render() {
    const e = KU.escapeHtml;
    const filtered = hasilFilter();
    const totalHalaman = Math.max(1, Math.ceil(filtered.length / PER_HALAMAN));
    const tampil = filtered.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN);

    el.jumlah.textContent = `${data.length} data UMKM tersimpan`;
    el.tbody.innerHTML = tampil.map((item, i) => `<tr>`
      + `<td>${(halaman - 1) * PER_HALAMAN + i + 1}</td>`
      + `<td><strong>${e(item.namaUsaha)}</strong><small>${e(item.sumberData)}${item.submittedBy ? ` · Oleh: ${e(item.submittedBy)}` : ''}</small></td>`
      + `<td>${e(item.jenisProduk)}</td><td>${e(item.bidangUsaha)}</td>`
      + `<td>${KU.badge(item.kategoriUtama, item.kategoriUtama)}</td>`
      + `<td>${item.tenagaKerja} orang</td><td>${KU.rupiah(item.modalUsaha)}</td><td>${e(item.kegiatanUtama)}</td>`
      + `<td>${item.labelKategori ? KU.badge(item.labelKategori, item.labelKategori) : KU.badge('Belum dilabeli', null, 'bad')}</td>`
      + `<td>${KU.badge(item.status, null, item.status === 'Sudah diperiksa' ? 'good' : 'bad')}</td>`
      + `<td><div class="row-actions">`
      + `<button data-aksi="lihat" data-id="${e(item.id)}" title="Lihat">${KU.icon('eye', 17)}</button>`
      + `<button data-aksi="edit" data-id="${e(item.id)}" title="Edit">${KU.icon('edit', 17)}</button>`
      + (bolehKelola ? `<button class="delete" data-aksi="hapus" data-id="${e(item.id)}" title="Hapus">${KU.icon('trash', 17)}</button>` : '')
      + `</div></td></tr>`).join('');

    el.kosong.hidden = tampil.length > 0;
    el.info.textContent = `Menampilkan ${tampil.length} dari ${filtered.length} data`;
    el.nomor.textContent = `${halaman} / ${totalHalaman}`;
    el.sebelumnya.disabled = halaman === 1;
    el.berikutnya.disabled = halaman === totalHalaman;
  }

  /* ---------- Filter & halaman ---------- */
  const keHalamanPertama = () => { halaman = 1; render(); };
  el.cari.addEventListener('input', keHalamanPertama);
  [el.kategori, el.label, el.status].forEach((s) => s.addEventListener('change', keHalamanPertama));
  el.sebelumnya.addEventListener('click', () => { halaman -= 1; render(); });
  el.berikutnya.addEventListener('click', () => { halaman += 1; render(); });

  /* ---------- Ikon aksi di tabel ---------- */
  el.tbody.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-aksi]');
    if (!btn) return;
    const item = data.find((x) => x.id === btn.dataset.id);
    if (!item) return;
    if (btn.dataset.aksi === 'lihat') bukaDetail(item);
    if (btn.dataset.aksi === 'edit') bukaForm(item);
    if (btn.dataset.aksi === 'hapus') hapus(item);
  });

  function hapus(item) {
    if (!bolehKelola || !confirm(`Hapus data ${item.namaUsaha}?`)) return;
    simpanData(data.filter((x) => x.id !== item.id));
    KU.notify('Data UMKM berhasil dihapus.');
    render();
  }

  /* ---------- Modal tambah / edit ---------- */
  const KOSONG = {
    namaUsaha: '', sumberData: '', jenisProduk: '', bidangUsaha: '', kategoriUtama: 'Kuliner',
    tenagaKerja: 0, modalUsaha: 0, kegiatanUtama: '', labelKategori: '', status: 'Belum diperiksa',
  };

  function bukaForm(item) {
    // Admin hanya boleh mengedit data yang sudah diajukan Pengguna.
    if (!item) return;
    sedangDiedit = item;
    const nilai = { ...item };
    document.getElementById('modalEyebrow').textContent = item ? 'Perbarui data' : 'Data baru';
    document.getElementById('modal-title').textContent = item ? 'Edit Data UMKM' : 'iformasi usaha';
    Object.keys(KOSONG).forEach((key) => { el.form.elements[key].value = nilai[key]; });
    el.form.elements.status.disabled = !bolehKelola;
    document.getElementById('statusHelper').hidden = bolehKelola;
    KU.clearFieldErrors(el.form);
    el.modal.hidden = false;
  }
  const tutupForm = () => { el.modal.hidden = true; sedangDiedit = null; };

  el.modal.querySelectorAll('[data-action="tutup-modal"]').forEach((b) => b.addEventListener('click', tutupForm));
  el.modal.addEventListener('mousedown', (ev) => { if (ev.target === el.modal) tutupForm(); });

  el.form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = el.form.elements;
    const isi = {
      namaUsaha: f.namaUsaha.value, sumberData: f.sumberData.value, jenisProduk: f.jenisProduk.value,
      bidangUsaha: f.bidangUsaha.value, kategoriUtama: f.kategoriUtama.value, tenagaKerja: Number(f.tenagaKerja.value),
      modalUsaha: Number(f.modalUsaha.value), kegiatanUtama: f.kegiatanUtama.value,
      labelKategori: f.labelKategori.value, status: f.status.value,
    };

    const errors = {};
    ['namaUsaha', 'sumberData', 'jenisProduk', 'bidangUsaha', 'kegiatanUtama'].forEach((key) => {
      if (!String(isi[key]).trim()) errors[key] = 'Kolom ini wajib diisi.';
    });
    if (isi.tenagaKerja < 0 || isi.modalUsaha < 0) errors.modalUsaha = 'Nilai tidak boleh negatif.';
    if (Object.keys(errors).length) {
      ['namaUsaha', 'sumberData', 'jenisProduk', 'bidangUsaha', 'modalUsaha', 'kegiatanUtama']
        .forEach((key) => KU.setFieldError(el.form.querySelector(`[data-field="${key}"]`), errors[key] || ''));
      return;
    }

    if (!sedangDiedit) {
      KU.notify('Admin hanya dapat mengedit data yang dikirim Pengguna.', 'error');
      return;
    }
    const item = {
      ...sedangDiedit,
      ...isi,
      id: sedangDiedit.id,
      submittedBy: sedangDiedit.submittedBy || '',
      submittedAt: sedangDiedit.submittedAt || ''
    };
    simpanData(data.map((x) => (x.id === item.id ? item : x)));
    sedangDiedit = null;
    tutupForm();
    KU.notify('Perubahan data UMKM berhasil disimpan.');
    render();
  });

  /* ---------- Modal detail ---------- */
  function bukaDetail(item) {
    const entries = [
      ['Nama usaha', item.namaUsaha], ['Sumber data', item.sumberData], ['Jenis produk', item.jenisProduk],
      ['Bidang usaha', item.bidangUsaha], ['Kategori utama', item.kategoriUtama],
      ['Jumlah tenaga kerja', `${item.tenagaKerja} orang`], ['Modal usaha', KU.rupiah(item.modalUsaha)],
      ['Kegiatan utama', item.kegiatanUtama], ['Label kategori aktual', item.labelKategori || 'Belum dilabeli'], ['Status data', item.status], ['Diajukan oleh', item.submittedBy || 'Data lama'],
    ];
    document.getElementById('detailNama').textContent = item.namaUsaha;
    document.getElementById('detailIsi').innerHTML = entries
      .map(([a, b]) => `<div><dt>${KU.escapeHtml(a)}</dt><dd>${KU.escapeHtml(b)}</dd></div>`).join('');
    el.detail.hidden = false;
  }
  el.detail.querySelectorAll('[data-action="tutup-detail"]').forEach((b) =>
    b.addEventListener('click', () => { el.detail.hidden = true; }));

  render();
}
