/**
 * ============================================================================
 * MODUL KATALOG BELANJA ONLINE ANGGARAN & CHECKOUT KOLEKTIF — PBD ARKAS v2.0
 * - Step 1: Wajib pilih Program Kegiatan dahulu + Tombol Bintang Populer (★/☆)
 * - Step 2: Etalase Barang SSH + Filter Rekening + Tombol Bintang (★/☆)
 *           + Panel Item Manual + Mini Keranjang Live
 * - Step 3: Checkout Kolektif (Mode Draft RKAS & Mode Sinkron RKJP -> ARKAS -> Draft)
 *           + Samakan Harga Maksimal SSH, Preset 12 Bulan, Estimasi Pagu
 * - Plus  : Modal Kirim Item Lembar Kerja ARKAS PBD ke Draft KK (Pecah 12 Bln)
 *           + Sinkronisasi Auto-Populer & Dialog Konfirmasi Modern
 * ============================================================================
 */
window.PBDCatalog = (() => {
  const MONTH_KEYS = [
    'vol_jan', 'vol_feb', 'vol_mar', 'vol_apr', 'vol_mei', 'vol_jun',
    'vol_jul', 'vol_agu', 'vol_sep', 'vol_okt', 'vol_nov', 'vol_des'
  ];
  const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const STAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  let ctx = null; // Dihubungkan oleh app.js saat init(context)

  const state = {
    step: 1,
    rkjpContext: null,      // null = Mode Draft KK | { id_rkjp, no, identifikasi, kegiatan_benahi, penjelasan_implementasi_kegiatan }
    kegMode: 'PRIORITAS',   // 'PRIORITAS' | 'ALL'
    selectedKeg: null,
    jenisBelanja: 'Semua',  // 'Semua' | 'Operasi' | 'Modal'
    showAllRek: false,
    selectedRek: '',
    searchKeyword: '',
    searchPage: 1,
    searchTotalPages: 1,
    searchTotal: 0,
    searchMode: 'PRIORITAS', // 'PRIORITAS' | 'SEARCH'
    products: [],
    priorityProductsCache: null,
    cart: [],
    pushDraftItems: []
  };

  const $ = (id) => document.getElementById(id);

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtRp(n) {
    return ctx ? ctx.fmtRp(n) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'));
  }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  async function askConfirm(opts) {
    if (ctx && typeof ctx.confirmDialog === 'function') {
      return await ctx.confirmDialog(opts);
    }
    return window.confirm(opts.message || 'Lanjutkan tindakan ini?');
  }

  function init(appContext) {
    ctx = appContext;
    bindEvents();
  }

  function invalidatePriorityCache() {
    state.priorityProductsCache = null;
  }

  /* ==========================================================================
     BINDING EVENTS
     ========================================================================== */
  function bindEvents() {
    document.querySelectorAll('.step-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.catStep);
        if (target === 2 && !state.selectedKeg) {
          ctx.toast('Pilih Program Kegiatan terlebih dahulu pada Langkah 1.', 'warning');
          return;
        }
        if (target === 3 && state.cart.length === 0) {
          ctx.toast('Keranjang belanja masih kosong. Pilih barang terlebih dahulu.', 'warning');
          return;
        }
        goToStep(target);
      });
    });

    // Step 1: Filter & pencarian kegiatan
    document.querySelectorAll('#catKegFilterTabs .pill-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#catKegFilterTabs .pill-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.kegMode = btn.dataset.kegMode;
        renderKegiatanGrid();
      });
    });
    $('catStandarFilter')?.addEventListener('change', renderKegiatanGrid);
    $('catKegSearch')?.addEventListener('input', renderKegiatanGrid);

    // Step 2: Ganti kegiatan, filter jenis, rekening, cari barang, manual item
    $('btnChangeKegiatan')?.addEventListener('click', () => goToStep(1));

    document.querySelectorAll('#catJenisBtns .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#catJenisBtns .seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.jenisBelanja = btn.dataset.jenis;
        state.selectedRek = '';
        renderRekeningSidebar();
        populateManualRekeningSelect();
        loadProducts(1);
      });
    });

    $('btnToggleAllRek')?.addEventListener('click', () => {
      state.showAllRek = !state.showAllRek;
      $('btnToggleAllRek').textContent = state.showAllRek ? 'Tampilkan Populer' : 'Lihat Semua';
      renderRekeningSidebar();
    });

    $('catRekSearch')?.addEventListener('input', renderRekeningSidebar);

    $('btnCatSearchBarang')?.addEventListener('click', () => {
      state.searchKeyword = ($('catBarangKeyword')?.value || '').trim();
      state.searchMode = 'SEARCH';
      loadProducts(1);
    });

    $('catBarangKeyword')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        state.searchKeyword = (e.target.value || '').trim();
        state.searchMode = 'SEARCH';
        loadProducts(1);
      }
    });

    $('btnCatShowPriority')?.addEventListener('click', () => {
      state.selectedRek = '';
      state.searchKeyword = '';
      if ($('catBarangKeyword')) $('catBarangKeyword').value = '';
      state.searchMode = 'PRIORITAS';
      renderRekeningSidebar();
      loadProducts(1);
    });

    // Manual Item Inline Panel
    $('btnOpenManualItem')?.addEventListener('click', () => {
      populateManualRekeningSelect();
      $('manualItemPanel')?.classList.remove('hidden');
      $('manUraian')?.focus();
    });
    $('btnCloseManualItem')?.addEventListener('click', () => {
      $('manualItemPanel')?.classList.add('hidden');
    });
    $('btnAddManualToCart')?.addEventListener('click', handleAddManualItem);

    // Mini cart
    $('btnClearCart')?.addEventListener('click', async () => {
      if (state.cart.length === 0) return;
      const ok = await askConfirm({
        title: 'Kosongkan Keranjang Belanja?',
        message: `Seluruh ${state.cart.length} item yang sudah dikumpulkan di keranjang akan dihapus.`,
        okText: 'Ya, Kosongkan',
        tone: 'warning'
      });
      if (!ok) return;
      state.cart = [];
      renderMiniCart();
      updateCartBadges();
      renderProductGrid();
    });

    $('btnGoCheckout')?.addEventListener('click', () => {
      if (state.cart.length === 0) return;
      goToStep(3);
    });

    // Step 3: Checkout bulk actions & submit
    $('btnBackToShop')?.addEventListener('click', () => {
      goToStep(state.selectedKeg ? 2 : 1);
    });
    $('btnMatchAllMaxPrice')?.addEventListener('click', matchAllMaxPrices);
    $('btnCopyFirstPattern')?.addEventListener('click', copyFirstMonthPattern);
    $('btnSubmitCheckout')?.addEventListener('click', submitCheckout);

    // Modal Push ARKAS PBD -> Draft KK
    $('btnConfirmPushDraft')?.addEventListener('click', submitPushDraft);
  }

  /* ==========================================================================
     BUKA KATALOG BELANJA ONLINE (MODE DRAFT KK / MODE BLOK RKJP)
     ========================================================================== */
  function openCatalog(rkjpContext = null) {
    if (!ctx || !ctx.getMaster()) return;

    const prevKey = state.rkjpContext ? state.rkjpContext.id_rkjp : 'DRAFT_KK';
    const nextKey = rkjpContext ? rkjpContext.id_rkjp : 'DRAFT_KK';
    if (prevKey !== nextKey) {
      // Cegah keranjang dari konteks RKJP lain tercampur
      state.cart = [];
      state.selectedKeg = null;
    }
    state.rkjpContext = rkjpContext || null;

    updateKegiatanTabCounters();
    renderRkjpContextBanner();

    const savedPengusul = localStorage.getItem('pbd_last_pengusul') || '';
    if ($('checkoutPengusul')) {
      if (state.rkjpContext) {
        $('checkoutPengusul').value = savedPengusul || 'Tim PBD Sekolah';
      } else if (!$('checkoutPengusul').value) {
        $('checkoutPengusul').value = savedPengusul || '';
      }
    }

    const submitBtn = $('btnSubmitCheckout');
    if (submitBtn) {
      submitBtn.textContent = state.rkjpContext
        ? '+ Simpan ke Lembar Kerja ARKAS & Draft RKAS'
        : '+ Masukkan Semua ke Draft RKAS';
    }

    const titleEl = $('catalogModalTitle');
    if (titleEl) {
      titleEl.textContent = state.rkjpContext
        ? 'Katalog Belanja PBD (Sinkron ARKAS & Draft RKAS)'
        : 'Katalog Belanja Anggaran RKAS';
    }

    $('modalCatalog')?.classList.remove('hidden');
    updateCartBadges();
    renderMiniCart();
    goToStep(1);
  }

  function closeCatalog() {
    $('modalCatalog')?.classList.add('hidden');
  }

  function renderRkjpContextBanner() {
    const b1 = $('catRkjpContextBanner');
    const b2 = $('catalogRkjpContextBanner');
    const activeBanner = b1 || b2;
    if (!activeBanner) return;

    if (!state.rkjpContext) {
      if (b1) b1.classList.add('hidden');
      if (b2) b2.classList.add('hidden');
      return;
    }

    const r = state.rkjpContext;
    const label = `RKJP #${r.no || '-'} — ${r.kegiatan_benahi || r.identifikasi || '-'}`;

    if (b1) {
      b1.classList.remove('hidden');
      if ($('catRkjpContextTitle')) $('catRkjpContextTitle').textContent = label;
    } else if (b2) {
      b2.classList.remove('hidden');
      b2.innerHTML = `
        <div class="cat-rkjp-banner-inner">
          <span class="badge badge-success">MODE BELANJA PBD (RKJP)</span>
          <strong>${esc(label)}</strong>
          <span class="muted">Item yang di-checkout otomatis tersimpan ke Lembar Kerja ARKAS &amp; langsung masuk ke Draft Kertas Kerja RKAS.</span>
        </div>
      `;
    }
  }

  function updateKegiatanTabCounters() {
    const kegs = (ctx.getMaster() && ctx.getMaster().referensi_reguler) || [];
    const prioCount = kegs.filter(k => k.is_prioritas).length;
    const prioBtn = document.querySelector('#catKegFilterTabs [data-keg-mode="PRIORITAS"]');
    const allBtn = document.querySelector('#catKegFilterTabs [data-keg-mode="ALL"]');
    if (prioBtn) prioBtn.textContent = `Sering Digunakan SD (${prioCount})`;
    if (allBtn) allBtn.textContent = `Semua Kegiatan BOS (${kegs.length})`;
  }

  function goToStep(stepNum) {
    state.step = stepNum;
    [1, 2, 3].forEach(n => {
      $('catStep' + n)?.classList.toggle('hidden', n !== stepNum);
    });
    document.querySelectorAll('.step-pill').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.catStep) === stepNum);
    });

    const subtitles = {
      1: 'Langkah 1: Pilih Program Kegiatan terlebih dahulu sebelum memilih barang',
      2: 'Langkah 2: Kumpulkan barang SSH atau item manual ke keranjang belanja',
      3: state.rkjpContext
        ? 'Langkah 3: Atur harga & bulan, lalu simpan otomatis ke Lembar Kerja ARKAS & Draft RKAS'
        : 'Langkah 3: Atur harga, pecah volume 12 bulan, lalu masukkan ke Draft RKAS'
    };
    if ($('catalogStepSubtitle')) $('catalogStepSubtitle').textContent = subtitles[stepNum] || '';

    if (stepNum === 1) {
      renderKegiatanGrid();
    } else if (stepNum === 2) {
      renderSelectedKegiatanBanner();
      renderRekeningSidebar();
      populateManualRekeningSelect();
      renderMiniCart();
      loadProducts(state.searchPage || 1);
    } else if (stepNum === 3) {
      renderCheckoutView();
    }
  }

  /* ==========================================================================
     TOGGLE BINTANG POPULER (★/☆) & SINKRONISASI AUTO-POPULER LOKAL
     ========================================================================== */
  async function handleToggleStar(tipe, kodeKunci, kodeRekening, labelRingkas, btnEl) {
    if (!kodeKunci || kodeKunci === 'MANUAL') return;
    if (btnEl) btnEl.disabled = true;

    try {
      const res = await ctx.apiCall('togglePrioritas', {
        tipe,
        kode_kunci: kodeKunci,
        kode_rekening: kodeRekening || '',
        label_ringkas: labelRingkas || kodeKunci
      }, false);

      const isPrio = !!res.is_prioritas;
      const master = ctx.getMaster();

      if (tipe === 'KEGIATAN' && master && Array.isArray(master.referensi_reguler)) {
        const target = master.referensi_reguler.find(k => k.kode_kegiatan === kodeKunci);
        if (target) {
          target.is_prioritas = isPrio;
          target.urutan_prioritas = isPrio ? 500 : 9999;
        }
        master.referensi_reguler.sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_kegiatan.localeCompare(b.kode_kegiatan));
        updateKegiatanTabCounters();
        renderKegiatanGrid();
      } else if (tipe === 'REKENING' && master) {
        const updateList = (arr) => {
          const t = (arr || []).find(r => r.kode_rekening === kodeKunci);
          if (t) {
            t.is_prioritas = isPrio;
            t.urutan_prioritas = isPrio ? 500 : 9999;
          }
          (arr || []).sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_rekening.localeCompare(b.kode_rekening));
        };
        updateList(master.rekening_operasi);
        updateList(master.rekening_modal);
        renderRekeningSidebar();
        populateManualRekeningSelect();
      } else if (tipe === 'BARANG') {
        state.priorityProductsCache = null;
        const prod = state.products.find(p => p.id_barang === kodeKunci);
        if (prod) {
          prod.is_prioritas = isPrio;
          prod.urutan_prioritas = isPrio ? 500 : 9999;
        }
        if (state.searchMode === 'PRIORITAS' && !isPrio) {
          state.products = state.products.filter(p => p.id_barang !== kodeKunci);
        }
        renderProductGrid();
      }

      ctx.toast(
        isPrio
          ? `★ "${labelRingkas || kodeKunci}" ditambahkan ke daftar populer.`
          : `"${labelRingkas || kodeKunci}" dilepas dari daftar populer.`,
        isPrio ? 'success' : 'info'
      );
    } catch (err) {
      ctx.toast('Gagal mengubah status populer: ' + err.message, 'error');
    } finally {
      if (btnEl) btnEl.disabled = false;
    }
  }

  function syncAutoPopulerLocal(items) {
    const master = ctx.getMaster();
    if (!master || !Array.isArray(items) || items.length === 0) return;

    let touchedKeg = false;
    let touchedRek = false;

    items.forEach(it => {
      if (it.kode_kegiatan && Array.isArray(master.referensi_reguler)) {
        const k = master.referensi_reguler.find(x => x.kode_kegiatan === it.kode_kegiatan);
        if (k && !k.is_prioritas) {
          k.is_prioritas = true;
          k.urutan_prioritas = 500;
          touchedKeg = true;
        }
      }
      if (it.kode_rekening) {
        const allRek = [].concat(master.rekening_operasi || [], master.rekening_modal || []);
        const r = allRek.find(x => x.kode_rekening === it.kode_rekening);
        if (r && !r.is_prioritas) {
          r.is_prioritas = true;
          r.urutan_prioritas = 500;
          touchedRek = true;
        }
      }
      if (it.id_barang && it.id_barang !== 'MANUAL') {
        state.priorityProductsCache = null;
      }
    });

    if (touchedKeg) {
      master.referensi_reguler.sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_kegiatan.localeCompare(b.kode_kegiatan));
      updateKegiatanTabCounters();
    }
    if (touchedRek) {
      (master.rekening_operasi || []).sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_rekening.localeCompare(b.kode_rekening));
      (master.rekening_modal || []).sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_rekening.localeCompare(b.kode_rekening));
    }
  }

  /* ==========================================================================
     STEP 1: PEMILIH PROGRAM KEGIATAN (WAJIB + BINTANG POPULER)
     ========================================================================== */
  function renderKegiatanGrid() {
    const grid = $('catKegiatanGrid');
    if (!grid) return;

    const allKeg = (ctx.getMaster() && ctx.getMaster().referensi_reguler) || [];
    const standar = $('catStandarFilter')?.value || 'ALL';
    const kw = ($('catKegSearch')?.value || '').trim().toLowerCase();

    const filtered = allKeg.filter(k => {
      if (state.kegMode === 'PRIORITAS' && !k.is_prioritas && !kw) return false;
      if (standar !== 'ALL' && k.kode_standar !== standar) return false;
      if (kw) {
        const hay = `${k.kode_kegiatan} ${k.program} ${k.sub_program} ${k.uraian}`.toLowerCase();
        if (!kw.split(/\s+/).every(t => hay.includes(t))) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Tidak ada kegiatan yang cocok. Coba klik tab <strong>Semua Kegiatan BOS</strong> atau ubah kata kunci.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(k => `
      <article class="keg-card" data-select-keg="${esc(k.kode_kegiatan)}">
        <div class="keg-card-top">
          <span class="badge badge-primary">${esc(k.kode_kegiatan)}</span>
          <div class="keg-card-top-right" style="display:flex;align-items:center;gap:6px">
            ${k.is_prioritas ? '<span class="badge badge-success">Populer SD</span>' : `<span class="badge badge-neutral">${esc(k.program)}</span>`}
            <button type="button"
              class="btn-star star-btn sm ${k.is_prioritas ? 'active' : ''}"
              data-star-keg="${esc(k.kode_kegiatan)}"
              title="${k.is_prioritas ? 'Lepas dari Kegiatan Populer' : 'Tandai sebagai Kegiatan Populer'}">
              ${STAR_SVG}
            </button>
          </div>
        </div>
        <h4>${esc(k.uraian)}</h4>
        <p class="muted">${esc(k.program)} &bull; ${esc(k.sub_program)}</p>
      </article>
    `).join('');

    grid.querySelectorAll('[data-star-keg]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const kode = btn.dataset.starKeg;
        const kegObj = allKeg.find(k => k.kode_kegiatan === kode);
        handleToggleStar('KEGIATAN', kode, '', kegObj ? kegObj.uraian : kode, btn);
      });
    });

    grid.querySelectorAll('[data-select-keg]').forEach(card => {
      card.addEventListener('click', () => {
        const kode = card.dataset.selectKeg;
        state.selectedKeg = allKeg.find(k => k.kode_kegiatan === kode) || null;
        if (state.selectedKeg) {
          state.searchMode = state.selectedRek || state.searchKeyword ? 'SEARCH' : 'PRIORITAS';
          goToStep(2);
        }
      });
    });
  }

  function renderSelectedKegiatanBanner() {
    const k = state.selectedKeg;
    if (!k) return;
    if ($('catSelectedKegCode')) $('catSelectedKegCode').textContent = k.kode_kegiatan;
    if ($('catSelectedKegTitle')) $('catSelectedKegTitle').textContent = k.uraian;
    if ($('catSelectedKegSub')) $('catSelectedKegSub').textContent = ` (${k.program} — ${k.sub_program})`;
  }

  /* ==========================================================================
     STEP 2: SIDEBAR REKENING (+ BINTANG) & ETALASE PRODUK SSH + MANUAL
     ========================================================================== */
  function getFilteredRekeningList() {
    const master = ctx.getMaster();
    let list = [];
    if (state.jenisBelanja === 'Operasi' || state.jenisBelanja === 'Semua') {
      list = list.concat(master.rekening_operasi || []);
    }
    if (state.jenisBelanja === 'Modal' || state.jenisBelanja === 'Semua') {
      list = list.concat(master.rekening_modal || []);
    }
    list.sort((a, b) => (a.urutan_prioritas - b.urutan_prioritas) || a.kode_rekening.localeCompare(b.kode_rekening));
    return list;
  }

  function renderRekeningSidebar() {
    const wrap = $('catRekeningList');
    if (!wrap) return;
    const kw = ($('catRekSearch')?.value || '').trim().toLowerCase();
    let list = getFilteredRekeningList();

    if (!state.showAllRek && !kw) {
      const prioOnly = list.filter(r => r.is_prioritas);
      if (prioOnly.length > 0) list = prioOnly;
    }
    if (kw) {
      list = list.filter(r =>
        (r.kode_rekening + ' ' + r.rincian_objek).toLowerCase().includes(kw)
      );
    }

    const allBtnHtml = `
      <button type="button" class="rek-item ${!state.selectedRek ? 'active' : ''}" data-rek="">
        <strong>Semua Rekening</strong>
        <small>Tampilkan barang populer / hasil pencarian</small>
      </button>
    `;

    const itemsHtml = list.map(r => `
      <div class="rek-item-row rek-row-wrap ${state.selectedRek === r.kode_rekening ? 'active' : ''}">
        <button type="button" class="rek-item ${state.selectedRek === r.kode_rekening ? 'active' : ''}" data-rek="${esc(r.kode_rekening)}">
          <small>${esc(r.kode_rekening)} &bull; ${esc(r.jenis_belanja)}</small>
          <span>${esc(r.rincian_objek)}</span>
        </button>
        <button type="button"
          class="btn-star star-btn sm ${r.is_prioritas ? 'active' : ''}"
          data-star-rek="${esc(r.kode_rekening)}"
          title="${r.is_prioritas ? 'Lepas dari Rekening Populer' : 'Tandai sebagai Rekening Populer'}">
          ${STAR_SVG}
        </button>
      </div>
    `).join('');

    wrap.innerHTML = allBtnHtml + itemsHtml;

    wrap.querySelectorAll('[data-rek]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedRek = btn.dataset.rek || '';
        state.searchMode = state.selectedRek ? 'SEARCH' : (state.searchKeyword ? 'SEARCH' : 'PRIORITAS');
        renderRekeningSidebar();
        loadProducts(1);
      });
    });

    wrap.querySelectorAll('[data-star-rek]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const kode = btn.dataset.starRek;
        const rekObj = list.find(r => r.kode_rekening === kode);
        handleToggleStar('REKENING', kode, kode, rekObj ? rekObj.rincian_objek : kode, btn);
      });
    });
  }

  function populateManualRekeningSelect() {
    const sel = $('manRekSelect');
    if (!sel) return;
    const list = getFilteredRekeningList();
    sel.innerHTML = list.map(r => `
      <option value="${esc(r.kode_rekening)}" data-jenis="${esc(r.jenis_belanja)}" ${r.kode_rekening === state.selectedRek ? 'selected' : ''}>
        ${r.is_prioritas ? '★ ' : ''}${esc(r.kode_rekening)} — ${esc(r.rincian_objek)}
      </option>
    `).join('');
  }

  async function loadProducts(page = 1) {
    const grid = $('catBarangGrid');
    const info = $('catResultsInfo');
    if (!grid) return;

    state.searchPage = page;
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Memuat katalog barang SSH...</div>`;

    try {
      const isPrioMode = state.searchMode === 'PRIORITAS' && !state.selectedRek && !state.searchKeyword;

      if (isPrioMode) {
        if (!state.priorityProductsCache) {
          const res = await ctx.apiCall('getPriorityBarang', { jenis_belanja: 'Semua' }, false);
          state.priorityProductsCache = res.items || [];
        }
        let items = state.priorityProductsCache;
        if (state.jenisBelanja !== 'Semua') {
          items = items.filter(i => i.jenis_belanja.toLowerCase() === state.jenisBelanja.toLowerCase());
        }
        state.products = items;
        state.searchTotal = items.length;
        state.searchTotalPages = 1;
        if (info) {
          info.textContent = `Menampilkan ${items.length} barang populer SD (★). Pilih rekening di kiri atau ketik kata kunci untuk mencari 26.000+ barang SSH lainnya.`;
        }
      } else {
        const res = await ctx.apiCall('searchBarang', {
          jenis_belanja: state.jenisBelanja,
          kode_rekening: state.selectedRek,
          keyword: state.searchKeyword,
          page: page,
          page_size: 24
        }, false);
        state.products = res.items || [];
        state.searchTotal = res.total || 0;
        state.searchPage = res.page || 1;
        state.searchTotalPages = res.total_pages || 1;
        if (info) {
          const rekLabel = state.selectedRek ? ` pada rekening ${state.selectedRek}` : '';
          const kwLabel = state.searchKeyword ? ` untuk "${state.searchKeyword}"` : '';
          info.textContent = `Ditemukan ${state.searchTotal} barang SSH${rekLabel}${kwLabel} (Halaman ${state.searchPage}/${state.searchTotalPages}).`;
        }
      }

      renderProductGrid();
      renderPagination();
    } catch (err) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Gagal memuat katalog: ${esc(err.message)}</div>`;
    }
  }

  function renderProductGrid() {
    const grid = $('catBarangGrid');
    if (!grid) return;

    if (!state.products || state.products.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <p>Barang tidak ditemukan di katalog SSH.</p>
          <button type="button" class="btn btn-outline-primary btn-sm" id="btnEmptyOpenManual">+ Tambah sebagai Item Manual</button>
        </div>`;
      $('btnEmptyOpenManual')?.addEventListener('click', () => {
        populateManualRekeningSelect();
        $('manualItemPanel')?.classList.remove('hidden');
        if ($('manUraian') && state.searchKeyword) $('manUraian').value = state.searchKeyword;
        $('manUraian')?.focus();
      });
      return;
    }

    grid.innerHTML = state.products.map((p, idx) => {
      const inCart = state.cart.some(c =>
        c.kode_kegiatan === state.selectedKeg?.kode_kegiatan &&
        c.kode_rekening === p.kode_rekening &&
        c.id_barang === p.id_barang
      );
      return `
        <article class="product-card">
          <div>
            <div class="product-card-top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:6px">
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                <span class="badge ${p.jenis_belanja === 'Modal' ? 'badge-warning' : 'badge-info'}">${esc(p.jenis_belanja)}</span>
                ${p.is_prioritas ? '<span class="badge badge-success">Populer</span>' : ''}
              </div>
              <button type="button"
                class="btn-star star-btn sm ${p.is_prioritas ? 'active' : ''}"
                data-star-prod="${idx}"
                title="${p.is_prioritas ? 'Lepas dari Barang Populer' : 'Tandai sebagai Barang Populer'}">
                ${STAR_SVG}
              </button>
            </div>
            <div class="product-name">${esc(p.nama_barang)}</div>
            <div class="product-rek" style="margin-top:4px">${esc(p.kode_rekening)}${p.rincian_objek ? ' &bull; ' + esc(p.rincian_objek) : ''}</div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">
              <div class="product-price">${fmtRp(p.harga_maksimal || p.harga_barang)}</div>
              <span class="muted">/ ${esc(p.satuan || 'Unit')}</span>
            </div>
            <div class="muted" style="font-size:11px;margin-bottom:8px">Batas Atas SSH: ${fmtRp(p.harga_maksimal)}</div>
            <button type="button" class="btn ${inCart ? 'btn-success' : 'btn-primary'} btn-sm btn-block" data-add-prod="${idx}">
              ${inCart ? '✓ Di Keranjang (+ Tambah Lagi)' : '+ Tambah ke Keranjang'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-star-prod]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const p = state.products[Number(btn.dataset.starProd)];
        if (p) handleToggleStar('BARANG', p.id_barang, p.kode_rekening, p.nama_barang, btn);
      });
    });

    grid.querySelectorAll('[data-add-prod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = state.products[Number(btn.dataset.addProd)];
        if (p) addProductToCart(p);
      });
    });
  }

  function renderPagination() {
    const bar = $('catPagination');
    if (!bar) return;
    if (state.searchTotalPages <= 1) {
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML = `
      <button type="button" class="btn btn-secondary btn-xs" id="btnCatPrev" ${state.searchPage <= 1 ? 'disabled' : ''}>&larr; Prev</button>
      <span class="muted">${state.searchPage} / ${state.searchTotalPages}</span>
      <button type="button" class="btn btn-secondary btn-xs" id="btnCatNext" ${state.searchPage >= state.searchTotalPages ? 'disabled' : ''}>Next &rarr;</button>
    `;
    $('btnCatPrev')?.addEventListener('click', () => loadProducts(state.searchPage - 1));
    $('btnCatNext')?.addEventListener('click', () => loadProducts(state.searchPage + 1));
  }

  function addProductToCart(p) {
    if (!state.selectedKeg) {
      ctx.toast('Pilih Program Kegiatan terlebih dahulu.', 'warning');
      goToStep(1);
      return;
    }

    const existing = state.cart.find(c =>
      c.kode_kegiatan === state.selectedKeg.kode_kegiatan &&
      c.kode_rekening === p.kode_rekening &&
      c.id_barang === p.id_barang
    );

    if (existing) {
      existing.vol_jan = num(existing.vol_jan) + 1;
      ctx.toast(`Volume "${p.nama_barang}" ditambah di keranjang.`, 'info');
    } else {
      state.cart.push({
        uid: 'C-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        kode_kegiatan: state.selectedKeg.kode_kegiatan,
        kegiatan_uraian: state.selectedKeg.uraian,
        jenis_belanja: p.jenis_belanja || (p.kode_rekening.startsWith('5.2.') ? 'Modal' : 'Operasi'),
        kode_rekening: p.kode_rekening,
        rincian_objek: p.rincian_objek || ctx.getRekeningLabel(p.kode_rekening),
        id_barang: p.id_barang,
        uraian_barang: p.nama_barang,
        satuan: p.satuan || 'Unit',
        harga_satuan: num(p.harga_maksimal || p.harga_barang),
        harga_maksimal: num(p.harga_maksimal || p.harga_barang),
        sumber_program: state.rkjpContext ? 'PRIORITAS_PBD' : 'NON_PRIORITAS',
        vol_jan: 1, vol_feb: 0, vol_mar: 0, vol_apr: 0, vol_mei: 0, vol_jun: 0,
        vol_jul: 0, vol_agu: 0, vol_sep: 0, vol_okt: 0, vol_nov: 0, vol_des: 0
      });
      ctx.toast(`"${p.nama_barang}" masuk ke keranjang.`, 'success');
    }

    updateCartBadges();
    renderMiniCart();
    renderProductGrid();
  }

  function handleAddManualItem() {
    if (!state.selectedKeg) {
      ctx.toast('Pilih Program Kegiatan terlebih dahulu.', 'warning');
      return;
    }
    const sel = $('manRekSelect');
    const kodeRek = sel?.value || '';
    const opt = sel?.selectedOptions?.[0];
    const jenis = opt?.dataset?.jenis || (kodeRek.startsWith('5.2.') ? 'Modal' : 'Operasi');
    const uraian = ($('manUraian')?.value || '').trim();
    const satuan = ($('manSatuan')?.value || '').trim() || 'Paket';
    const harga = num($('manHarga')?.value);

    if (!kodeRek || !uraian) {
      ctx.toast('Rekening belanja dan uraian barang/jasa wajib diisi.', 'warning');
      return;
    }

    state.cart.push({
      uid: 'M-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      kode_kegiatan: state.selectedKeg.kode_kegiatan,
      kegiatan_uraian: state.selectedKeg.uraian,
      jenis_belanja: jenis,
      kode_rekening: kodeRek,
      rincian_objek: ctx.getRekeningLabel(kodeRek),
      id_barang: 'MANUAL',
      uraian_barang: uraian,
      satuan: satuan,
      harga_satuan: harga,
      harga_maksimal: 0,
      sumber_program: state.rkjpContext ? 'PRIORITAS_PBD' : 'NON_PRIORITAS',
      vol_jan: 1, vol_feb: 0, vol_mar: 0, vol_apr: 0, vol_mei: 0, vol_jun: 0,
      vol_jul: 0, vol_agu: 0, vol_sep: 0, vol_okt: 0, vol_nov: 0, vol_des: 0
    });

    if ($('manUraian')) $('manUraian').value = '';
    if ($('manSatuan')) $('manSatuan').value = '';
    if ($('manHarga')) $('manHarga').value = '';
    $('manualItemPanel')?.classList.add('hidden');

    ctx.toast(`Item manual "${uraian}" masuk ke keranjang.`, 'success');
    updateCartBadges();
    renderMiniCart();
  }

  function updateCartBadges() {
    const count = state.cart.length;
    if ($('cartCountBadge')) $('cartCountBadge').textContent = String(count);
    if ($('miniCartCount')) $('miniCartCount').textContent = String(count);
    if ($('btnGoCheckout')) $('btnGoCheckout').disabled = count === 0;
  }

  function renderMiniCart() {
    const list = $('miniCartList');
    if (!list) return;
    if (state.cart.length === 0) {
      list.innerHTML = `<div class="empty-state" style="padding:24px 8px">Keranjang masih kosong.<br>Klik <strong>+ Tambah ke Keranjang</strong> pada barang yang dibutuhkan.</div>`;
      return;
    }

    list.innerHTML = state.cart.map((c, idx) => {
      const vol = sumItemVol(c);
      return `
        <div class="mini-cart-item">
          <div style="min-width:0">
            <div style="font-weight:700;word-break:break-word">${esc(c.uraian_barang)}</div>
            <div class="muted" style="font-size:11px">${esc(c.kode_kegiatan)} &bull; ${esc(c.kode_rekening)}</div>
            <div style="font-size:11.5px;margin-top:2px;color:var(--primary);font-weight:700">
              ${vol} ${esc(c.satuan)} &times; ${fmtRp(c.harga_satuan)}
              ${c.id_barang === 'MANUAL' ? '<span class="badge badge-warning" style="margin-left:4px">Manual</span>' : ''}
            </div>
          </div>
          <button type="button" class="link-btn danger" data-remove-cart="${idx}" title="Hapus">&times;</button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-remove-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.cart.splice(Number(btn.dataset.removeCart), 1);
        updateCartBadges();
        renderMiniCart();
        renderProductGrid();
      });
    });
  }

  /* ==========================================================================
     STEP 3: CHECKOUT KOLEKTIF (HARGA, PRESET 12 BULAN & DAMPAK PAGU)
     ========================================================================== */
  function sumItemVol(item) {
    return MONTH_KEYS.reduce((acc, k) => acc + num(item[k]), 0);
  }

  function renderCheckoutView() {
    const wrap = $('checkoutItemsContainer');
    if (!wrap) return;

    if (state.cart.length === 0) {
      wrap.innerHTML = `<div class="empty-state">Keranjang belanja kosong. Klik <strong>+ Tambah Barang Lagi</strong> untuk memilih item.</div>`;
      updateCheckoutSummary();
      return;
    }

    const existingDraft = ctx.getDraftKk() || [];

    wrap.innerHTML = state.cart.map((c, idx) => {
      const totalVol = sumItemVol(c);
      const subtotal = Math.round(totalVol * num(c.harga_satuan));
      const overMax = c.harga_maksimal > 0 && num(c.harga_satuan) > c.harga_maksimal;
      const willMerge = existingDraft.some(ex =>
        ex.kode_kegiatan === c.kode_kegiatan &&
        ex.kode_rekening === c.kode_rekening &&
        ((c.id_barang !== 'MANUAL' && ex.id_barang === c.id_barang) ||
         ex.uraian_barang.trim().toLowerCase() === c.uraian_barang.trim().toLowerCase())
      );

      const monthCells = MONTH_KEYS.map((mk, mIdx) => `
        <div class="m-cell">
          <label>${MONTH_LABELS[mIdx]}</label>
          <input type="number" min="0" step="any" value="${num(c[mk])}" data-cart-idx="${idx}" data-month-key="${mk}" />
        </div>
      `).join('');

      return `
        <div class="checkout-card" data-checkout-card="${idx}">
          <div class="checkout-card-head">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                <span class="badge badge-primary">#${idx + 1} &bull; ${esc(c.kode_kegiatan)}</span>
                <span class="badge badge-neutral">${esc(c.kode_rekening)}</span>
                ${state.rkjpContext ? '<span class="badge badge-success">PRIORITAS PBD</span>' : ''}
                ${c.id_barang === 'MANUAL' ? '<span class="badge badge-warning">Item Manual</span>' : '<span class="badge badge-info">SSH</span>'}
                ${willMerge ? '<span class="badge badge-success">Akan Auto-Merge dengan Draft</span>' : ''}
              </div>
              <div style="font-weight:800;font-size:14.5px">${esc(c.uraian_barang)}</div>
              <div class="muted">${esc(c.kegiatan_uraian || '')} &bull; ${esc(c.rincian_objek || '')}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <strong data-item-subtotal="${idx}" style="font-size:15px;color:var(--primary)">${fmtRp(subtotal)}</strong>
              <button type="button" class="btn btn-ghost btn-xs" style="color:var(--danger)" data-del-checkout="${idx}" title="Hapus Item">&times; Hapus</button>
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label>Harga Satuan (Rp) ${c.harga_maksimal > 0 ? `<small class="muted">(Maks SSH: ${fmtRp(c.harga_maksimal)})</small>` : '<small class="muted">(Manual)</small>'}</label>
              <input type="number" min="0" value="${num(c.harga_satuan)}" data-cart-price="${idx}" style="${overMax ? 'border-color:var(--danger)' : ''}" />
              ${overMax ? `<small style="color:var(--danger);font-weight:600">Melebihi batas atas SSH (${fmtRp(c.harga_maksimal)})!</small>` : ''}
            </div>
            <div class="form-group">
              <label>Satuan</label>
              <input type="text" value="${esc(c.satuan)}" data-cart-satuan="${idx}" />
            </div>
            <div class="form-group">
              <label>Aksi Cepat Distribusi Bulan</label>
              <div class="preset-bar">
                <button type="button" class="btn btn-secondary btn-xs" data-preset="ALL" data-pidx="${idx}">12 Bln</button>
                <button type="button" class="btn btn-secondary btn-xs" data-preset="TW" data-pidx="${idx}">Triwulan</button>
                <button type="button" class="btn btn-secondary btn-xs" data-preset="SEM" data-pidx="${idx}">Semester</button>
                <button type="button" class="btn btn-ghost btn-xs" data-preset="ZERO" data-pidx="${idx}">Reset 0</button>
              </div>
            </div>
          </div>

          <div class="month-input-grid">
            ${monthCells}
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-cart-price]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.cartPrice);
        state.cart[idx].harga_satuan = num(inp.value);
        refreshSingleCheckoutSubtotal(idx);
        updateCheckoutSummary();
      });
    });

    wrap.querySelectorAll('[data-cart-satuan]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.cartSatuan);
        state.cart[idx].satuan = inp.value;
      });
    });

    wrap.querySelectorAll('[data-month-key]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.cartIdx);
        const mk = inp.dataset.monthKey;
        state.cart[idx][mk] = num(inp.value);
        refreshSingleCheckoutSubtotal(idx);
        updateCheckoutSummary();
      });
    });

    wrap.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pidx);
        const mode = btn.dataset.preset;
        applyMonthPreset(state.cart[idx], mode);
        renderCheckoutView();
      });
    });

    wrap.querySelectorAll('[data-del-checkout]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.cart.splice(Number(btn.dataset.delCheckout), 1);
        updateCartBadges();
        renderMiniCart();
        renderCheckoutView();
      });
    });

    updateCheckoutSummary();
  }

  function applyMonthPreset(item, mode) {
    const baseVal = Math.max(1, num(item.vol_jan) || sumItemVol(item) || 1);
    MONTH_KEYS.forEach(k => { item[k] = 0; });
    if (mode === 'ALL') {
      MONTH_KEYS.forEach(k => { item[k] = baseVal; });
    } else if (mode === 'TW') {
      ['vol_jan', 'vol_apr', 'vol_jul', 'vol_okt'].forEach(k => { item[k] = baseVal; });
    } else if (mode === 'SEM') {
      ['vol_jan', 'vol_jul'].forEach(k => { item[k] = baseVal; });
    }
  }

  function matchAllMaxPrices() {
    let changed = 0;
    state.cart.forEach(c => {
      if (c.harga_maksimal > 0) {
        c.harga_satuan = c.harga_maksimal;
        changed++;
      }
    });
    renderCheckoutView();
    ctx.toast(`Harga ${changed} item SSH disamakan dengan batas maksimal.`, 'success');
  }

  function copyFirstMonthPattern() {
    if (state.cart.length < 2) {
      ctx.toast('Minimal ada 2 item di keranjang untuk menyalin pola bulan.', 'warning');
      return;
    }
    const first = state.cart[0];
    for (let i = 1; i < state.cart.length; i++) {
      MONTH_KEYS.forEach(k => { state.cart[i][k] = num(first[k]); });
    }
    renderCheckoutView();
    ctx.toast('Pola distribusi bulan dari Item #1 berhasil disalin ke semua item.', 'success');
  }

  function refreshSingleCheckoutSubtotal(idx) {
    const c = state.cart[idx];
    if (!c) return;
    const total = Math.round(sumItemVol(c) * num(c.harga_satuan));
    const el = document.querySelector(`[data-item-subtotal="${idx}"]`);
    if (el) el.textContent = fmtRp(total);
  }

  function updateCheckoutSummary() {
    const cartTotal = state.cart.reduce((sum, c) => sum + Math.round(sumItemVol(c) * num(c.harga_satuan)), 0);
    const pagu = ctx.getSekolah().pagu || 0;
    const currentUsed = (ctx.getDraftKk() || []).reduce((s, r) => s + num(r.total_anggaran), 0);
    const estRemaining = pagu - (currentUsed + cartTotal);

    if ($('checkoutCartTotal')) $('checkoutCartTotal').textContent = fmtRp(cartTotal);
    const remEl = $('checkoutEstRemaining');
    if (remEl) {
      remEl.textContent = fmtRp(estRemaining);
      remEl.style.color = estRemaining < 0 ? 'var(--danger)' : 'var(--success)';
    }

    const warnings = [];
    if (estRemaining < 0) {
      warnings.push('Soft Warning: Total anggaran akan melebihi Pagu BOSP Reguler sekolah.');
    }
    const overMaxItems = state.cart.filter(c => c.harga_maksimal > 0 && num(c.harga_satuan) > c.harga_maksimal);
    if (overMaxItems.length > 0) {
      warnings.push(`${overMaxItems.length} item melebihi batas atas harga SSH.`);
    }
    if ($('checkoutWarningHint')) {
      $('checkoutWarningHint').textContent = warnings.join(' ');
    }
    if ($('btnSubmitCheckout')) {
      $('btnSubmitCheckout').disabled = state.cart.length === 0;
    }
  }

  async function submitCheckout() {
    if (state.cart.length === 0) return;
    const pengusul = ($('checkoutPengusul')?.value || '').trim();
    if (!pengusul) {
      ctx.toast('Isi Nama Pengusul / Guru / Unit terlebih dahulu.', 'warning');
      $('checkoutPengusul')?.focus();
      return;
    }

    for (let i = 0; i < state.cart.length; i++) {
      const c = state.cart[i];
      if (sumItemVol(c) <= 0) {
        ctx.toast(`Item #${i + 1} (${c.uraian_barang}) belum memiliki volume di bulan mana pun.`, 'warning');
        return;
      }
      if (c.harga_maksimal > 0 && num(c.harga_satuan) > c.harga_maksimal) {
        const lanjut = await askConfirm({
          title: 'Harga Melebihi Batas Atas SSH',
          message: `Harga satuan yang Anda masukkan lebih tinggi dari batas atas SSH (${fmtRp(c.harga_maksimal)}). Tetap simpan sebagai draft?`,
          detail: `${c.uraian_barang} — Input: ${fmtRp(c.harga_satuan)}`,
          okText: 'Tetap Simpan',
          tone: 'warning'
        });
        if (!lanjut) return;
      }
    }

    localStorage.setItem('pbd_last_pengusul', pengusul);
    const itemsSnapshot = [...state.cart];

    try {
      if (state.rkjpContext) {
        // MODE BELANJA DARI BLOK RKJP -> SIMPAN KE LEMBAR KERJA ARKAS + AUTO-MERGE KE DRAFT KK
        const res = await ctx.apiCall('checkoutArkasPbdAndDraft', {
          rkjp_context: state.rkjpContext,
          nama_pengusul: pengusul,
          items: itemsSnapshot
        }, true, 'Menyimpan ke Lembar Kerja ARKAS & menggabungkan ke Draft RKAS...');

        syncAutoPopulerLocal(itemsSnapshot);
        state.cart = [];
        state.rkjpContext = null;
        updateCartBadges();
        renderMiniCart();
        closeCatalog();

        const msgParts = [`${res.arkas_created} rincian masuk ke Lembar Kerja ARKAS`];
        if (res.created > 0) msgParts.push(`${res.created} baru di Draft RKAS`);
        if (res.merged > 0) msgParts.push(`${res.merged} digabung (auto-merge)`);
        ctx.toast(`Berhasil! ${msgParts.join(', ')}.`, 'success');
        await ctx.reloadSchoolData();
      } else {
        // MODE BELANJA LANGSUNG KE DRAFT KK RKAS
        const res = await ctx.apiCall('checkoutDraftKk', {
          nama_pengusul: pengusul,
          items: itemsSnapshot
        }, true, 'Menyimpan & mengelompokkan ke Draft Kertas Kerja RKAS...');

        syncAutoPopulerLocal(itemsSnapshot);
        ctx.setDraftKk(res.draft_kk_arkas || []);
        state.cart = [];
        updateCartBadges();
        renderMiniCart();
        closeCatalog();

        const msgParts = [];
        if (res.created > 0) msgParts.push(`${res.created} item baru ditambahkan`);
        if (res.merged > 0) msgParts.push(`${res.merged} item otomatis digabung (auto-merge)`);
        ctx.toast(`Berhasil! ${msgParts.join(', ')} dan tersusun rapi per rekening.`, 'success');
        ctx.onDataChanged();
      }
    } catch (err) {
      ctx.toast('Gagal menyimpan checkout: ' + err.message, 'error');
    }
  }

  /* ==========================================================================
     MODAL KIRIM ITEM LEMBAR KERJA ARKAS PBD -> DRAFT KK (PECAH 12 BULAN)
     ========================================================================== */
  function parseMonthsHint(bulanText, totalJumlah) {
    const vols = new Array(12).fill(0);
    const t = String(bulanText || '').toLowerCase();
    const tokens = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
    const hits = [];
    tokens.forEach((tok, idx) => {
      if (t.includes(tok)) hits.push(idx);
    });

    const qty = Math.max(1, num(totalJumlah));
    if (hits.length === 0) {
      vols[0] = qty;
    } else if (hits.length === 1) {
      vols[hits[0]] = qty;
    } else {
      const per = Math.floor(qty / hits.length);
      let rem = qty - (per * hits.length);
      hits.forEach(mIdx => {
        vols[mIdx] = per + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
      });
    }
    return vols;
  }

  function openPushDraftModal(selectedArkasItems) {
    if (!Array.isArray(selectedArkasItems) || selectedArkasItems.length === 0) {
      ctx.toast('Pilih minimal 1 item Lembar Kerja ARKAS untuk dikirim ke Draft RKAS.', 'warning');
      return;
    }

    state.pushDraftItems = selectedArkasItems.map(item => {
      const vols = parseMonthsHint(item.bulan_dianggarkan, item.jumlah);
      const copy = {
        id_arkas: item.id_arkas,
        kode_kegiatan: item.kode_kegiatan,
        kode_rekening: item.kode_rekening,
        id_barang: item.id_barang || 'MANUAL',
        uraian_barang: item.uraian_barang,
        satuan: item.satuan,
        harga_satuan: num(item.harga_satuan),
        bulan_hint: item.bulan_dianggarkan || '-',
        jumlah_asal: num(item.jumlah)
      };
      MONTH_KEYS.forEach((k, idx) => { copy[k] = vols[idx]; });
      return copy;
    });

    renderPushDraftModalBody();
    $('modalPushDraft')?.classList.remove('hidden');
  }

  function renderPushDraftModalBody() {
    const wrap = $('pushDraftItemsWrap');
    if (!wrap) return;

    wrap.innerHTML = state.pushDraftItems.map((item, idx) => {
      const cells = MONTH_KEYS.map((mk, mIdx) => `
        <div class="m-cell">
          <label>${MONTH_LABELS[mIdx]}</label>
          <input type="number" min="0" step="any" value="${num(item[mk])}" data-push-idx="${idx}" data-push-mk="${mk}" />
        </div>
      `).join('');

      const volSum = sumItemVol(item);
      return `
        <div class="checkout-card">
          <div class="checkout-card-head">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                <span class="badge badge-success">PRIORITAS PBD</span>
                <span class="badge badge-primary">${esc(item.kode_kegiatan)}</span>
                <span class="badge badge-neutral">${esc(item.kode_rekening)}</span>
              </div>
              <strong>${esc(item.uraian_barang)}</strong>
              <div class="muted">Rencana asal: ${item.jumlah_asal} ${esc(item.satuan)} &bull; Bulan: ${esc(item.bulan_hint)} &bull; Harga: ${fmtRp(item.harga_satuan)}</div>
            </div>
            <strong data-push-sub="${idx}" style="color:var(--primary)">${fmtRp(Math.round(volSum * item.harga_satuan))}</strong>
          </div>
          <div class="month-input-grid">${cells}</div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-push-mk]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.pushIdx);
        const mk = inp.dataset.pushMk;
        state.pushDraftItems[idx][mk] = num(inp.value);
        const item = state.pushDraftItems[idx];
        const el = document.querySelector(`[data-push-sub="${idx}"]`);
        if (el) el.textContent = fmtRp(Math.round(sumItemVol(item) * item.harga_satuan));
      });
    });
  }

  async function submitPushDraft() {
    const pengusul = ($('pushPengusulInput')?.value || '').trim() || 'Tim PBD Sekolah';
    for (let i = 0; i < state.pushDraftItems.length; i++) {
      if (sumItemVol(state.pushDraftItems[i]) <= 0) {
        ctx.toast(`Item "${state.pushDraftItems[i].uraian_barang}" harus memiliki volume minimal di 1 bulan.`, 'warning');
        return;
      }
    }

    const snapshot = [...state.pushDraftItems];
    try {
      const res = await ctx.apiCall('pushArkasToDraft', {
        nama_pengusul: pengusul,
        items: snapshot
      }, true, 'Mengirim item PBD ke Draft Kertas Kerja RKAS...');

      syncAutoPopulerLocal(snapshot);
      $('modalPushDraft')?.classList.add('hidden');
      ctx.toast(`Berhasil mengirim ke Draft RKAS (${res.created} baru, ${res.merged} auto-merge).`, 'success');
      await ctx.reloadSchoolData();
    } catch (err) {
      ctx.toast('Gagal mengirim ke Draft RKAS: ' + err.message, 'error');
    }
  }

  return {
    init,
    openCatalog,
    openPushDraftModal,
    invalidatePriorityCache,
    MONTH_KEYS,
    MONTH_LABELS
  };
})();
