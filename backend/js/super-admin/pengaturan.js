/* =====================================================
   SUPER ADMIN — Pengaturan Sistem
   Saklar disimpan ke localStorage saat tombol Simpan ditekan.
   ===================================================== */

(() => {
  if (!KU.guard(['superadmin'])) return;

  const BAWAAN = { notifications: true, compactTables: false, autoValidate: true };
  let settings;
  try { settings = JSON.parse(localStorage.getItem(KU.STORAGE.settings) || JSON.stringify(BAWAAN)); }
  catch { settings = { ...BAWAAN }; }

  const switches = document.querySelectorAll('[data-setting]');
  function render() {
    switches.forEach((btn) => {
      const on = Boolean(settings[btn.dataset.setting]);
      btn.className = `switch ${on ? 'on' : ''}`;
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  switches.forEach((btn) => btn.addEventListener('click', () => {
    settings = { ...settings, [btn.dataset.setting]: !settings[btn.dataset.setting] };
    render();
  }));

  document.querySelector('[data-action="simpan"]').addEventListener('click', () => {
    localStorage.setItem(KU.STORAGE.settings, JSON.stringify(settings));
    KU.notify('Pengaturan lokal berhasil disimpan.');
  });

  render();
})();
