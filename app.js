/**
 * ============================================================================
 * APLIKASI UTAMA — PERENCANAAN BERBASIS DATA (PBD) & DRAFT KERTAS KERJA ARKAS
 * Versi    : 2.0 (Dialog Konfirmasi Modern, Multi-Pilih Inspirasi RKJP,
 *            Blok Otomatis RKJP->ARKAS PBD, Belanja Katalog PBD, Opsi TTD Cetak,
 *            Profil Pengawas & Komite, Pratinjau Impor Rapor, Tombol Ikon Aksi)
 * Frontend : GitHub Pages (Modular Vanilla JS + Chart.js + SheetJS)
 * Backend  : Google Apps Script Web App
 * Database : Google Sheets (db_arkas — 15 Tab)
 * Regulasi : Permendikdasmen Nomor 8 Tahun 2026
 * ============================================================================
 */
(() => {
  const API_URL = 'https://script.google.com/macros/s/AKfycbzBNCfqYNg1tWZ-BrKoA7DLuQN8EWAMj9dHerB7Rbv6hOXmqhSgHJSJrzq0wdZv6UcT2w/exec';
  const SESSION_KEY = 'pbd_arkas_session_v1';
  const THEME_KEY = 'pbd_arkas_theme_v1';

  const MONTH_KEYS = [
    'vol_jan', 'vol_feb', 'vol_mar', 'vol_apr', 'vol_mei', 'vol_jun',
    'vol_jul', 'vol_agu', 'vol_sep', 'vol_okt', 'vol_nov', 'vol_des'
  ];
  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  // 8 Standar Nasional Pendidikan (01. SKL selalu dimunculkan dengan nilai Rp 0)
  const STANDAR_8 = [
    { kode: '01.', nama: 'Standar Kompetensi Lulusan' },
    { kode: '02.', nama: 'Standar Isi' },
    { kode: '03.', nama: 'Standar Proses' },
    { kode: '04.', nama: 'Standar Tenaga Kependidikan' },
    { kode: '05.', nama: 'Standar Sarana dan Prasarana' },
    { kode: '06.', nama: 'Standar Pengelolaan' },
    { kode: '07.', nama: 'Standar Pembiayaan' },
    { kode: '08.', nama: 'Standar Penilaian Pendidikan' }
  ];

  // Ikon SVG Tajam
  const ICONS = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
  };

  const appState = {
    auth: null,
    user: null,
    sekolah: null,
    master: null,
    schoolData: {
      laporan_rapor: [],
      rekom_prioritas: [],
      lembar_kerja_rkjp: [],
      lembar_kerja_arkas: [],
      draft_kk_arkas: []
    },
    kegMap: {},
    rekMap: {},
    currentView: 'dashboard',
    activeKkMonth: 'ALL',
    panduanCategory: 'ALL',
    adminUsers: [],
    pendingPrintTask: null,    // { docType: 'rkjp'|'arkas_pbd', format: 'pdf'|'excel' }
    pendingImportRapor: null,  // hasil parse Excel sebelum konfirmasi simpan
    currentInspirasiItems: [], // butir inspirasi aktif pada modal RKJP
    charts: {
      dashMonthly: null,
      kkMonthly: null,
      reviewStandar: null
    }
  };

  const $ = (id) => document.getElementById(id);

  /* ==========================================================================
     UTILITIES (FORMAT, TOAST, LOADING, CLIPBOARD, MODERN CONFIRM, API)
     ========================================================================== */
  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtRp(n) {
    const val = Math.round(num(n));
    const neg = val < 0 ? '-' : '';
    return neg + 'Rp ' + Math.abs(val).toLocaleString('id-ID');
  }

  function fmtPct(v) {
    return (Number.isFinite(v) ? v : 0).toFixed(1).replace('.', ',') + '%';
  }

  function setLoading(show, text = 'Memproses data...') {
    const ov = $('loadingOverlay');
    if (!ov) return;
    if ($('loadingText')) $('loadingText').textContent = text;
    ov.classList.toggle('hidden', !show);
  }

  function toast(message, type = 'info') {
    const container = $('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3500);
  }
  window.PBDToast = toast;

  /**
   * Dialog Konfirmasi Modern (menggantikan 100% confirm() bawaan browser)
   */
  let activeConfirmResolver = null;

  function confirmDialog({
    title = 'Konfirmasi Tindakan',
    message = 'Apakah Anda yakin ingin melanjutkan?',
    detail = '',
    okText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    tone = 'danger' // 'danger' | 'warning' | 'info' | 'success'
  } = {}) {
    return new Promise((resolve) => {
      const modal = $('modalConfirm');
      if (!modal) {
        resolve(window.confirm(message));
        return;
      }

      if (activeConfirmResolver) {
        activeConfirmResolver(false);
        activeConfirmResolver = null;
      }

      const iconWrap = $('confirmIconWrap');
      const titleEl = $('confirmTitle');
      const msgEl = $('confirmMessage');
      const detailEl = $('confirmDetailBox');
      const okBtn = $('btnConfirmOk');
      const cancelBtn = $('btnConfirmCancel');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (detailEl) {
        if (detail) {
          detailEl.textContent = detail;
          detailEl.classList.remove('hidden');
        } else {
          detailEl.textContent = '';
          detailEl.classList.add('hidden');
        }
      }

      if (iconWrap) {
        iconWrap.className = `confirm-icon ${tone}`;
        iconWrap.innerHTML = tone === 'danger' ? ICONS.trash : (tone === 'success' ? ICONS.check : (tone === 'info' ? ICONS.info : ICONS.warn));
      }

      if (okBtn) {
        okBtn.textContent = okText;
        okBtn.className = `btn ${tone === 'danger' ? 'btn-danger' : (tone === 'success' ? 'btn-success' : 'btn-primary')}`;
      }
      if (cancelBtn) cancelBtn.textContent = cancelText;

      const finish = (result) => {
        modal.classList.add('hidden');
        activeConfirmResolver = null;
        resolve(result);
      };

      activeConfirmResolver = finish;
      if (okBtn) okBtn.onclick = () => finish(true);
      if (cancelBtn) cancelBtn.onclick = () => finish(false);
      modal.onclick = (e) => { if (e.target === modal) finish(false); };

      modal.classList.remove('hidden');
      okBtn?.focus();
    });
  }

  async function copyText(text, label = '') {
    const clean = String(text || '').trim();
    if (!clean) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(clean);
      } else {
        const ta = document.createElement('textarea');
        ta.value = clean;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast(`Disalin${label ? ' (' + label + ')' : ''}: ${clean.slice(0, 60)}${clean.length > 60 ? '...' : ''}`, 'success');
    } catch (e) {
      toast('Gagal menyalin ke clipboard.', 'error');
    }
  }

  async function apiCall(action, payload = {}, showLoader = true, loaderText = 'Memproses...') {
    if (showLoader) setLoading(true, loaderText);
    try {
      const fullPayload = Object.assign({}, payload);
      if (appState.auth && !fullPayload.auth) {
        fullPayload.auth = {
          npsn: appState.auth.npsn,
          password: appState.auth.password
        };
      }
      if (appState.auth && !fullPayload.tahun_anggaran) {
        fullPayload.tahun_anggaran = appState.auth.tahun_anggaran || '2027';
      }

      const resp = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, payload: fullPayload }),
        redirect: 'follow'
      });

      const rawText = await resp.text();
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (e) {
        throw new Error('Respons server tidak valid. Pastikan Web App Apps Script sudah di-deploy dengan akses "Siapa saja".');
      }

      if (!parsed.ok) {
        throw new Error(parsed.error || 'Terjadi kesalahan pada server.');
      }
      return parsed.data;
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  /* ==========================================================================
     TEMA GELAP / TERANG
     ========================================================================== */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(THEME_KEY, next);
        if (appState.master) {
          if (appState.currentView === 'dashboard') renderDashboard();
          if (appState.currentView === 'draft_kk') renderDraftKkMonthlyChart();
          if (appState.currentView === 'review') renderReviewView();
        }
      });
    });
  }

  function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: isDark ? '#cbd5e1' : '#475569',
      grid: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)'
    };
  }

  /* ==========================================================================
     INISIALISASI & BIND EVENT GLOBAL
     ========================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    bindAuthEvents();
    bindNavigationEvents();
    bindModalCloseEvents();
    bindPrintOptionsEvents();
    bindRaporEvents();
    bindRkjpEvents();
    bindArkasPbdEvents();
    bindDraftKkEvents();
    bindReviewEvents();
    bindAsistenEvents();
    bindProfilAdminEvents();
    bindPanduanEvents();

    if (window.PBDCatalog) {
      window.PBDCatalog.init({
        apiCall,
        toast,
        fmtRp,
        confirmDialog,
        getMaster: () => appState.master,
        getSekolah: () => appState.sekolah || {},
        getDraftKk: () => appState.schoolData.draft_kk_arkas || [],
        setDraftKk: (rows) => { appState.schoolData.draft_kk_arkas = rows || []; },
        getRekeningLabel: (kode) => appState.rekMap[kode]?.rincian_objek || '',
        onDataChanged: () => renderAllActiveViews(),
        reloadSchoolData: () => reloadSchoolData(false)
      });
    }

    tryAutoLogin();
  });

  function bindModalCloseEvents() {
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.closeModal;
        $(target)?.classList.add('hidden');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activeConfirmResolver) {
          activeConfirmResolver(false);
          return;
        }
        [
          'modalRkjp', 'modalArkasPbd', 'modalPushDraft', 'modalEditDraftKk',
          'modalPrintOptions', 'modalImportRaporPreview'
        ].forEach(id => $(id)?.classList.add('hidden'));
        $('drawerPanduan')?.classList.add('hidden');
      }
    });
  }

  /* ==========================================================================
     1. AUTENTIKASI (LOGIN, REGISTRASI, AUTO-LOGIN, LOGOUT)
     ========================================================================== */
  function bindAuthEvents() {
    document.querySelectorAll('.auth-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.authTab;
        $('loginForm')?.classList.toggle('hidden', mode !== 'login');
        $('registerForm')?.classList.toggle('hidden', mode !== 'register');
      });
    });

    $('loginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const npsn = ($('loginNpsn')?.value || '').trim();
      const password = $('loginPassword')?.value || '';
      const tahun = $('loginTahun')?.value || '2027';
      await performLogin(npsn, password, tahun);
    });

    $('btnCheckNpsn')?.addEventListener('click', async () => {
      const npsn = ($('regNpsn')?.value || '').trim();
      if (!npsn) {
        toast('Masukkan NPSN terlebih dahulu.', 'warning');
        return;
      }
      try {
        const info = await apiCall('checkSchoolByNpsn', { npsn, tahun_anggaran: '2027' }, true, 'Memeriksa NPSN pada data pagu...');
        const prev = $('regSchoolPreview');
        if (prev) {
          prev.classList.remove('hidden');
          prev.innerHTML = `
            <strong>${esc(info.nama_sekolah)}</strong> (${esc(info.status_sekolah)})<br>
            NPSN: <code>${esc(info.npsn)}</code> &bull; ${esc(info.kecamatan)}<br>
            Jumlah Murid: <strong>${info.jumlah_murid}</strong> &bull; Pagu TA ${esc(info.tahun_anggaran)}: <strong>${fmtRp(info.pagu)}</strong>
            ${info.sudah_terdaftar ? `<div style="margin-top:6px;color:var(--danger);font-weight:700">Sekolah ini sudah terdaftar (Status akun: ${esc(info.status_akun)}).</div>` : ''}
          `;
        }
        $('regFieldsGroup')?.classList.toggle('hidden', !!info.sudah_terdaftar);
      } catch (err) {
        $('regSchoolPreview')?.classList.add('hidden');
        $('regFieldsGroup')?.classList.add('hidden');
        toast(err.message, 'error');
      }
    });

    $('registerForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        npsn: ($('regNpsn')?.value || '').trim(),
        password: $('regPassword')?.value || '',
        kepala_sekolah: ($('regKepsek')?.value || '').trim(),
        nip_kepala_sekolah: ($('regNipKepsek')?.value || '').trim(),
        bendahara: ($('regBendahara')?.value || '').trim(),
        nip_bendahara: ($('regNipBendahara')?.value || '').trim()
      };
      try {
        const res = await apiCall('registerSchool', payload, true, 'Mengirim pendaftaran sekolah...');
        toast(res.message || 'Pendaftaran berhasil! Status akun pending menunggu persetujuan admin.', 'success');
        $('registerForm').reset();
        $('regSchoolPreview')?.classList.add('hidden');
        $('regFieldsGroup')?.classList.add('hidden');
        document.querySelector('.auth-tab[data-auth-tab="login"]')?.click();
        if ($('loginNpsn')) $('loginNpsn').value = payload.npsn;
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('btnLogout')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Keluar dari Akun Sekolah?',
        message: 'Sesi kerja Anda pada perangkat ini akan diakhiri. Data yang sudah disimpan tetap aman di database.',
        detail: `${appState.sekolah?.nama_sekolah || ''} (NPSN ${appState.sekolah?.npsn || '-'})`,
        okText: 'Ya, Keluar',
        tone: 'warning'
      });
      if (!ok) return;

      localStorage.removeItem(SESSION_KEY);
      appState.auth = null;
      appState.user = null;
      appState.sekolah = null;
      appState.master = null;
      $('appShell')?.classList.add('hidden');
      $('authView')?.classList.remove('hidden');
      document.title = 'Perencanaan Berbasis Data (PBD)';
      toast('Anda telah keluar dari aplikasi.', 'info');
    });
  }

  async function tryAutoLogin() {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      if (saved && saved.npsn && saved.password) {
        await performLogin(saved.npsn, saved.password, saved.tahun_anggaran || '2027', true);
      }
    } catch (e) {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  async function performLogin(npsn, password, tahun, isSilentRestore = false) {
    try {
      const loginRes = await apiCall('login', { npsn, password, tahun_anggaran: tahun }, true, 'Memverifikasi akun sekolah...');
      appState.auth = { npsn, password, tahun_anggaran: tahun };
      appState.user = loginRes.user;
      appState.sekolah = loginRes.sekolah;
      localStorage.setItem(SESSION_KEY, JSON.stringify(appState.auth));

      const boot = await apiCall('getBootstrapData', { tahun_anggaran: tahun }, true, 'Memuat data master, regulasi BOS & Rapor...');
      applyBootstrapData(boot);

      $('authView')?.classList.add('hidden');
      $('appShell')?.classList.remove('hidden');
      switchView('dashboard');

      if (!isSilentRestore) {
        toast(`Selamat datang, ${appState.sekolah.nama_sekolah}!`, 'success');
      }
    } catch (err) {
      if (isSilentRestore) {
        localStorage.removeItem(SESSION_KEY);
      } else {
        toast(err.message, 'error');
      }
    }
  }

  function applyBootstrapData(boot) {
    if (boot.sekolah) appState.sekolah = Object.assign({}, appState.sekolah || {}, boot.sekolah);
    appState.master = boot.master || {};
    appState.schoolData = boot.school_data || appState.schoolData;

    appState.kegMap = {};
    (appState.master.referensi_reguler || []).forEach(k => { appState.kegMap[k.kode_kegiatan] = k; });
    appState.rekMap = {};
    (appState.master.rekening_operasi || []).forEach(r => { appState.rekMap[r.kode_rekening] = r; });
    (appState.master.rekening_modal || []).forEach(r => { appState.rekMap[r.kode_rekening] = r; });

    updateSchoolChrome();
    renderPanduanDrawer();
    renderAllActiveViews();
  }

  function updateSchoolChrome() {
    const s = appState.sekolah || {};
    const u = appState.user || {};
    const nama = s.nama_sekolah || 'Satuan Pendidikan';
    const fullTitle = `Perencanaan Berbasis Data (PBD) ${nama}`;

    document.title = fullTitle;
    if ($('topHeaderTitle')) $('topHeaderTitle').textContent = fullTitle;
    if ($('topHeaderSubtitle')) {
      $('topHeaderSubtitle').textContent = `BOSP Reguler TA ${s.tahun_anggaran || '2027'} • NPSN ${s.npsn || '-'} • ${s.status_sekolah || 'Negeri'}`;
    }
    if ($('sidebarAppTitle')) $('sidebarAppTitle').textContent = `PBD ${nama}`;
    if ($('sidebarNpsnBadge')) $('sidebarNpsnBadge').textContent = `NPSN ${s.npsn || '-'} (${u.role || 'sekolah'})`;
    if ($('sidebarNamaSekolah')) $('sidebarNamaSekolah').textContent = nama;
    if ($('sidebarStatusSekolah')) {
      $('sidebarStatusSekolah').textContent = s.status_sekolah || 'Negeri';
      $('sidebarStatusSekolah').className = `badge ${String(s.status_sekolah).toLowerCase() === 'swasta' ? 'badge-warning' : 'badge-info'}`;
    }
    if ($('sidebarTahunBadge')) $('sidebarTahunBadge').textContent = `TA ${s.tahun_anggaran || '2027'}`;
    if ($('sidebarPaguInfo')) $('sidebarPaguInfo').textContent = `Pagu: ${fmtRp(s.pagu)}`;

    $('navAdminBtn')?.classList.toggle('hidden', u.role !== 'admin');
  }

  async function reloadSchoolData(showToastMsg = true) {
    try {
      const data = await apiCall('getSchoolData', {}, true, 'Menyegarkan data sekolah...');
      appState.schoolData = data;
      renderAllActiveViews();
      if (showToastMsg) toast('Data sekolah berhasil disegarkan.', 'success');
    } catch (err) {
      toast('Gagal menyegarkan data: ' + err.message, 'error');
    }
  }

  /* ==========================================================================
     NAVIGASI SIDEBAR & MOBILE
     ========================================================================== */
  function bindNavigationEvents() {
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        switchView(btn.dataset.view);
        closeMobileSidebar();
      });
    });

    $('btnOpenSidebar')?.addEventListener('click', () => {
      $('sidebar')?.classList.add('open');
      $('sidebarBackdrop')?.classList.remove('hidden');
    });
    $('btnCloseSidebar')?.addEventListener('click', closeMobileSidebar);
    $('sidebarBackdrop')?.addEventListener('click', closeMobileSidebar);

    $('btnRefreshData')?.addEventListener('click', () => reloadSchoolData(true));
    $('btnGoReviewFromKk')?.addEventListener('click', () => switchView('review'));
    $('btnGoAsistenFromKk')?.addEventListener('click', () => switchView('asisten'));
  }

  function closeMobileSidebar() {
    $('sidebar')?.classList.remove('open');
    $('sidebarBackdrop')?.classList.add('hidden');
  }

  function switchView(viewName) {
    appState.currentView = viewName;
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('hidden', sec.id !== `view-${viewName}`);
    });
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAllActiveViews() {
    renderDashboard();
    renderRaporView();
    renderRkjpView();
    renderArkasPbdView();
    renderDraftKkView();
    renderReviewView();
    renderAsistenView();
    renderProfilView();
  }

  function renderCurrentView() {
    switch (appState.currentView) {
      case 'dashboard': renderDashboard(); break;
      case 'rapor': renderRaporView(); break;
      case 'rkjp': renderRkjpView(); break;
      case 'arkas_pbd': renderArkasPbdView(); break;
      case 'draft_kk': renderDraftKkView(); break;
      case 'review': renderReviewView(); break;
      case 'asisten': renderAsistenView(); break;
      case 'profil': renderProfilView(); break;
      case 'admin': loadAdminUsers(); break;
    }
  }

  /* ==========================================================================
     MODAL OPSI PENANDATANGAN & CETAK (RKJP & LEMBAR KERJA ARKAS PBD)
     ========================================================================== */
  function bindPrintOptionsEvents() {
    $('btnPrintGoProfil')?.addEventListener('click', () => {
      $('modalPrintOptions')?.classList.add('hidden');
      switchView('profil');
    });

    $('btnProceedPrintOpt')?.addEventListener('click', () => {
      const task = appState.pendingPrintTask;
      if (!task) return;

      const signSelection = {
        pengawas: !!$('sigChkPengawas')?.checked,
        komite: !!$('sigChkKomite')?.checked,
        kepsek: !!$('sigChkKepsek')?.checked,
        bendahara: !!$('sigChkBendahara')?.checked
      };

      const printOptions = {
        signers: signSelection,
        signatories: signSelection,
        tempat: ($('printOptTempat')?.value || '').trim(),
        tanggal: ($('printOptTanggal')?.value || '').trim()
      };

      $('modalPrintOptions')?.classList.add('hidden');
      appState.pendingPrintTask = null;

      if (task.docType === 'rkjp') {
        if (task.format === 'pdf') {
          window.PBDExport.printRkjpPdf(appState.schoolData.lembar_kerja_rkjp, appState.sekolah, appState.user, printOptions);
        } else {
          window.PBDExport.exportRkjpExcel(appState.schoolData.lembar_kerja_rkjp, appState.sekolah, appState.user, printOptions);
        }
      } else if (task.docType === 'arkas_pbd') {
        if (task.format === 'pdf') {
          window.PBDExport.printArkasPbdPdf(
            appState.schoolData.lembar_kerja_arkas,
            appState.schoolData.lembar_kerja_rkjp,
            appState.kegMap,
            appState.rekMap,
            appState.sekolah,
            appState.user,
            printOptions
          );
        } else {
          window.PBDExport.exportArkasPbdExcel(
            appState.schoolData.lembar_kerja_arkas,
            appState.schoolData.lembar_kerja_rkjp,
            appState.kegMap,
            appState.rekMap,
            appState.sekolah,
            appState.user,
            printOptions
          );
        }
      }
    });
  }

  function openPrintOptionsModal(docType, format) {
    const list = docType === 'rkjp'
      ? (appState.schoolData.lembar_kerja_rkjp || [])
      : (appState.schoolData.lembar_kerja_arkas || []);

    if (list.length === 0) {
      toast(
        docType === 'rkjp'
          ? 'Belum ada data Lembar Kerja RKJP untuk dicetak/diekspor.'
          : 'Belum ada rincian belanja pada Lembar Kerja ARKAS (Berbasis PBD) untuk dicetak/diekspor.',
        'warning'
      );
      return;
    }

    appState.pendingPrintTask = { docType, format };
    const u = appState.user || {};

    const docLabel = docType === 'rkjp' ? 'Lembar Kerja RKJP' : 'Lembar Kerja ARKAS (Berbasis PBD)';
    const fmtLabel = format === 'pdf' ? 'Cetak / Simpan PDF (A4 Landscape)' : 'Ekspor Excel (.xlsx)';

    if ($('printOptTitle')) $('printOptTitle').textContent = `${fmtLabel} — ${docLabel}`;
    if ($('printOptSubtitle')) $('printOptSubtitle').textContent = 'Pilih pihak yang menandatangani dokumen. Tempat & tanggal boleh dikosongkan.';
    if ($('btnProceedPrintOpt')) $('btnProceedPrintOpt').textContent = format === 'pdf' ? 'Buka Pratinjau PDF' : 'Unduh File Excel';

    if ($('sigPreviewPengawas')) {
      $('sigPreviewPengawas').textContent = u.nama_pengawas
        ? `${u.nama_pengawas}${u.nip_pengawas ? ' (NIP. ' + u.nip_pengawas + ')' : ''}`
        : 'Nama dikosongkan (tulis manual)';
    }
    if ($('sigPreviewKomite')) {
      $('sigPreviewKomite').textContent = u.nama_komite || 'Nama dikosongkan (tulis manual)';
    }
    if ($('sigPreviewKepsek')) {
      $('sigPreviewKepsek').textContent = u.kepala_sekolah
        ? `${u.kepala_sekolah}${u.nip_kepala_sekolah ? ' (NIP. ' + u.nip_kepala_sekolah + ')' : ''}`
        : '-';
    }
    if ($('sigPreviewBendahara')) {
      $('sigPreviewBendahara').textContent = u.bendahara
        ? `${u.bendahara}${u.nip_bendahara ? ' (NIP. ' + u.nip_bendahara + ')' : ''}`
        : '-';
    }

    $('modalPrintOptions')?.classList.remove('hidden');
  }

  /* ==========================================================================
     MESIN KALKULASI PAGU, BULANAN & KEPATUHAN JUKNIS PERMENDIKDASMEN 8/2026
     ========================================================================== */
  function computeBudgetMetrics() {
    const pagu = num(appState.sekolah?.pagu);
    const rows = appState.schoolData.draft_kk_arkas || [];

    const monthlyTotals = new Array(12).fill(0);
    let totalUsed = 0;
    let totalTahap1 = 0;
    let totalTahap2 = 0;
    let totalOperasi = 0;
    let totalModal = 0;

    rows.forEach(r => {
      const harga = num(r.harga_satuan);
      MONTH_KEYS.forEach((mk, idx) => {
        monthlyTotals[idx] += Math.round(num(r[mk]) * harga);
      });
      totalUsed += num(r.total_anggaran);
      totalTahap1 += num(r.total_tahap_1);
      totalTahap2 += num(r.total_tahap_2);
      if (String(r.jenis_belanja).toLowerCase() === 'modal') totalModal += num(r.total_anggaran);
      else totalOperasi += num(r.total_anggaran);
    });

    const remaining = pagu - totalUsed;
    const pctUsed = pagu > 0 ? (totalUsed / pagu) * 100 : 0;

    const rules = (appState.master && appState.master.regulasi_proporsi) || [];
    const compliance = rules.map(rule => {
      let amount = 0;
      let denom = pagu;

      if (rule.dasar_filter === 'kode_kegiatan') {
        const targets = String(rule.target_kode || '').split(',').map(s => s.trim()).filter(Boolean);
        amount = rows
          .filter(r => targets.includes(r.kode_kegiatan))
          .reduce((s, r) => s + num(r.total_anggaran), 0);
      } else if (rule.dasar_filter === 'sub_program') {
        const targetSub = String(rule.target_kode || '').trim().toLowerCase();
        amount = rows
          .filter(r => {
            const k = appState.kegMap[r.kode_kegiatan];
            return k && String(k.sub_program || '').trim().toLowerCase() === targetSub;
          })
          .reduce((s, r) => s + num(r.total_anggaran), 0);
      } else if (rule.dasar_filter === 'tahap_1') {
        amount = totalTahap1;
        denom = pagu * 0.5;
      } else if (rule.dasar_filter === 'total_anggaran') {
        amount = totalUsed;
        denom = pagu;
      }

      const actualPct = denom > 0 ? (amount / denom) * 100 : 0;
      const limit = num(rule.persentase);
      let isOk = true;
      let severity = 'ok';
      if (rule.operator === 'MIN') {
        isOk = actualPct >= limit;
        if (!isOk) severity = 'warn';
      } else if (rule.operator === 'MAX') {
        isOk = actualPct <= limit;
        if (!isOk) severity = 'danger';
      }

      const labelMap = {
        BUKU_PERPUS: 'Penyediaan Buku Perpustakaan',
        PEMELIHARAAN_SARPRAS: 'Pemeliharaan Sarpras Sekolah',
        HONOR: `Pembayaran Honor (${appState.sekolah?.status_sekolah || 'Negeri'})`,
        TAHAP_1_SERAPAN: 'Serapan Tahap I (dari Dana Tahap I)',
        TOTAL_PAGU: 'Batas Total Pagu BOSP'
      };

      return {
        rule,
        label: labelMap[rule.kategori_aturan] || rule.kategori_aturan,
        amount,
        denom,
        actualPct,
        limit,
        isOk,
        severity
      };
    });

    return {
      pagu,
      totalUsed,
      remaining,
      pctUsed,
      totalTahap1,
      totalTahap2,
      totalOperasi,
      totalModal,
      monthlyTotals,
      compliance
    };
  }

  function renderComplianceCardHtml(c, compact = false) {
    const barPct = Math.min(100, Math.max(0, c.limit > 0 ? (c.actualPct / (c.rule.operator === 'MIN' ? c.limit : Math.max(c.limit, c.actualPct))) * 100 : 0));
    const badgeClass = c.isOk ? 'badge-success' : (c.severity === 'danger' ? 'badge-danger' : 'badge-warning');
    const badgeText = c.isOk ? 'Memenuhi' : (c.rule.operator === 'MIN' ? 'Di Bawah Batas' : 'Melebihi Batas');
    const opSym = c.rule.operator === 'MIN' ? '&ge;' : '&le;';

    return `
      <div class="comp-card ${c.severity}">
        <div class="comp-head">
          <span>${esc(c.label)}</span>
          <span class="badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="comp-nums">
          <strong>${fmtPct(c.actualPct)} (${fmtRp(c.amount)})</strong>
          <span>Target ${opSym} ${c.limit}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${barPct.toFixed(1)}%"></div>
        </div>
        ${!compact ? `<div class="comp-msg">${c.isOk ? esc(c.rule.dasar_hukum) : esc(c.rule.pesan_peringatan)}</div>` : ''}
      </div>
    `;
  }

  /* ==========================================================================
     VIEW 1: DASBOR & ANALITIK
     ========================================================================== */
  function renderDashboard() {
    if (!appState.sekolah) return;
    const m = computeBudgetMetrics();

    if ($('dashKpiGrid')) {
      $('dashKpiGrid').innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">Pagu Dana BOSP Reguler ${esc(appState.sekolah.tahun_anggaran)}</div>
          <div class="kpi-value">${fmtRp(m.pagu)}</div>
          <div class="kpi-sub">${appState.sekolah.jumlah_murid || 0} Murid &bull; ${esc(appState.sekolah.kecamatan || '-')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sudah Dianggarkan</div>
          <div class="kpi-value" style="color:var(--link)">${fmtRp(m.totalUsed)}</div>
          <div class="kpi-sub">${fmtPct(m.pctUsed)} dari Pagu (${(appState.schoolData.draft_kk_arkas || []).length} rincian belanja)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Belum Dianggarkan (Sisa Pagu)</div>
          <div class="kpi-value" style="color:${m.remaining < 0 ? 'var(--danger)' : 'var(--success)'}">${fmtRp(m.remaining)}</div>
          <div class="kpi-sub">${m.remaining < 0 ? 'Soft Warning: Melebihi pagu!' : 'Ruang anggaran masih tersedia'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Proporsi Tahap I vs Tahap II</div>
          <div class="kpi-value" style="font-size:16.5px">${fmtRp(m.totalTahap1)} / ${fmtRp(m.totalTahap2)}</div>
          <div class="kpi-sub">Operasi: ${fmtRp(m.totalOperasi)} &bull; Modal: ${fmtRp(m.totalModal)}</div>
        </div>
      `;
    }

    if ($('dashStatusBadge')) {
      $('dashStatusBadge').textContent = `Sekolah ${appState.sekolah.status_sekolah || 'Negeri'}`;
    }

    if ($('dashComplianceGrid')) {
      $('dashComplianceGrid').innerHTML = m.compliance.map(c => renderComplianceCardHtml(c, false)).join('');
    }

    renderBarChart('dashMonthly', 'dashMonthlyChart', m.monthlyTotals);

    const sd = appState.schoolData;
    const rkjpBiaya = (sd.lembar_kerja_rkjp || []).filter(r => r.membutuhkan_biaya === 'Ya').length;
    const doneArkas = (sd.draft_kk_arkas || []).filter(r => r.sudah_input_arkas === 'YA').length;
    const totalDraft = (sd.draft_kk_arkas || []).length;
    if ($('dashQuickProgress')) {
      $('dashQuickProgress').innerHTML = `
        <div class="quick-prog-item">
          <div>
            <strong>1. Rapor Pendidikan &amp; Rekomendasi</strong>
            <div class="muted">${(sd.rekom_prioritas || []).length} rekomendasi prioritas &bull; ${(sd.laporan_rapor || []).length} baris indikator</div>
          </div>
          <button type="button" class="btn btn-secondary btn-xs" data-jump="rapor">Buka</button>
        </div>
        <div class="quick-prog-item">
          <div>
            <strong>2. Lembar Kerja RKJP</strong>
            <div class="muted">${(sd.lembar_kerja_rkjp || []).length} kegiatan benahi disusun (${rkjpBiaya} berbiaya)</div>
          </div>
          <button type="button" class="btn btn-secondary btn-xs" data-jump="rkjp">Buka</button>
        </div>
        <div class="quick-prog-item">
          <div>
            <strong>3. Lembar Kerja ARKAS PBD</strong>
            <div class="muted">${rkjpBiaya} blok kegiatan RKJP &bull; ${(sd.lembar_kerja_arkas || []).length} rincian belanja PBD</div>
          </div>
          <button type="button" class="btn btn-secondary btn-xs" data-jump="arkas_pbd">Buka</button>
        </div>
        <div class="quick-prog-item">
          <div>
            <strong>4. Draft Kertas Kerja RKAS</strong>
            <div class="muted">${totalDraft} rincian belanja (${(sd.draft_kk_arkas || []).filter(r => r.sumber_program === 'PRIORITAS_PBD').length} PBD, ${(sd.draft_kk_arkas || []).filter(r => r.sumber_program !== 'PRIORITAS_PBD').length} Rutin/Guru)</div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" data-jump="draft_kk">Susun</button>
        </div>
        <div class="quick-prog-item">
          <div>
            <strong>5. Asisten Input ARKAS Resmi</strong>
            <div class="muted">${doneArkas} / ${totalDraft} baris sudah dicentang selesai diinput</div>
          </div>
          <button type="button" class="btn btn-secondary btn-xs" data-jump="asisten">Salin</button>
        </div>
      `;
      $('dashQuickProgress').querySelectorAll('[data-jump]').forEach(b => {
        b.addEventListener('click', () => switchView(b.dataset.jump));
      });
    }
  }

  function renderBarChart(chartKey, canvasId, monthlyTotals, onClickMonth = null) {
    if (typeof Chart === 'undefined') return;
    const canvas = $(canvasId);
    if (!canvas) return;

    if (appState.charts[chartKey]) {
      appState.charts[chartKey].destroy();
      appState.charts[chartKey] = null;
    }

    const colors = getChartColors();
    const bgColors = monthlyTotals.map((_, i) => i < 6 ? 'rgba(37, 99, 235, 0.8)' : 'rgba(5, 150, 105, 0.8)');

    appState.charts[chartKey] = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: MONTH_SHORT,
        datasets: [{
          label: 'Anggaran Bulanan (Rp)',
          data: monthlyTotals,
          backgroundColor: bgColors,
          borderRadius: 6,
          maxBarThickness: 36
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, elements) => {
          if (onClickMonth && elements.length > 0) {
            onClickMonth(elements[0].index);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${fmtRp(ctx.raw)}`
            }
          }
        },
        scales: {
          x: {
            ticks: { color: colors.text, font: { weight: '600' } },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: colors.text,
              callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + ' Jt' : (v >= 1000 ? (v / 1000).toFixed(0) + ' Rb' : v)
            },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  /* ==========================================================================
     VIEW 2: RAPOR PENDIDIKAN, REKOMENDASI PRIORITAS & PRATINJAU IMPOR EXCEL
     ========================================================================== */
  function bindRaporEvents() {
    document.querySelectorAll('#raporSubTabs .pill-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#raporSubTabs .pill-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.raporTab;
        $('raporRekomPanel')?.classList.toggle('hidden', tab !== 'rekom');
        $('raporLaporanPanel')?.classList.toggle('hidden', tab !== 'laporan');
      });
    });

    $('raporSearchInput')?.addEventListener('input', renderRaporView);

    $('inputImportRapor')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        setLoading(true, 'Membaca & memvalidasi struktur file Excel Rapor Pendidikan...');
        const parsed = await window.PBDExport.parseRaporExcelFile(file);
        setLoading(false);
        appState.pendingImportRapor = parsed;
        openImportRaporPreviewModal(parsed);
      } catch (err) {
        setLoading(false);
        toast('Gagal membaca Excel Rapor: ' + err.message, 'error');
      }
    });

    $('btnConfirmImportRapor')?.addEventListener('click', async () => {
      const parsed = appState.pendingImportRapor;
      if (!parsed) return;
      try {
        $('modalImportRaporPreview')?.classList.add('hidden');
        await apiCall('importRaporData', {
          laporan_rapor: parsed.laporan_rapor,
          rekom_prioritas: parsed.rekom_prioritas
        }, true, 'Mengunggah data Rapor Pendidikan ke database...');

        appState.pendingImportRapor = null;
        toast('Data Rapor Pendidikan berhasil diimpor dengan aman!', 'success');
        await reloadSchoolData(false);
      } catch (err) {
        toast('Gagal menyimpan impor Rapor: ' + err.message, 'error');
      }
    });
  }

  function openImportRaporPreviewModal(parsed) {
    const meta = parsed.meta || {};
    const summaryEl = $('importPreviewSummary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <strong>File:</strong> ${esc(meta.fileName || '-')} &bull; <strong>Target:</strong> ${esc(appState.sekolah?.nama_sekolah || '')} (TA ${esc(appState.sekolah?.tahun_anggaran || '2027')})<br>
        <strong>Sheet Rekomendasi Prioritas:</strong> <code>${esc(meta.rekomSheet || '-')}</code> (${parsed.rekom_prioritas.length} baris) &bull;
        <strong>Sheet Laporan Rapor:</strong> <code>${esc(meta.raporSheet || '-')}</code> (${parsed.laporan_rapor.length} baris)<br>
        <span class="muted">Aman: Header database tidak berubah dan hanya data milik NPSN sekolah Anda yang diperbarui.</span>
      `;
    }

    const rekomBody = $('importPreviewRekomBody');
    if (rekomBody) {
      const sampleRekom = parsed.rekom_prioritas.slice(0, 3);
      rekomBody.innerHTML = sampleRekom.length === 0
        ? `<tr><td colspan="5" class="empty-state">Tidak ada baris Rekomendasi Prioritas terbaca.</td></tr>`
        : sampleRekom.map(r => `
          <tr>
            <td>${esc(r.no)}</td>
            <td><strong>${esc(r.identifikasi)}</strong></td>
            <td>${esc(r.capaian)} (${esc(r.skor)})</td>
            <td>${esc(r.akar_masalah_level_1)} &rarr; ${esc(r.akar_masalah_level_2)}</td>
            <td>${esc(r.kegiatan_benahi)}</td>
          </tr>
        `).join('');
    }

    const lapBody = $('importPreviewLaporanBody');
    if (lapBody) {
      const sampleLap = parsed.laporan_rapor.slice(0, 3);
      lapBody.innerHTML = sampleLap.length === 0
        ? `<tr><td colspan="5" class="empty-state">Tidak ada baris Laporan Rapor terbaca.</td></tr>`
        : sampleLap.map(r => `
          <tr>
            <td>${esc(r.no)}</td>
            <td><strong>${esc(r.indikator)}</strong></td>
            <td>${esc(r.capaian)}</td>
            <td>${esc(r.skor_rapor_2026)}</td>
            <td>${esc(r.skor_rapor_2025)}</td>
          </tr>
        `).join('');
    }

    $('modalImportRaporPreview')?.classList.remove('hidden');
  }

  function renderRaporView() {
    const rekom = appState.schoolData.rekom_prioritas || [];
    const rapor = appState.schoolData.laporan_rapor || [];
    const kw = ($('raporSearchInput')?.value || '').trim().toLowerCase();

    if ($('countRekom')) $('countRekom').textContent = String(rekom.length);
    if ($('countLaporan')) $('countLaporan').textContent = String(rapor.length);

    const rekomPanel = $('raporRekomPanel');
    if (rekomPanel) {
      const filtered = rekom.filter(r => !kw || JSON.stringify(r).toLowerCase().includes(kw));
      if (filtered.length === 0) {
        rekomPanel.innerHTML = `<div class="card empty-state" style="grid-column:1/-1">Belum ada data Rekomendasi Prioritas. Klik <strong>Impor Excel Rapor</strong> di kanan atas untuk mengunggah file asli unduhan Rapor Pendidikan sekolah Anda.</div>`;
      } else {
        rekomPanel.innerHTML = filtered.map(r => `
          <article class="rekom-card">
            <div class="rekom-card-head">
              <span class="badge badge-primary">Prioritas #${esc(r.no)}</span>
              <span class="badge ${String(r.capaian).toLowerCase().includes('baik') ? 'badge-success' : 'badge-warning'}">${esc(r.capaian)} (${esc(r.skor)})</span>
            </div>
            <h4>${esc(r.identifikasi)}</h4>
            <div class="muted"><strong>Akar Masalah:</strong> ${esc(r.akar_masalah_level_1)} &rarr; ${esc(r.akar_masalah_level_2)}</div>
            <p style="margin:0;font-size:12.5px"><strong>Kegiatan Benahi:</strong> ${esc(r.kegiatan_benahi)}</p>
            ${r.inspirasi_kegiatan_benahi ? `<details><summary>Lihat Inspirasi Kegiatan Benahi (Opsional)</summary><p>${esc(r.inspirasi_kegiatan_benahi)}</p></details>` : ''}
            ${r.kegiatan_arkas ? `<details><summary>Lihat Saran Kegiatan ARKAS</summary><pre>${esc(r.kegiatan_arkas)}</pre></details>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:6px;gap:8px;flex-wrap:wrap">
              ${r.tautan_referensi_benahi ? `<a href="${esc(r.tautan_referensi_benahi)}" target="_blank" rel="noopener noreferrer" class="link-btn">Referensi Kemendikdasmen &rarr;</a>` : '<span></span>'}
              <button type="button" class="btn btn-primary btn-xs" data-create-rkjp-from="${esc(r.no)}">+ Buat RKJP</button>
            </div>
          </article>
        `).join('');

        rekomPanel.querySelectorAll('[data-create-rkjp-from]').forEach(btn => {
          btn.addEventListener('click', () => openRkjpModal(null, btn.dataset.createRkjpFrom));
        });
      }
    }

    const tbody = $('laporanRaporTbody');
    if (tbody) {
      const filteredLap = rapor.filter(r => !kw || (String(r.no) + ' ' + String(r.indikator) + ' ' + String(r.capaian)).toLowerCase().includes(kw));
      if (filteredLap.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada data Laporan Rapor Pendidikan.</td></tr>`;
      } else {
        tbody.innerHTML = filteredLap.map(r => {
          const isMain = !!String(r.no || '').trim();
          return `
            <tr style="${isMain ? 'font-weight:600;background:var(--surface-alt)' : ''}">
              <td>${esc(r.no)}</td>
              <td style="${!isMain ? 'padding-left:26px' : ''}">${esc(r.indikator)}</td>
              <td>${esc(r.capaian)}</td>
              <td><strong>${esc(r.skor_rapor_2026)}</strong></td>
              <td>${esc(r.perubahan_skor_dari_tahun_2025)}</td>
              <td>${esc(r.skor_rapor_2025)}</td>
              <td>${esc(r.peringkat_di_kab_kota)}</td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  /* ==========================================================================
     VIEW 3: LEMBAR KERJA RKJP (MULTI-PILIH INSPIRASI CHECKBOX + CETAK/EXCEL)
     ========================================================================== */
  function parseInspirasiItems(rawText) {
    const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
    if (!clean) return [];

    // Pisahkan butir bernomor 1. / 2. / 3. baik di awal baris maupun menyatu setelah titik/tanda baca
    const marked = clean
      .replace(/(^|\n)\s*(\d+)\.\s+/g, '\n<<<INSP>>>')
      .replace(/([.!?;])\s+(\d+)\.\s+(?=[A-Z])/g, '$1\n<<<INSP>>>');

    const parts = marked
      .split('<<<INSP>>>')
      .map(s => s.replace(/^\d+\.\s*/, '').trim())
      .filter(Boolean);

    return parts.length > 0 ? parts : [clean];
  }

  function bindRkjpEvents() {
    $('btnAddRkjp')?.addEventListener('click', () => openRkjpModal(null));
    $('btnPrintRkjpPdf')?.addEventListener('click', () => openPrintOptionsModal('rkjp', 'pdf'));
    $('btnExportRkjpExcel')?.addEventListener('click', () => openPrintOptionsModal('rkjp', 'excel'));

    $('rkjpRekomSelect')?.addEventListener('change', (e) => {
      applyRekomToRkjpForm(e.target.value);
    });

    $('formRkjp')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const butuhBiaya = $('rkjpButuhBiaya').value;
      const item = {
        id_rkjp: $('rkjpId').value || '',
        rekom_no: $('rkjpRekomSelect').value || '',
        no: $('rkjpNo').value || '',
        identifikasi: $('rkjpIdentifikasi').value.trim(),
        akar_masalah: $('rkjpAkarMasalah').value.trim(),
        kegiatan_benahi: $('rkjpKegiatanBenahi').value.trim(),
        penjelasan_implementasi_kegiatan: $('rkjpImplementasi').value.trim(),
        membutuhkan_biaya: butuhBiaya
      };
      try {
        await apiCall('saveRkjp', { item }, true, 'Menyimpan Lembar Kerja RKJP...');
        $('modalRkjp')?.classList.add('hidden');
        toast(
          butuhBiaya === 'Ya'
            ? 'RKJP disimpan & otomatis tampil di Lembar Kerja ARKAS (Berbasis PBD).'
            : 'Lembar Kerja RKJP berhasil disimpan.',
          'success'
        );
        await reloadSchoolData(false);
      } catch (err) {
        toast('Gagal menyimpan RKJP: ' + err.message, 'error');
      }
    });
  }

  function renderRkjpView() {
    const tbody = $('rkjpTbody');
    if (!tbody) return;
    const list = [...(appState.schoolData.lembar_kerja_rkjp || [])]
      .sort((a, b) => (num(a.no) || 999) - (num(b.no) || 999));

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada data RKJP. Klik <strong>+ Tambah RKJP</strong> atau buat langsung dari menu <strong>Rapor &amp; Rekomendasi</strong>.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((r, idx) => `
      <tr>
        <td class="text-center">${esc(r.no || idx + 1)}</td>
        <td>
          <strong>${esc(r.identifikasi)}</strong>
          ${r.rekom_no ? `<div><span class="badge badge-info">Rekom #${esc(r.rekom_no)}</span></div>` : '<div><span class="badge badge-neutral">Mandiri</span></div>'}
        </td>
        <td>${esc(r.akar_masalah)}</td>
        <td>${esc(r.kegiatan_benahi)}</td>
        <td style="white-space:pre-line">${esc(r.penjelasan_implementasi_kegiatan)}</td>
        <td class="text-center">
          <span class="badge ${r.membutuhkan_biaya === 'Ya' ? 'badge-success' : 'badge-neutral'}">${esc(r.membutuhkan_biaya)}</span>
        </td>
        <td>
          <div class="action-btn-group">
            <button type="button" class="btn-action btn-action-edit" data-edit-rkjp="${esc(r.id_rkjp)}" title="Edit RKJP" aria-label="Edit RKJP">${ICONS.edit}</button>
            <button type="button" class="btn-action btn-action-delete" data-del-rkjp="${esc(r.id_rkjp)}" title="Hapus RKJP" aria-label="Hapus RKJP">${ICONS.trash}</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-edit-rkjp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = list.find(x => x.id_rkjp === btn.dataset.editRkjp);
        if (row) openRkjpModal(row);
      });
    });

    tbody.querySelectorAll('[data-del-rkjp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const row = list.find(x => x.id_rkjp === btn.dataset.delRkjp);
        const ok = await confirmDialog({
          title: 'Hapus Kegiatan RKJP?',
          message: 'Baris kegiatan benahi ini akan dihapus dari Lembar Kerja RKJP.',
          detail: row ? `#${row.no} — ${row.kegiatan_benahi}` : '',
          okText: 'Ya, Hapus',
          tone: 'danger'
        });
        if (!ok) return;
        try {
          await apiCall('deleteRkjp', { id_rkjp: btn.dataset.delRkjp }, true, 'Menghapus data RKJP...');
          toast('Data RKJP dihapus.', 'success');
          await reloadSchoolData(false);
        } catch (err) {
          toast('Gagal menghapus: ' + err.message, 'error');
        }
      });
    });
  }

  function openRkjpModal(editRow = null, presetRekomNo = '') {
    const rekomList = appState.schoolData.rekom_prioritas || [];
    const sel = $('rkjpRekomSelect');
    if (sel) {
      sel.innerHTML = `<option value="">-- Tambah Mandiri (Tanpa Rekomendasi Prioritas) --</option>` +
        rekomList.map(r => `<option value="${esc(r.no)}">#${esc(r.no)} — ${esc(r.identifikasi)} (${esc(r.akar_masalah_level_2)})</option>`).join('');
    }

    $('formRkjp')?.reset();
    $('rkjpInspirasiBox')?.classList.add('hidden');
    appState.currentInspirasiItems = [];

    if (editRow) {
      $('modalRkjpTitle').textContent = 'Edit Lembar Kerja RKJP';
      $('rkjpId').value = editRow.id_rkjp;
      $('rkjpRekomSelect').value = editRow.rekom_no || '';
      $('rkjpNo').value = editRow.no || '';
      $('rkjpIdentifikasi').value = editRow.identifikasi || '';
      $('rkjpAkarMasalah').value = editRow.akar_masalah || '';
      $('rkjpKegiatanBenahi').value = editRow.kegiatan_benahi || '';
      $('rkjpImplementasi').value = editRow.penjelasan_implementasi_kegiatan || '';
      $('rkjpButuhBiaya').value = editRow.membutuhkan_biaya || 'Ya';
      if (editRow.rekom_no) showInspirasiForRekom(editRow.rekom_no, editRow.penjelasan_implementasi_kegiatan || '');
    } else {
      $('modalRkjpTitle').textContent = 'Tambah Lembar Kerja RKJP';
      $('rkjpId').value = '';
      $('rkjpNo').value = String((appState.schoolData.lembar_kerja_rkjp || []).length + 1);
      if (presetRekomNo) {
        $('rkjpRekomSelect').value = String(presetRekomNo);
        applyRekomToRkjpForm(presetRekomNo);
      }
    }

    $('modalRkjp')?.classList.remove('hidden');
  }

  function applyRekomToRkjpForm(rekomNo) {
    if (!rekomNo) {
      $('rkjpInspirasiBox')?.classList.add('hidden');
      appState.currentInspirasiItems = [];
      return;
    }
    const r = (appState.schoolData.rekom_prioritas || []).find(x => String(x.no) === String(rekomNo));
    if (!r) return;
    $('rkjpIdentifikasi').value = r.identifikasi || '';
    $('rkjpAkarMasalah').value = [r.akar_masalah_level_1, r.akar_masalah_level_2].filter(Boolean).join(' — ');
    $('rkjpKegiatanBenahi').value = r.kegiatan_benahi || '';
    $('rkjpImplementasi').value = '';
    showInspirasiForRekom(rekomNo, '');
  }

  function showInspirasiForRekom(rekomNo, existingImplText = '') {
    const r = (appState.schoolData.rekom_prioritas || []).find(x => String(x.no) === String(rekomNo));
    const box = $('rkjpInspirasiBox');
    const listEl = $('rkjpInspirasiList');
    const linkEl = $('rkjpTautanLink');
    const countEl = $('rkjpInspirasiCount');
    if (!r || !box || !listEl) return;

    if (r.tautan_referensi_benahi && linkEl) {
      linkEl.href = r.tautan_referensi_benahi;
      linkEl.classList.remove('hidden');
    } else if (linkEl) {
      linkEl.classList.add('hidden');
    }

    const items = parseInspirasiItems(r.inspirasi_kegiatan_benahi);
    appState.currentInspirasiItems = items;
    if (items.length === 0) {
      box.classList.add('hidden');
      return;
    }

    const normExisting = String(existingImplText || '').toLowerCase();
    listEl.innerHTML = items.map((txt, idx) => {
      const preChecked = normExisting && normExisting.includes(txt.slice(0, 45).toLowerCase());
      return `
        <label class="inspirasi-check-card ${preChecked ? 'selected' : ''}">
          <input type="checkbox" class="rkjp-insp-chk" value="${idx}" ${preChecked ? 'checked' : ''} />
          <span class="inspirasi-check-num">${idx + 1}</span>
          <span>${esc(txt)}</span>
        </label>
      `;
    }).join('');

    const syncFromCheckboxes = () => {
      const chks = Array.from(listEl.querySelectorAll('.rkjp-insp-chk'));
      const chosen = [];
      chks.forEach(chk => {
        const card = chk.closest('.inspirasi-check-card');
        if (card) card.classList.toggle('selected', chk.checked);
        if (chk.checked) chosen.push(items[Number(chk.value)]);
      });
      if (countEl) countEl.textContent = `${chosen.length} dipilih`;

      const field = $('rkjpImplementasi');
      if (!field) return;
      if (chosen.length === 0) {
        field.value = '';
      } else if (chosen.length === 1) {
        field.value = chosen[0];
      } else {
        field.value = chosen.map((t, i) => `${i + 1}. ${t}`).join('\n\n');
      }
    };

    listEl.querySelectorAll('.rkjp-insp-chk').forEach(chk => {
      chk.addEventListener('change', syncFromCheckboxes);
    });

    const initialCount = listEl.querySelectorAll('.rkjp-insp-chk:checked').length;
    if (countEl) countEl.textContent = `${initialCount} dipilih`;
    box.classList.remove('hidden');
  }

  /* ==========================================================================
     VIEW 4: LEMBAR KERJA ARKAS PBD (BLOK OTOMATIS RKJP BERBIAYA + KATALOG)
     ========================================================================== */
  function bindArkasPbdEvents() {
    $('btnAddArkasPbd')?.addEventListener('click', () => openArkasPbdModal(null));
    $('btnPrintArkasPbdPdf')?.addEventListener('click', () => openPrintOptionsModal('arkas_pbd', 'pdf'));
    $('btnExportArkasPbdExcel')?.addEventListener('click', () => openPrintOptionsModal('arkas_pbd', 'excel'));

    $('checkAllArkasPbd')?.addEventListener('change', (e) => {
      document.querySelectorAll('.chk-arkas-pbd').forEach(c => { c.checked = e.target.checked; });
      updateArkasPbdSelectedCount();
    });

    $('btnPushSelectedToDraft')?.addEventListener('click', () => {
      const ids = Array.from(document.querySelectorAll('.chk-arkas-pbd:checked')).map(c => c.value);
      const selected = (appState.schoolData.lembar_kerja_arkas || []).filter(r => ids.includes(r.id_arkas));
      window.PBDCatalog.openPushDraftModal(selected);
    });

    $('apKegiatanSearch')?.addEventListener('input', () => populateApKegiatanSelect($('apKegiatanSelect')?.value));
    $('apJenisBelanja')?.addEventListener('change', () => populateApRekeningSelect(''));

    $('btnApSearchBarang')?.addEventListener('click', searchApBarangSsh);
    $('apBarangSearchInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); searchApBarangSsh(); }
    });

    ['apJumlah', 'apHarga'].forEach(id => {
      $(id)?.addEventListener('input', updateApTotalPreview);
    });

    $('formArkasPbd')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rkjpId = $('apRkjpSelect').value;
      const rkjpRow = (appState.schoolData.lembar_kerja_rkjp || []).find(r => r.id_rkjp === rkjpId) || {};
      const harga = num($('apHarga').value);
      const maxH = num($('apHargaMax').value);
      if (maxH > 0 && harga > maxH) {
        const ok = await confirmDialog({
          title: 'Harga Melebihi Batas Atas SSH',
          message: `Harga satuan (${fmtRp(harga)}) lebih tinggi dari batas atas SSH (${fmtRp(maxH)}). Tetap simpan rincian ini?`,
          detail: $('apUraian').value.trim(),
          okText: 'Tetap Simpan',
          tone: 'warning'
        });
        if (!ok) return;
      }

      const item = {
        id_arkas: $('apId').value || '',
        id_rkjp: rkjpId,
        kegiatan_benahi: rkjpRow.kegiatan_benahi || '',
        penjelasan_implementasi_kegiatan: rkjpRow.penjelasan_implementasi_kegiatan || '',
        kode_kegiatan: $('apKegiatanSelect').value,
        jenis_belanja: $('apJenisBelanja').value,
        kode_rekening: $('apRekeningSelect').value,
        id_barang: $('apIdBarang').value || 'MANUAL',
        uraian_barang: $('apUraian').value.trim(),
        bulan_dianggarkan: $('apBulan').value.trim(),
        jumlah: num($('apJumlah').value),
        satuan: $('apSatuan').value.trim(),
        harga_satuan: harga
      };

      try {
        await apiCall('saveArkasPbd', { item }, true, 'Menyimpan item Lembar Kerja ARKAS PBD...');
        window.PBDCatalog?.invalidatePriorityCache();
        $('modalArkasPbd')?.classList.add('hidden');
        toast('Item Lembar Kerja ARKAS PBD disimpan.', 'success');
        await reloadSchoolData(false);
      } catch (err) {
        toast('Gagal menyimpan: ' + err.message, 'error');
      }
    });
  }

  function updateArkasPbdSelectedCount() {
    const count = document.querySelectorAll('.chk-arkas-pbd:checked').length;
    if ($('arkasPbdSelectedCount')) $('arkasPbdSelectedCount').textContent = `${count} dipilih`;
  }

  function renderArkasPbdView() {
    const container = $('arkasPbdBlocksContainer');
    const summaryBar = $('arkasPbdSummaryBar');
    const bulkBar = $('arkasPbdBulkBar');
    if (!container) return;

    const rkjpAll = [...(appState.schoolData.lembar_kerja_rkjp || [])]
      .sort((a, b) => (num(a.no) || 999) - (num(b.no) || 999));
    const rkjpBiaya = rkjpAll.filter(r => r.membutuhkan_biaya === 'Ya');
    const arkasList = appState.schoolData.lembar_kerja_arkas || [];

    const totalPbdAnggaran = arkasList.reduce((s, r) => s + (num(r.total) || Math.round(num(r.jumlah) * num(r.harga_satuan))), 0);
    const pagu = num(appState.sekolah?.pagu);
    const pctPbd = pagu > 0 ? (totalPbdAnggaran / pagu) * 100 : 0;

    const groupedByRkjp = {};
    rkjpBiaya.forEach(r => { groupedByRkjp[r.id_rkjp] = []; });
    const orphanItems = [];
    arkasList.forEach(item => {
      if (item.id_rkjp && groupedByRkjp[item.id_rkjp] !== undefined) {
        groupedByRkjp[item.id_rkjp].push(item);
      } else {
        orphanItems.push(item);
      }
    });

    const dirinciCount = rkjpBiaya.filter(r => (groupedByRkjp[r.id_rkjp] || []).length > 0).length;
    const belumDirinciCount = rkjpBiaya.length - dirinciCount;
    const sentCount = arkasList.filter(r => String(r.status || '').toLowerCase().includes('terkirim')).length;

    if (summaryBar) {
      summaryBar.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">Kegiatan RKJP Berbiaya</div>
          <div class="kpi-value">${rkjpBiaya.length} Kegiatan</div>
          <div class="kpi-sub">${dirinciCount} sudah dirinci &bull; ${belumDirinciCount} belum dirinci</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Rincian Belanja PBD</div>
          <div class="kpi-value">${arkasList.length} Item</div>
          <div class="kpi-sub">${sentCount} sudah masuk Draft RKAS &bull; ${arkasList.length - sentCount} masih Draft</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Anggaran PBD</div>
          <div class="kpi-value" style="color:var(--link)">${fmtRp(totalPbdAnggaran)}</div>
          <div class="kpi-sub">${fmtPct(pctPbd)} dari Pagu BOSP (${fmtRp(pagu)})</div>
        </div>
      `;
    }

    if (bulkBar) {
      bulkBar.classList.toggle('hidden', arkasList.length === 0);
      if ($('checkAllArkasPbd')) $('checkAllArkasPbd').checked = false;
      updateArkasPbdSelectedCount();
    }

    if (rkjpBiaya.length === 0 && orphanItems.length === 0) {
      container.innerHTML = `
        <div class="card empty-state">
          <p style="margin-bottom:12px">Belum ada kegiatan pada <strong>Lembar Kerja RKJP</strong> yang ditandai <strong>Membutuhkan Biaya = Ya</strong>.</p>
          <button type="button" class="btn btn-primary btn-sm" id="btnEmptyGoRkjp">Buka Lembar Kerja RKJP &rarr;</button>
        </div>
      `;
      $('btnEmptyGoRkjp')?.addEventListener('click', () => switchView('rkjp'));
      return;
    }

    const renderItemsTable = (items) => `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:36px"></th>
              <th>Kode Kegiatan &amp; Rekening</th>
              <th>Uraian Barang / Jasa</th>
              <th>Bulan</th>
              <th>Vol &amp; Harga</th>
              <th class="text-right">Total</th>
              <th>Status</th>
              <th style="width:124px">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(r => {
              const keg = appState.kegMap[r.kode_kegiatan];
              const rek = appState.rekMap[r.kode_rekening];
              const sent = String(r.status || '').toLowerCase().includes('terkirim');
              return `
                <tr>
                  <td class="text-center"><input type="checkbox" class="chk-arkas-pbd" value="${esc(r.id_arkas)}" /></td>
                  <td>
                    <span class="badge badge-primary">${esc(r.kode_kegiatan)}</span>
                    <div class="muted">${esc(keg?.uraian || '')}</div>
                    <div style="margin-top:4px"><span class="badge badge-neutral">${esc(r.kode_rekening)}</span></div>
                    <div class="muted">${esc(rek?.rincian_objek || '')}</div>
                  </td>
                  <td>
                    <strong>${esc(r.uraian_barang)}</strong>
                    <div><span class="badge ${r.id_barang === 'MANUAL' ? 'badge-warning' : 'badge-info'}">${r.id_barang === 'MANUAL' ? 'Manual' : 'SSH'}</span></div>
                  </td>
                  <td>${esc(r.bulan_dianggarkan || '-')}</td>
                  <td>${num(r.jumlah)} ${esc(r.satuan)}<br><span class="muted">@ ${fmtRp(r.harga_satuan)}</span></td>
                  <td class="text-right"><strong>${fmtRp(r.total)}</strong></td>
                  <td><span class="badge ${sent ? 'badge-success' : 'badge-warning'}">${esc(r.status || 'Draft')}</span></td>
                  <td>
                    <div class="action-btn-group">
                      <button type="button" class="btn-action btn-action-push" data-push-one="${esc(r.id_arkas)}" title="Kirim ke Draft RKAS" aria-label="Kirim ke Draft RKAS">${ICONS.send}</button>
                      <button type="button" class="btn-action btn-action-edit" data-edit-ap="${esc(r.id_arkas)}" title="Edit Rincian" aria-label="Edit Rincian">${ICONS.edit}</button>
                      <button type="button" class="btn-action btn-action-delete" data-del-ap="${esc(r.id_arkas)}" title="Hapus Rincian" aria-label="Hapus Rincian">${ICONS.trash}</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const blocksHtml = rkjpBiaya.map(rkjp => {
      const items = groupedByRkjp[rkjp.id_rkjp] || [];
      const blockTotal = items.reduce((s, r) => s + (num(r.total) || Math.round(num(r.jumlah) * num(r.harga_satuan))), 0);
      const hasItems = items.length > 0;

      return `
        <article class="pbd-rkjp-block ${hasItems ? 'has-items' : 'empty-block'}">
          <div class="pbd-rkjp-block-head">
            <div class="pbd-rkjp-meta">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="badge badge-primary">RKJP #${esc(rkjp.no || '-')}</span>
                <span class="badge badge-info">${esc(rkjp.identifikasi)}</span>
                ${hasItems
                  ? `<span class="badge badge-success">Sudah Dirinci: ${items.length} item &bull; ${fmtRp(blockTotal)}</span>`
                  : `<span class="badge badge-warning">Belum Dirinci Biayanya</span>`
                }
              </div>
              <h3>${esc(rkjp.kegiatan_benahi)}</h3>
              <p class="muted" style="white-space:pre-line">${esc(rkjp.penjelasan_implementasi_kegiatan)}</p>
            </div>
            <div class="pbd-rkjp-actions">
              <button type="button" class="btn btn-primary btn-sm" data-shop-rkjp="${esc(rkjp.id_rkjp)}">
                ${ICONS.cart}
                <span>+ Belanja via Katalog</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-quick-rkjp="${esc(rkjp.id_rkjp)}">+ Input Cepat</button>
            </div>
          </div>

          <div class="pbd-rkjp-body">
            ${hasItems
              ? renderItemsTable(items) + `
                <div class="pbd-rkjp-foot">
                  <span class="muted">Subtotal rincian biaya untuk kegiatan RKJP #${esc(rkjp.no || '-')}</span>
                  <strong style="color:var(--link)">${fmtRp(blockTotal)}</strong>
                </div>`
              : `<div class="pbd-empty-note">
                  <span>Belum ada rincian biaya. Klik <strong>+ Belanja via Katalog</strong> untuk memilih barang SSH/manual sekaligus dan langsung otomatis masuk ke Draft RKAS.</span>
                </div>`
            }
          </div>
        </article>
      `;
    });

    if (orphanItems.length > 0) {
      const orphanTotal = orphanItems.reduce((s, r) => s + num(r.total), 0);
      blocksHtml.push(`
        <article class="pbd-rkjp-block has-items">
          <div class="pbd-rkjp-block-head">
            <div class="pbd-rkjp-meta">
              <span class="badge badge-neutral">Rincian PBD Tambahan</span>
              <h3>Item Lembar Kerja ARKAS Lainnya</h3>
            </div>
          </div>
          <div class="pbd-rkjp-body">
            ${renderItemsTable(orphanItems)}
            <div class="pbd-rkjp-foot">
              <span class="muted">Subtotal item tambahan</span>
              <strong>${fmtRp(orphanTotal)}</strong>
            </div>
          </div>
        </article>
      `);
    }

    container.innerHTML = blocksHtml.join('');

    // Listeners blok RKJP
    container.querySelectorAll('[data-shop-rkjp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rkjp = rkjpBiaya.find(x => x.id_rkjp === btn.dataset.shopRkjp);
        if (rkjp) window.PBDCatalog?.openCatalog(rkjp);
      });
    });

    container.querySelectorAll('[data-quick-rkjp]').forEach(btn => {
      btn.addEventListener('click', () => openArkasPbdModal(null, btn.dataset.quickRkjp));
    });

    container.querySelectorAll('.chk-arkas-pbd').forEach(chk => {
      chk.addEventListener('change', updateArkasPbdSelectedCount);
    });

    container.querySelectorAll('[data-push-one]').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = arkasList.find(x => x.id_arkas === btn.dataset.pushOne);
        if (row) window.PBDCatalog.openPushDraftModal([row]);
      });
    });

    container.querySelectorAll('[data-edit-ap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = arkasList.find(x => x.id_arkas === btn.dataset.editAp);
        if (row) openArkasPbdModal(row);
      });
    });

    container.querySelectorAll('[data-del-ap]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const row = arkasList.find(x => x.id_arkas === btn.dataset.delAp);
        const ok = await confirmDialog({
          title: 'Hapus Rincian Lembar Kerja ARKAS?',
          message: 'Item belanja PBD ini akan dihapus dari Lembar Kerja ARKAS.',
          detail: row ? `${row.uraian_barang} (${fmtRp(row.total)})` : '',
          okText: 'Ya, Hapus',
          tone: 'danger'
        });
        if (!ok) return;
        try {
          await apiCall('deleteArkasPbd', { id_arkas: btn.dataset.delAp }, true, 'Menghapus item...');
          toast('Item dihapus.', 'success');
          await reloadSchoolData(false);
        } catch (err) {
          toast('Gagal menghapus: ' + err.message, 'error');
        }
      });
    });
  }

  function openArkasPbdModal(editRow = null, presetRkjpId = '') {
    const rkjpBiaya = (appState.schoolData.lembar_kerja_rkjp || []).filter(r => r.membutuhkan_biaya === 'Ya');
    if (rkjpBiaya.length === 0 && !editRow) {
      toast('Belum ada kegiatan RKJP dengan status Membutuhkan Biaya = "Ya". Tambahkan di menu RKJP dulu.', 'warning');
      return;
    }

    const selRkjp = $('apRkjpSelect');
    const rkjpSource = rkjpBiaya.length > 0 ? rkjpBiaya : (appState.schoolData.lembar_kerja_rkjp || []);
    selRkjp.innerHTML = rkjpSource.map(r => `<option value="${esc(r.id_rkjp)}">#${esc(r.no)} — ${esc(r.kegiatan_benahi)} (${esc(r.penjelasan_implementasi_kegiatan).slice(0, 55)})</option>`).join('');

    $('formArkasPbd')?.reset();
    $('apBarangResults')?.classList.add('hidden');
    if ($('apKegiatanSearch')) $('apKegiatanSearch').value = '';

    populateApKegiatanSelect(editRow ? editRow.kode_kegiatan : '');
    if ($('apJenisBelanja')) $('apJenisBelanja').value = editRow?.jenis_belanja || 'Operasi';
    populateApRekeningSelect(editRow ? editRow.kode_rekening : '');

    if (editRow) {
      $('modalArkasPbdTitle').textContent = 'Edit Item Lembar Kerja ARKAS PBD';
      $('apId').value = editRow.id_arkas;
      if (editRow.id_rkjp) selRkjp.value = editRow.id_rkjp;
      $('apIdBarang').value = editRow.id_barang || 'MANUAL';
      $('apHargaMax').value = '0';
      $('apHargaMaxHint').textContent = '';
      $('apUraian').value = editRow.uraian_barang || '';
      $('apBulan').value = editRow.bulan_dianggarkan || '';
      $('apJumlah').value = num(editRow.jumlah) || 1;
      $('apSatuan').value = editRow.satuan || '';
      $('apHarga').value = num(editRow.harga_satuan);
    } else {
      $('modalArkasPbdTitle').textContent = 'Input Cepat Item Lembar Kerja ARKAS PBD';
      $('apId').value = '';
      if (presetRkjpId) selRkjp.value = presetRkjpId;
      $('apIdBarang').value = 'MANUAL';
      $('apHargaMax').value = '0';
      $('apHargaMaxHint').textContent = '';
      $('apJumlah').value = '1';
      $('apHarga').value = '0';
    }

    updateApTotalPreview();
    $('modalArkasPbd')?.classList.remove('hidden');
  }

  function populateApKegiatanSelect(selectedCode = '') {
    const sel = $('apKegiatanSelect');
    if (!sel) return;
    const kw = ($('apKegiatanSearch')?.value || '').trim().toLowerCase();
    const list = (appState.master?.referensi_reguler || []).filter(k =>
      !kw || `${k.kode_kegiatan} ${k.program} ${k.uraian}`.toLowerCase().includes(kw)
    );
    sel.innerHTML = list.map(k => `
      <option value="${esc(k.kode_kegiatan)}" ${k.kode_kegiatan === selectedCode ? 'selected' : ''}>
        ${k.is_prioritas ? '★ ' : ''}${esc(k.kode_kegiatan)} — ${esc(k.uraian)}
      </option>
    `).join('');
  }

  function populateApRekeningSelect(selectedRek = '') {
    const sel = $('apRekeningSelect');
    if (!sel) return;
    const jenis = $('apJenisBelanja')?.value || 'Operasi';
    const list = jenis === 'Modal'
      ? (appState.master?.rekening_modal || [])
      : (appState.master?.rekening_operasi || []);
    sel.innerHTML = list.map(r => `
      <option value="${esc(r.kode_rekening)}" ${r.kode_rekening === selectedRek ? 'selected' : ''}>
        ${r.is_prioritas ? '★ ' : ''}${esc(r.kode_rekening)} — ${esc(r.rincian_objek)}
      </option>
    `).join('');
  }

  async function searchApBarangSsh() {
    const box = $('apBarangResults');
    if (!box) return;
    const rek = $('apRekeningSelect')?.value || '';
    const jenis = $('apJenisBelanja')?.value || 'Operasi';
    const kw = ($('apBarangSearchInput')?.value || '').trim();

    box.classList.remove('hidden');
    box.innerHTML = `<div style="padding:10px" class="muted">Mencari barang SSH...</div>`;
    try {
      const res = await apiCall('searchBarang', {
        jenis_belanja: jenis,
        kode_rekening: rek,
        keyword: kw,
        page: 1,
        page_size: 25
      }, false);
      const items = res.items || [];
      if (items.length === 0) {
        box.innerHTML = `<div style="padding:10px" class="muted">Tidak ditemukan di SSH. Anda bisa langsung mengetik manual pada kolom Uraian di bawah.</div>`;
        return;
      }
      box.innerHTML = items.map((p, idx) => `
        <div class="mini-result-item" data-pick-ap-brg="${idx}">
          <div>
            <strong>${esc(p.nama_barang)}</strong>
            <div class="muted">${esc(p.satuan)} ${p.is_prioritas ? '• ★ Populer' : ''}</div>
          </div>
          <strong style="color:var(--link)">${fmtRp(p.harga_maksimal || p.harga_barang)}</strong>
        </div>
      `).join('');

      box.querySelectorAll('[data-pick-ap-brg]').forEach(el => {
        el.addEventListener('click', () => {
          const p = items[Number(el.dataset.pickApBrg)];
          $('apIdBarang').value = p.id_barang;
          $('apUraian').value = p.nama_barang;
          $('apSatuan').value = p.satuan;
          $('apHarga').value = num(p.harga_maksimal || p.harga_barang);
          $('apHargaMax').value = num(p.harga_maksimal || p.harga_barang);
          $('apHargaMaxHint').textContent = `(Maks: ${fmtRp(p.harga_maksimal)})`;
          box.classList.add('hidden');
          updateApTotalPreview();
        });
      });
    } catch (err) {
      box.innerHTML = `<div style="padding:10px;color:var(--danger)">${esc(err.message)}</div>`;
    }
  }

  function updateApTotalPreview() {
    const total = Math.round(num($('apJumlah')?.value) * num($('apHarga')?.value));
    if ($('apTotalPreview')) $('apTotalPreview').textContent = fmtRp(total);
  }

  /* ==========================================================================
     VIEW 5: DRAFT KERTAS KERJA RKAS (12 TAB BULAN + GRAFIK + TOMBOL IKON)
     ========================================================================== */
  function bindDraftKkEvents() {
    $('btnOpenCatalog')?.addEventListener('click', () => window.PBDCatalog?.openCatalog(null));
    $('kkSumberFilter')?.addEventListener('change', renderDraftKkTable);
    $('kkSearchInput')?.addEventListener('input', renderDraftKkTable);

    $('btnToggleKkChart')?.addEventListener('click', () => {
      const c = $('kkChartContainer');
      const hidden = c.classList.toggle('hidden');
      $('btnToggleKkChart').textContent = hidden ? 'Tampilkan Grafik' : 'Sembunyikan Grafik';
    });

    $('formEditDraftKk')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idKk = $('editKkId').value;
      const payloadItem = {
        id_kk: idKk,
        uraian_barang: $('editKkUraian').value.trim(),
        satuan: $('editKkSatuan').value.trim(),
        harga_satuan: num($('editKkHarga').value),
        catatan_pengusul: $('editKkCatatan').value.trim()
      };
      let totalVol = 0;
      MONTH_KEYS.forEach(mk => {
        const val = num(document.querySelector(`#editKkMonthGrid [data-edit-mk="${mk}"]`)?.value);
        payloadItem[mk] = val;
        totalVol += val;
      });
      if (totalVol <= 0) {
        toast('Minimal satu bulan harus memiliki volume lebih dari 0.', 'warning');
        return;
      }

      try {
        const res = await apiCall('updateDraftKk', { item: payloadItem }, true, 'Menyimpan perubahan Draft RKAS...');
        appState.schoolData.draft_kk_arkas = res.draft_kk_arkas || [];
        $('modalEditDraftKk')?.classList.add('hidden');
        toast('Baris Draft Kertas Kerja RKAS berhasil diperbarui.', 'success');
        renderAllActiveViews();
      } catch (err) {
        toast('Gagal memperbarui: ' + err.message, 'error');
      }
    });
  }

  function renderDraftKkView() {
    if (!appState.sekolah) return;
    const m = computeBudgetMetrics();

    if ($('kkPaguTotal')) $('kkPaguTotal').textContent = fmtRp(m.pagu);
    if ($('kkSudahDianggarkan')) $('kkSudahDianggarkan').textContent = fmtRp(m.totalUsed);
    if ($('kkBelumDianggarkan')) {
      $('kkBelumDianggarkan').textContent = fmtRp(m.remaining);
      $('kkBelumDianggarkan').style.color = m.remaining < 0 ? 'var(--danger)' : '';
    }

    if ($('kkTahapSummaryText')) {
      $('kkTahapSummaryText').textContent = `Tahap I (Jan–Jun): ${fmtRp(m.totalTahap1)} • Tahap II (Jul–Des): ${fmtRp(m.totalTahap2)} • Klik batang grafik untuk lompat ke bulan terkait`;
    }

    if ($('kkComplianceStrip')) {
      const stripRules = m.compliance.filter(c => ['BUKU_PERPUS', 'PEMELIHARAAN_SARPRAS', 'HONOR', 'TAHAP_1_SERAPAN'].includes(c.rule.kategori_aturan));
      $('kkComplianceStrip').innerHTML = stripRules.map(c => renderComplianceCardHtml(c, true)).join('');
    }

    renderDraftKkMonthlyChart();
    renderKkMonthTabs(m.monthlyTotals);
    renderDraftKkTable();
  }

  function renderDraftKkMonthlyChart() {
    const m = computeBudgetMetrics();
    renderBarChart('kkMonthly', 'kkMonthlyChart', m.monthlyTotals, (monthIdx) => {
      appState.activeKkMonth = monthIdx;
      renderKkMonthTabs(m.monthlyTotals);
      renderDraftKkTable();
    });
  }

  function renderKkMonthTabs(monthlyTotals) {
    const wrap = $('kkMonthTabs');
    if (!wrap) return;
    const tabsHtml = [
      `<button type="button" class="month-tab ${appState.activeKkMonth === 'ALL' ? 'active' : ''}" data-kk-month="ALL">Semua Bulan</button>`
    ];
    MONTH_NAMES.forEach((name, idx) => {
      const hasData = (monthlyTotals[idx] || 0) > 0;
      tabsHtml.push(`
        <button type="button" class="month-tab ${appState.activeKkMonth === idx ? 'active' : ''}" data-kk-month="${idx}">
          ${name}${hasData ? '<span class="tab-dot" title="Ada anggaran"></span>' : ''}
        </button>
      `);
    });
    wrap.innerHTML = tabsHtml.join('');

    wrap.querySelectorAll('[data-kk-month]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.kkMonth;
        appState.activeKkMonth = val === 'ALL' ? 'ALL' : Number(val);
        renderKkMonthTabs(monthlyTotals);
        renderDraftKkTable();
      });
    });
  }

  function renderDraftKkTable() {
    const tbody = $('kkTableTbody');
    if (!tbody) return;

    const sumber = $('kkSumberFilter')?.value || 'ALL';
    const kw = ($('kkSearchInput')?.value || '').trim().toLowerCase();
    const isAll = appState.activeKkMonth === 'ALL';
    const mKey = isAll ? null : MONTH_KEYS[appState.activeKkMonth];

    const rows = (appState.schoolData.draft_kk_arkas || []).filter(r => {
      if (!isAll && num(r[mKey]) <= 0) return false;
      if (sumber !== 'ALL' && r.sumber_program !== sumber) return false;
      if (kw) {
        const keg = appState.kegMap[r.kode_kegiatan] || {};
        const rek = appState.rekMap[r.kode_rekening] || {};
        const hay = `${r.kode_kegiatan} ${keg.program || ''} ${keg.uraian || ''} ${r.kode_rekening} ${rek.rincian_objek || ''} ${r.uraian_barang} ${r.catatan_pengusul || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      const periodText = isAll ? 'Periode Anggaran ini' : `bulan ${MONTH_NAMES[appState.activeKkMonth]}`;
      tbody.innerHTML = `<tr><td colspan="10" class="empty-state">Belum ada rincian belanja pada ${periodText}. Klik <strong>+ Belanja / Tambah Kegiatan</strong> untuk mulai menyusun.</td></tr>`;
      return;
    }

    let grandTotal = 0;
    tbody.innerHTML = rows.map((r, idx) => {
      const keg = appState.kegMap[r.kode_kegiatan] || {};
      const rek = appState.rekMap[r.kode_rekening] || {};
      const qty = isAll ? num(r.total_volume) : num(r[mKey]);
      const harga = num(r.harga_satuan);
      const total = isAll ? num(r.total_anggaran) : Math.round(qty * harga);
      grandTotal += total;

      return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td class="col-tint-program">
            <strong>${esc(keg.program || r.kode_kegiatan.slice(0, 3))}</strong>
            <div class="muted">${esc(keg.sub_program || '')}</div>
          </td>
          <td class="col-tint-kegiatan">
            <span class="badge badge-primary">${esc(r.kode_kegiatan)}</span>
            <div style="margin-top:3px">${esc(keg.uraian || '-')}</div>
          </td>
          <td class="col-tint-rekening">
            <div style="font-family:monospace;font-size:11.5px;font-weight:700">${esc(r.kode_rekening)}</div>
            <div class="muted">${esc(rek.rincian_objek || '-')}</div>
          </td>
          <td class="col-tint-uraian">
            <strong>${esc(r.uraian_barang)}</strong>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">
              <span class="badge ${r.sumber_program === 'PRIORITAS_PBD' ? 'badge-success' : 'badge-neutral'}">${r.sumber_program === 'PRIORITAS_PBD' ? 'Prioritas PBD' : 'Rutin/Guru'}</span>
              ${r.id_barang === 'MANUAL' ? '<span class="badge badge-warning">Manual</span>' : ''}
            </div>
            ${r.catatan_pengusul ? `<div class="muted" style="margin-top:3px">Pengusul: ${esc(r.catatan_pengusul)}</div>` : ''}
          </td>
          <td class="text-right"><strong>${qty}</strong></td>
          <td>${esc(r.satuan)}</td>
          <td class="text-right">${fmtRp(harga)}</td>
          <td class="text-right"><strong>${fmtRp(total)}</strong></td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn-action btn-action-edit" data-edit-kk="${esc(r.id_kk)}" title="Ubah Rincian" aria-label="Ubah Rincian">${ICONS.edit}</button>
              <button type="button" class="btn-action btn-action-delete" data-del-kk="${esc(r.id_kk)}" title="Hapus Baris" aria-label="Hapus Baris">${ICONS.trash}</button>
            </div>
          </td>
        </tr>
      `;
    }).join('') + `
      <tr style="background:var(--surface-alt);font-weight:800">
        <td colspan="8" class="text-right">Total ${isAll ? 'Keseluruhan (1 Tahun)' : 'Bulan ' + MONTH_NAMES[appState.activeKkMonth]}</td>
        <td class="text-right" style="color:var(--link)">${fmtRp(grandTotal)}</td>
        <td></td>
      </tr>
    `;

    tbody.querySelectorAll('[data-edit-kk]').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = (appState.schoolData.draft_kk_arkas || []).find(x => x.id_kk === btn.dataset.editKk);
        if (row) openEditDraftKkModal(row);
      });
    });

    tbody.querySelectorAll('[data-del-kk]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const row = (appState.schoolData.draft_kk_arkas || []).find(x => x.id_kk === btn.dataset.delKk);
        const ok = await confirmDialog({
          title: 'Hapus Rincian Belanja RKAS?',
          message: 'Baris rincian belanja ini beserta seluruh distribusi volumenya akan dihapus dari Draft Kertas Kerja RKAS.',
          detail: row ? `${row.uraian_barang} — ${row.total_volume} ${row.satuan} (${fmtRp(row.total_anggaran)})` : '',
          okText: 'Ya, Hapus',
          tone: 'danger'
        });
        if (!ok) return;
        try {
          await apiCall('deleteDraftKk', { id_kk: btn.dataset.delKk }, true, 'Menghapus rincian belanja...');
          toast('Rincian belanja dihapus.', 'success');
          await reloadSchoolData(false);
        } catch (err) {
          toast('Gagal menghapus: ' + err.message, 'error');
        }
      });
    });
  }

  function openEditDraftKkModal(row) {
    const keg = appState.kegMap[row.kode_kegiatan] || {};
    const rek = appState.rekMap[row.kode_rekening] || {};

    $('editKkId').value = row.id_kk;
    $('editKkMeta').innerHTML = `
      <strong>${esc(row.kode_kegiatan)}</strong> ${esc(keg.uraian || '')}<br>
      <span class="muted">${esc(row.kode_rekening)} &bull; ${esc(rek.rincian_objek || '')} &bull; ${esc(row.jenis_belanja)}</span>
    `;
    $('editKkUraian').value = row.uraian_barang || '';
    $('editKkSatuan').value = row.satuan || '';
    $('editKkHarga').value = num(row.harga_satuan);
    $('editKkCatatan').value = row.catatan_pengusul || '';

    const grid = $('editKkMonthGrid');
    grid.innerHTML = MONTH_KEYS.map((mk, idx) => `
      <div class="m-cell">
        <label>${MONTH_SHORT[idx]}</label>
        <input type="number" min="0" step="any" value="${num(row[mk])}" data-edit-mk="${mk}" />
      </div>
    `).join('');

    const refreshPreview = () => {
      const harga = num($('editKkHarga').value);
      let v1 = 0, v2 = 0;
      MONTH_KEYS.forEach((mk, idx) => {
        const v = num(grid.querySelector(`[data-edit-mk="${mk}"]`)?.value);
        if (idx < 6) v1 += v; else v2 += v;
      });
      const t1 = Math.round(v1 * harga);
      const t2 = Math.round(v2 * harga);
      $('editKkTahapPreview').textContent = `Tahap I: ${fmtRp(t1)} (${v1}) • Tahap II: ${fmtRp(t2)} (${v2})`;
      $('editKkTotalPreview').textContent = `Total: ${fmtRp(t1 + t2)}`;
    };

    $('editKkHarga').oninput = refreshPreview;
    grid.querySelectorAll('input').forEach(inp => inp.addEventListener('input', refreshPreview));
    refreshPreview();

    $('modalEditDraftKk')?.classList.remove('hidden');
  }

  /* ==========================================================================
     VIEW 6: REVIEW & GRAFIK PROPORSI 8 STANDAR PENDIDIKAN (SKL = Rp 0)
     ========================================================================== */
  function bindReviewEvents() {
    $('reviewPeriodSelect')?.addEventListener('change', renderReviewView);
  }

  function renderReviewView() {
    if (!appState.sekolah) return;
    const period = $('reviewPeriodSelect')?.value || 'TAHUN';
    const m = computeBudgetMetrics();
    const rows = appState.schoolData.draft_kk_arkas || [];

    const standarTotals = {};
    STANDAR_8.forEach(st => { standarTotals[st.kode] = 0; });

    let periodSum = 0;
    rows.forEach(r => {
      const kodeSt = String(r.kode_kegiatan || '').slice(0, 3);
      const harga = num(r.harga_satuan);
      let amt = 0;
      if (period === 'TAHUN') amt = num(r.total_anggaran);
      else if (period === 'TAHAP_1') amt = num(r.total_tahap_1);
      else if (period === 'TAHAP_2') amt = num(r.total_tahap_2);
      else {
        const mk = MONTH_KEYS[Number(period)];
        amt = mk ? Math.round(num(r[mk]) * harga) : 0;
      }
      if (standarTotals[kodeSt] !== undefined) standarTotals[kodeSt] += amt;
      periodSum += amt;
    });

    const standarData = STANDAR_8.map(st => ({
      kode: st.kode,
      nama: st.nama,
      total: standarTotals[st.kode] || 0,
      pct: periodSum > 0 ? ((standarTotals[st.kode] || 0) / periodSum) * 100 : 0
    }));

    if ($('reviewKpiGrid')) {
      $('reviewKpiGrid').innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">Pagu BOSP Reguler</div>
          <div class="kpi-value">${fmtRp(m.pagu)}</div>
          <div class="kpi-sub">Status: ${esc(appState.sekolah.status_sekolah)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Teranggarkan (Periode Terpilih)</div>
          <div class="kpi-value" style="color:var(--link)">${fmtRp(periodSum)}</div>
          <div class="kpi-sub">${m.pagu > 0 ? fmtPct((periodSum / m.pagu) * 100) : '0%'} dari Pagu Setahun</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sudah Dianggarkan (Setahun)</div>
          <div class="kpi-value">${fmtRp(m.totalUsed)}</div>
          <div class="kpi-sub">${fmtPct(m.pctUsed)} terserap</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Belum Dianggarkan (Setahun)</div>
          <div class="kpi-value" style="color:${m.remaining < 0 ? 'var(--danger)' : 'var(--success)'}">${fmtRp(m.remaining)}</div>
          <div class="kpi-sub">${m.compliance.filter(c => !c.isOk).length} catatan soft warning</div>
        </div>
      `;
    }

    const tbody = $('reviewStandarTbody');
    if (tbody) {
      tbody.innerHTML = standarData.map(st => `
        <tr>
          <td><span class="badge badge-neutral">${esc(st.kode)}</span></td>
          <td><strong>${esc(st.nama)}</strong></td>
          <td class="text-right"><strong>${fmtRp(st.total)}</strong></td>
          <td class="text-right">${fmtPct(st.pct)}</td>
        </tr>
      `).join('') + `
        <tr style="background:var(--surface-alt);font-weight:800">
          <td colspan="2" class="text-right">Total Keseluruhan 8 Standar</td>
          <td class="text-right" style="color:var(--link)">${fmtRp(periodSum)}</td>
          <td class="text-right">${periodSum > 0 ? '100,0%' : '0,0%'}</td>
        </tr>
      `;
    }

    if (typeof Chart !== 'undefined' && $('reviewStandarChart')) {
      if (appState.charts.reviewStandar) {
        appState.charts.reviewStandar.destroy();
        appState.charts.reviewStandar = null;
      }
      const colors = getChartColors();
      const palette = ['#94a3b8', '#6366f1', '#2563eb', '#0891b2', '#059669', '#d97706', '#ea580c', '#9333ea'];
      appState.charts.reviewStandar = new Chart($('reviewStandarChart').getContext('2d'), {
        type: 'bar',
        data: {
          labels: standarData.map(s => `${s.kode} ${s.nama}`),
          datasets: [{
            label: 'Total Anggaran (Rp)',
            data: standarData.map(s => s.total),
            backgroundColor: palette,
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const st = standarData[ctx.dataIndex];
                  return `${fmtRp(st.total)} (${fmtPct(st.pct)})`;
                }
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: {
                color: colors.text,
                callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + ' Jt' : (v >= 1000 ? (v / 1000).toFixed(0) + ' Rb' : v)
              },
              grid: { color: colors.grid }
            },
            y: {
              ticks: { color: colors.text, font: { size: 11.5, weight: '600' } },
              grid: { display: false }
            }
          }
        }
      });
    }

    if ($('reviewComplianceList')) {
      $('reviewComplianceList').innerHTML = m.compliance.map(c => renderComplianceCardHtml(c, false)).join('');
    }
  }

  /* ==========================================================================
     VIEW 7: ASISTEN INPUT ARKAS (1-KLIK SALIN + RINGKASAN BULAN + CENTANG)
     ========================================================================== */
  function bindAsistenEvents() {
    $('asistenMonthMode')?.addEventListener('change', renderAsistenView);
    $('asistenStatusFilter')?.addEventListener('change', renderAsistenView);
    $('asistenSearchInput')?.addEventListener('input', renderAsistenView);
  }

  function renderAsistenView() {
    const container = $('asistenContainer');
    if (!container) return;

    const allRows = appState.schoolData.draft_kk_arkas || [];
    const doneCount = allRows.filter(r => r.sudah_input_arkas === 'YA').length;
    const pct = allRows.length > 0 ? Math.round((doneCount / allRows.length) * 100) : 0;

    if ($('asistenProgressText')) $('asistenProgressText').textContent = `${doneCount} / ${allRows.length} item selesai (${pct}%)`;
    if ($('asistenProgressFill')) $('asistenProgressFill').style.width = `${pct}%`;

    const monthMode = $('asistenMonthMode')?.value || 'FILLED';
    const statusFilter = $('asistenStatusFilter')?.value || 'ALL';
    const kw = ($('asistenSearchInput')?.value || '').trim().toLowerCase();

    const filtered = allRows.filter(r => {
      const isDone = r.sudah_input_arkas === 'YA';
      if (statusFilter === 'YA' && !isDone) return false;
      if (statusFilter === 'BELUM' && isDone) return false;
      if (kw) {
        const keg = appState.kegMap[r.kode_kegiatan] || {};
        const rek = appState.rekMap[r.kode_rekening] || {};
        const hay = `${r.kode_kegiatan} ${keg.uraian || ''} ${r.kode_rekening} ${rek.rincian_objek || ''} ${r.uraian_barang}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div class="card empty-state">Tidak ada item pada filter ini.</div>`;
      return;
    }

    const groups = [];
    const groupMap = {};
    filtered.forEach(r => {
      if (!groupMap[r.kode_kegiatan]) {
        groupMap[r.kode_kegiatan] = { kode: r.kode_kegiatan, items: [] };
        groups.push(groupMap[r.kode_kegiatan]);
      }
      groupMap[r.kode_kegiatan].items.push(r);
    });

    container.innerHTML = groups.map(g => {
      const keg = appState.kegMap[g.kode] || {};
      const rowsHtml = g.items.map(r => {
        const rek = appState.rekMap[r.kode_rekening] || {};
        const isDone = r.sudah_input_arkas === 'YA';
        const monthPills = MONTH_KEYS.map((mk, idx) => {
          const v = num(r[mk]);
          if (monthMode === 'FILLED' && v <= 0) return '';
          return `<span class="month-vol-pill ${v <= 0 ? 'zero' : ''}">${MONTH_SHORT[idx]}: ${v}</span>`;
        }).filter(Boolean).join('');

        return `
          <tr class="${isDone ? 'done-row' : ''}">
            <td style="width:44px;text-align:center">
              <input type="checkbox" class="asisten-done-chk" data-toggle-id="${esc(r.id_kk)}" ${isDone ? 'checked' : ''} title="Tandai sudah diinput ke ARKAS resmi" style="width:18px;height:18px;cursor:pointer;accent-color:var(--success)" />
            </td>
            <td>
              <button type="button" class="copy-chip" data-copy-val="${esc(r.kode_rekening)}" data-copy-lbl="Kode Rekening" title="Salin Kode Rekening">
                <span>${esc(r.kode_rekening)}</span>${ICONS.copy}
              </button>
              <div class="muted" style="margin-top:3px">${esc(rek.rincian_objek || '')}</div>
            </td>
            <td>
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px">
                <div>
                  <strong>${esc(r.uraian_barang)}</strong>
                  ${r.id_barang === 'MANUAL' ? '<span class="badge badge-warning" style="margin-left:4px">Manual</span>' : ''}
                  <div class="muted">${esc(r.satuan)} &bull; Harga: <strong>${fmtRp(r.harga_satuan)}</strong></div>
                </div>
                <button type="button" class="copy-inline-btn" data-copy-val="${esc(r.uraian_barang)}" data-copy-lbl="Uraian Barang" title="Salin Uraian Barang">
                  ${ICONS.copy}
                </button>
              </div>
            </td>
            <td>
              <div class="month-badge-list">${monthPills || '<span class="muted">-</span>'}</div>
            </td>
            <td class="text-right">
              <strong>${fmtRp(r.total_anggaran)}</strong>
              <div class="muted">Total Vol: ${num(r.total_volume)}</div>
            </td>
          </tr>
        `;
      }).join('');

      return `
        <div class="asisten-group-card">
          <div class="asisten-group-head">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <button type="button" class="copy-chip" data-copy-val="${esc(g.kode)}" data-copy-lbl="Kode Kegiatan" title="Salin Kode Kegiatan">
                <strong>${esc(g.kode)}</strong>${ICONS.copy}
              </button>
              <strong>${esc(keg.uraian || '-')}</strong>
              <span class="muted">(${esc(keg.program || '')})</span>
            </div>
            <span class="badge badge-neutral">${g.items.length} rincian</span>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:44px;text-align:center">&#10003;</th>
                  <th style="width:230px">Rekening Belanja (Klik Salin)</th>
                  <th style="width:290px">Uraian Barang / Jasa (Klik Salin)</th>
                  <th>Distribusi Volume Bulanan</th>
                  <th class="text-right" style="width:140px">Total</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-copy-val]').forEach(btn => {
      btn.addEventListener('click', () => copyText(btn.dataset.copyVal, btn.dataset.copyLbl));
    });

    container.querySelectorAll('.asisten-done-chk').forEach(chk => {
      chk.addEventListener('change', async () => {
        const idKk = chk.dataset.toggleId;
        const val = chk.checked ? 'YA' : 'BELUM';
        try {
          await apiCall('toggleInputArkas', { id_kk: idKk, sudah_input_arkas: val }, false);
          const row = allRows.find(r => r.id_kk === idKk);
          if (row) row.sudah_input_arkas = val;
          renderAsistenView();
          toast(val === 'YA' ? 'Ditandai selesai diinput ke ARKAS.' : 'Status input dikembalikan ke Belum.', 'success');
        } catch (err) {
          chk.checked = !chk.checked;
          toast('Gagal menyimpan status centang: ' + err.message, 'error');
        }
      });
    });
  }

  /* ==========================================================================
     VIEW 8 & 9: PROFIL SEKOLAH (+ PENGAWAS & KOMITE) & PANEL ADMIN
     ========================================================================== */
  function bindProfilAdminEvents() {
    $('profilForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        kepala_sekolah: $('profKepsek').value.trim(),
        nip_kepala_sekolah: $('profNipKepsek').value.trim(),
        bendahara: $('profBendahara').value.trim(),
        nip_bendahara: $('profNipBendahara').value.trim(),
        nama_pengawas: ($('profPengawas')?.value || '').trim(),
        nip_pengawas: ($('profNipPengawas')?.value || '').trim(),
        nama_komite: ($('profKomite')?.value || '').trim(),
        new_password: $('profNewPass').value || ''
      };
      try {
        const res = await apiCall('updateSchoolProfile', payload, true, 'Menyimpan perubahan profil & penandatangan...');
        appState.user.kepala_sekolah = res.kepala_sekolah;
        appState.user.nip_kepala_sekolah = res.nip_kepala_sekolah;
        appState.user.bendahara = res.bendahara;
        appState.user.nip_bendahara = res.nip_bendahara;
        appState.user.nama_pengawas = res.nama_pengawas || '';
        appState.user.nip_pengawas = res.nip_pengawas || '';
        appState.user.nama_komite = res.nama_komite || '';
        if (res.password_changed && payload.new_password) {
          appState.auth.password = payload.new_password;
          localStorage.setItem(SESSION_KEY, JSON.stringify(appState.auth));
        }
        $('profNewPass').value = '';
        renderProfilView();
        toast('Profil sekolah & pejabat penandatangan berhasil diperbarui.', 'success');
      } catch (err) {
        toast('Gagal memperbarui profil: ' + err.message, 'error');
      }
    });

    $('btnReloadAdminUsers')?.addEventListener('click', loadAdminUsers);
    $('btnClearServerCache')?.addEventListener('click', async () => {
      try {
        await apiCall('clearCache', {}, true, 'Membersihkan cache server...');
        window.PBDCatalog?.invalidatePriorityCache();
        toast('Cache master server berhasil dibersihkan.', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function renderProfilView() {
    const s = appState.sekolah || {};
    const u = appState.user || {};
    if ($('profilSchoolDetails')) {
      $('profilSchoolDetails').innerHTML = `
        <div class="detail-row"><span>NPSN</span><strong>${esc(s.npsn)}</strong></div>
        <div class="detail-row"><span>Nama Satuan Pendidikan</span><strong>${esc(s.nama_sekolah)}</strong></div>
        <div class="detail-row"><span>Status Sekolah</span><strong>${esc(s.status_sekolah)} (Batas Honor: ${String(s.status_sekolah).toLowerCase() === 'swasta' ? '40%' : '20%'})</strong></div>
        <div class="detail-row"><span>Kecamatan</span><strong>${esc(s.kecamatan)}</strong></div>
        <div class="detail-row"><span>Jumlah Murid Dapodik</span><strong>${s.jumlah_murid || 0} Murid</strong></div>
        <div class="detail-row"><span>Pagu BOSP Reguler TA ${esc(s.tahun_anggaran)}</span><strong style="color:var(--link)">${fmtRp(s.pagu)}</strong></div>
        <div class="detail-row"><span>Pengawas Sekolah</span><strong>${esc(u.nama_pengawas || 'Belum diisi')}</strong></div>
        <div class="detail-row"><span>Ketua Komite Sekolah</span><strong>${esc(u.nama_komite || 'Belum diisi')}</strong></div>
        <div class="detail-row"><span>Peran Akun</span><strong>${esc(u.role)} (${esc(u.status)})</strong></div>
      `;
    }
    if ($('profKepsek')) $('profKepsek').value = u.kepala_sekolah || '';
    if ($('profNipKepsek')) $('profNipKepsek').value = u.nip_kepala_sekolah || '';
    if ($('profBendahara')) $('profBendahara').value = u.bendahara || '';
    if ($('profNipBendahara')) $('profNipBendahara').value = u.nip_bendahara || '';
    if ($('profPengawas')) $('profPengawas').value = u.nama_pengawas || '';
    if ($('profNipPengawas')) $('profNipPengawas').value = u.nip_pengawas || '';
    if ($('profKomite')) $('profKomite').value = u.nama_komite || '';
  }

  async function loadAdminUsers() {
    if (appState.user?.role !== 'admin') return;
    try {
      const users = await apiCall('adminListUsers', {}, true, 'Memuat daftar akun sekolah...');
      appState.adminUsers = users || [];
      renderAdminUsersTable();
    } catch (err) {
      toast('Gagal memuat daftar akun: ' + err.message, 'error');
    }
  }

  function renderAdminUsersTable() {
    const tbody = $('adminUsersTbody');
    if (!tbody) return;
    if (appState.adminUsers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada akun sekolah terdaftar.</td></tr>`;
      return;
    }

    tbody.innerHTML = appState.adminUsers.map(u => {
      const st = String(u.status || '').toLowerCase();
      const badgeCls = st === 'aktif' ? 'badge-success' : (st === 'pending' ? 'badge-warning' : 'badge-danger');
      return `
        <tr>
          <td><code>${esc(u.npsn)}</code></td>
          <td><strong>${esc(u.nama_sekolah || '-')}</strong><div class="muted">${esc(u.kecamatan || '')}</div></td>
          <td><span class="badge badge-info">${esc(u.status_sekolah || '-')}</span><div style="margin-top:3px;font-weight:700">${fmtRp(u.pagu)}</div></td>
          <td>
            <div>KS: ${esc(u.kepala_sekolah)}</div>
            <div class="muted">Bend: ${esc(u.bendahara)}</div>
          </td>
          <td><span class="badge badge-neutral">${esc(u.role)}</span></td>
          <td><span class="badge ${badgeCls}">${esc(u.status)}</span></td>
          <td>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              ${st !== 'aktif' ? `<button type="button" class="btn btn-success btn-xs" data-set-status="aktif" data-target-npsn="${esc(u.npsn)}">Setujui (Aktif)</button>` : ''}
              ${st === 'aktif' && u.npsn !== appState.user.npsn ? `<button type="button" class="btn btn-secondary btn-xs" data-set-status="nonaktif" data-target-npsn="${esc(u.npsn)}">Nonaktifkan</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-set-status]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const target = btn.dataset.targetNpsn;
        const newStatus = btn.dataset.setStatus;
        try {
          await apiCall('adminUpdateUserStatus', { target_npsn: target, status: newStatus }, true, 'Memperbarui status akun...');
          toast(`Status akun NPSN ${target} diubah menjadi ${newStatus}.`, 'success');
          await loadAdminUsers();
        } catch (err) {
          toast('Gagal memperbarui status: ' + err.message, 'error');
        }
      });
    });
  }

  /* ==========================================================================
     DRAWER PANDUAN REGULASI BOS (PERMENDIKDASMEN NO. 8 TAHUN 2026)
     ========================================================================== */
  function bindPanduanEvents() {
    $('btnOpenPanduan')?.addEventListener('click', () => {
      renderPanduanDrawer();
      $('drawerPanduan')?.classList.remove('hidden');
    });
    $('btnClosePanduan')?.addEventListener('click', () => $('drawerPanduan')?.classList.add('hidden'));
    $('drawerPanduan')?.addEventListener('click', (e) => {
      if (e.target.id === 'drawerPanduan') $('drawerPanduan').classList.add('hidden');
    });
    $('panduanSearchInput')?.addEventListener('input', renderPanduanCards);
  }

  function renderPanduanDrawer() {
    const list = (appState.master && appState.master.panduan_regulasi) || [];
    const cats = ['ALL', ...Array.from(new Set(list.map(p => p.kategori)))];
    const chipWrap = $('panduanCatChips');
    if (chipWrap) {
      chipWrap.innerHTML = cats.map(c => `
        <button type="button" class="chip-btn ${appState.panduanCategory === c ? 'active' : ''}" data-pcat="${esc(c)}">
          ${c === 'ALL' ? 'Semua' : esc(c.replace(/_/g, ' '))}
        </button>
      `).join('');
      chipWrap.querySelectorAll('[data-pcat]').forEach(btn => {
        btn.addEventListener('click', () => {
          appState.panduanCategory = btn.dataset.pcat;
          renderPanduanDrawer();
        });
      });
    }
    renderPanduanCards();
  }

  function renderPanduanCards() {
    const wrap = $('panduanCardsList');
    if (!wrap) return;
    const list = (appState.master && appState.master.panduan_regulasi) || [];
    const kw = ($('panduanSearchInput')?.value || '').trim().toLowerCase();

    const filtered = list.filter(p => {
      if (appState.panduanCategory !== 'ALL' && p.kategori !== appState.panduanCategory) return false;
      if (kw && !`${p.judul} ${p.ringkasan_aturan} ${p.pasal_rujukan} ${p.kategori}`.toLowerCase().includes(kw)) return false;
      return true;
    });

    if (filtered.length === 0) {
      wrap.innerHTML = `<div class="empty-state">Tidak ada panduan yang cocok dengan pencarian Anda.</div>`;
      return;
    }

    wrap.innerHTML = filtered.map(p => `
      <article class="panduan-card">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
          <span class="badge badge-primary">${esc(p.kategori.replace(/_/g, ' '))}</span>
          <span class="muted">${esc(p.pasal_rujukan)}</span>
        </div>
        <h4>${esc(p.judul)}</h4>
        <p>${esc(p.ringkasan_aturan)}</p>
      </article>
    `).join('');
  }
})();
