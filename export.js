/**
 * ============================================================================
 * MODUL EKSPOR & IMPOR — PERENCANAAN BERBASIS DATA (PBD) v2.0
 * 1. Cetak PDF RKJP (A4 Landscape, fix page-break Halaman 1 + penandatangan dinamis)
 * 2. Ekspor Excel RKJP (.xlsx Siap Print)
 * 3. Cetak PDF Lembar Kerja ARKAS PBD (A4 Landscape Siap Print + Total Anggaran)
 * 4. Ekspor Excel Lembar Kerja ARKAS PBD (.xlsx Siap Print)
 * 5. Impor File Excel Unduhan Rapor Pendidikan (Multi-Sheet & Aman Database)
 * ============================================================================
 */
window.PBDExport = (() => {
  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanCell(val) {
    if (val === null || val === undefined) return '';
    return String(val).replace(/\r\n/g, '\n').trim();
  }

  function num(val) {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtRp(val) {
    const rounded = Math.round(num(val));
    const neg = rounded < 0 ? '-' : '';
    return neg + 'Rp ' + Math.abs(rounded).toLocaleString('id-ID');
  }

  function notify(msg, type = 'warning') {
    if (typeof window.PBDToast === 'function') {
      window.PBDToast(msg, type);
    }
  }

  function normHeader(val) {
    return cleanCell(val)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  /**
   * Menyusun daftar penandatangan fleksibel dari profil users_sekolah & opsi cetak.
   * Urutan formal kiri -> kanan: Pengawas, Komite, Bendahara, Kepala Sekolah.
   */
  function buildSignatorySlots(user, printOptions) {
    const u = user || {};
    const opt = printOptions || {};
    const s = opt.signers || {
      pengawas: true,
      komite: false,
      kepsek: true,
      bendahara: false
    };

    const slots = [];
    if (s.pengawas) {
      slots.push({
        key: 'pengawas',
        topLabel: 'Mengetahui,',
        role: 'Pengawas Sekolah',
        name: cleanCell(u.nama_pengawas),
        nip: cleanCell(u.nip_pengawas)
      });
    }
    if (s.komite) {
      slots.push({
        key: 'komite',
        topLabel: 'Mengetahui,',
        role: 'Ketua Komite Sekolah',
        name: cleanCell(u.nama_komite),
        nip: ''
      });
    }
    if (s.bendahara) {
      slots.push({
        key: 'bendahara',
        topLabel: '',
        role: 'Bendahara Sekolah',
        name: cleanCell(u.bendahara),
        nip: cleanCell(u.nip_bendahara)
      });
    }
    if (s.kepsek) {
      slots.push({
        key: 'kepsek',
        topLabel: 'Mengesahkan,',
        role: 'Kepala Sekolah',
        name: cleanCell(u.kepala_sekolah),
        nip: cleanCell(u.nip_kepala_sekolah)
      });
    }

    // Fallback aman bila semua tidak dicentang
    if (slots.length === 0) {
      slots.push({
        key: 'kepsek',
        topLabel: 'Mengesahkan,',
        role: 'Kepala Sekolah',
        name: cleanCell(u.kepala_sekolah),
        nip: cleanCell(u.nip_kepala_sekolah)
      });
    }

    // Format tempat & tanggal (tetap kosong jika tidak diisi)
    const tempat = cleanCell(opt.tempat);
    const tanggal = cleanCell(opt.tanggal);
    let dateLine = '';
    if (tempat && tanggal) dateLine = `${tempat}, ${tanggal}`;
    else if (tempat) dateLine = `${tempat}, ........................`;
    else if (tanggal) dateLine = tanggal;

    return { slots, dateLine };
  }

  function renderSignatureHtml(user, printOptions) {
    const { slots, dateLine } = buildSignatorySlots(user, printOptions);
    const colWidth = (100 / slots.length).toFixed(2);
    const lastIdx = slots.length - 1;

    const cellsHtml = slots.map((slot, idx) => {
      const showDate = idx === lastIdx && dateLine;
      const nameHtml = slot.name
        ? `<p class="sig-name">${escHtml(slot.name)}</p>`
        : `<p class="sig-name sig-blank">&nbsp;</p>`;
      const nipHtml = slot.nip
        ? `<p class="sig-nip">NIP. ${escHtml(slot.nip)}</p>`
        : `<p class="sig-nip">&nbsp;</p>`;

      return `
        <td style="width:${colWidth}%">
          <div class="sig-date">${showDate ? escHtml(dateLine) : '&nbsp;'}</div>
          <p class="sig-role">${slot.topLabel ? escHtml(slot.topLabel) : '&nbsp;'}</p>
          <p class="sig-role"><strong>${escHtml(slot.role)}</strong></p>
          <div class="sig-space"></div>
          ${nameHtml}
          ${nipHtml}
        </td>
      `;
    }).join('');

    return `
      <div class="signature-section">
        <table class="signature-grid">
          <tr>${cellsHtml}</tr>
        </table>
      </div>
    `;
  }

  function getCommonPrintCss() {
    return `
      @page {
        size: A4 landscape;
        margin: 10mm 12mm 12mm 12mm;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 0;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 9pt;
        line-height: 1.38;
        color: #111827;
        background: #ffffff;
      }
      .doc-wrapper { width: 100%; }
      .top-note {
        font-size: 8pt;
        color: #4b5563;
        margin-bottom: 3px;
      }
      .doc-header {
        text-align: center;
        border-bottom: 2px solid #111827;
        padding-bottom: 6px;
        margin-bottom: 8px;
      }
      .doc-header h1 {
        margin: 0;
        font-size: 12.5pt;
        font-weight: 700;
        letter-spacing: 0.3px;
        text-transform: uppercase;
      }
      .doc-header p {
        margin: 2px 0 0;
        font-size: 9.5pt;
        font-weight: 600;
      }
      .meta-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 8px;
        font-size: 9pt;
      }
      .meta-table td {
        padding: 2px 6px 2px 0;
        vertical-align: top;
      }
      .meta-label { width: 130px; font-weight: 700; }
      .meta-sep { width: 10px; text-align: center; }

      table.print-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        font-size: 8.5pt;
      }
      table.print-table thead {
        display: table-header-group;
      }
      table.print-table tfoot {
        display: table-footer-group;
      }
      table.print-table tr {
        page-break-inside: auto;
        break-inside: auto;
      }
      table.print-table th,
      table.print-table td {
        border: 1px solid #1f2937;
        padding: 5px 6px;
        vertical-align: top;
        word-wrap: break-word;
        overflow-wrap: break-word;
      }
      table.print-table thead th {
        background: #e5edf8;
        color: #0f172a;
        font-weight: 700;
        text-align: center;
        vertical-align: middle;
      }
      table.print-table thead th small {
        display: block;
        font-weight: 400;
        font-size: 7.4pt;
        color: #374151;
        margin-top: 2px;
      }
      .c-center { text-align: center; }
      .c-right { text-align: right; }
      .sub-muted { font-size: 7.6pt; color: #4b5563; display: block; margin-top: 2px; }
      .total-row td {
        background: #f1f5f9;
        font-weight: 700;
        font-size: 9pt;
      }
      .statement-box {
        margin-top: 10px;
        font-size: 8.5pt;
        text-align: justify;
        line-height: 1.42;
      }
      .signature-section {
        margin-top: 14px;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .signature-grid {
        width: 100%;
        border-collapse: collapse;
      }
      .signature-grid td {
        vertical-align: top;
        text-align: center;
        padding: 0 10px;
      }
      .sig-date { min-height: 15px; margin-bottom: 2px; font-size: 8.5pt; }
      .sig-role { margin: 0; font-size: 8.5pt; }
      .sig-space { height: 54px; }
      .sig-name {
        font-weight: 700;
        text-decoration: underline;
        margin: 0;
        min-height: 15px;
        font-size: 8.8pt;
      }
      .sig-name.sig-blank { text-decoration: none; }
      .sig-nip { margin: 2px 0 0; font-size: 8.2pt; min-height: 14px; }

      .no-print-bar {
        position: sticky;
        top: 0;
        z-index: 10;
        background: #1e293b;
        color: #fff;
        padding: 10px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
        font-size: 13px;
      }
      .no-print-bar button {
        background: #2563eb;
        color: #fff;
        border: none;
        padding: 7px 14px;
        border-radius: 6px;
        font-weight: 600;
        cursor: pointer;
      }
      @media print {
        .no-print-bar { display: none !important; }
      }
    `;
  }

  function openPrintWindow(htmlDoc) {
    const win = window.open('', '_blank', 'width=1160,height=780');
    if (!win) {
      notify('Popup diblokir browser. Izinkan popup untuk mencetak atau menyimpan PDF.', 'error');
      return;
    }
    win.document.open();
    win.document.write(htmlDoc);
    win.document.close();
  }

  function appendExcelSignatureBlock(aoa, totalCols, user, printOptions) {
    const { slots, dateLine } = buildSignatorySlots(user, printOptions);
    const makeEmptyRow = () => new Array(totalCols).fill('');

    // Tentukan indeks kolom rapi sesuai jumlah kolom tabel & jumlah penandatangan
    let colPositions = [];
    if (totalCols <= 6) {
      if (slots.length === 1) colPositions = [4];
      else if (slots.length === 2) colPositions = [1, 4];
      else if (slots.length === 3) colPositions = [1, 3, 5];
      else colPositions = [0, 2, 4, 5];
    } else {
      // Tabel 10 kolom (Lembar Kerja ARKAS PBD)
      if (slots.length === 1) colPositions = [7];
      else if (slots.length === 2) colPositions = [1, 7];
      else if (slots.length === 3) colPositions = [1, 4, 7];
      else colPositions = [1, 3, 6, 8];
    }

    const rowDate = makeEmptyRow();
    const rowTop = makeEmptyRow();
    const rowRole = makeEmptyRow();
    const rowName = makeEmptyRow();
    const rowNip = makeEmptyRow();

    slots.forEach((slot, idx) => {
      const c = colPositions[idx] !== undefined ? colPositions[idx] : (totalCols - 1);
      if (idx === slots.length - 1 && dateLine) rowDate[c] = dateLine;
      rowTop[c] = slot.topLabel || '';
      rowRole[c] = slot.role || '';
      rowName[c] = slot.name || '';
      rowNip[c] = slot.nip ? ('NIP. ' + slot.nip) : '';
    });

    aoa.push(makeEmptyRow());
    aoa.push(rowDate);
    aoa.push(rowTop);
    aoa.push(rowRole);
    aoa.push(makeEmptyRow());
    aoa.push(makeEmptyRow());
    aoa.push(makeEmptyRow());
    aoa.push(rowName);
    aoa.push(rowNip);
  }

  /**
   * ==========================================================================
   * 1. CETAK / SIMPAN PDF RKJP (A4 LANDSCAPE — FIX HALAMAN 1)
   * ==========================================================================
   */
  function printRkjpPdf(rkjpList, sekolah, user, printOptions) {
    if (!Array.isArray(rkjpList) || rkjpList.length === 0) {
      notify('Belum ada data Lembar Kerja RKJP untuk dicetak.', 'warning');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '-';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';

    const sorted = [...rkjpList].sort((a, b) => (num(a.no) || 999) - (num(b.no) || 999));
    const rowsHtml = sorted.map((r, idx) => `
      <tr>
        <td class="c-center">${escHtml(r.no || idx + 1)}</td>
        <td>${escHtml(r.identifikasi)}</td>
        <td>${escHtml(r.akar_masalah)}</td>
        <td>${escHtml(r.kegiatan_benahi)}</td>
        <td>${escHtml(r.penjelasan_implementasi_kegiatan).replace(/\n/g, '<br>')}</td>
        <td class="c-center"><strong>${escHtml(r.membutuhkan_biaya || 'Tidak')}</strong></td>
      </tr>
    `).join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>RKJP_${escHtml(npsn)}_${escHtml(tahun)}</title>
  <style>${getCommonPrintCss()}</style>
</head>
<body>
  <div class="no-print-bar">
    <span>Pratinjau Cetak PDF RKJP (A4 Landscape) &mdash; ${escHtml(namaSekolah)}</span>
    <button type="button" onclick="window.print()">Cetak / Simpan sebagai PDF</button>
  </div>
  <div class="doc-wrapper">
    <div class="top-note">Rencana Kerja Tahunan (RKT) &mdash; Perencanaan Berbasis Data (PBD)</div>
    <div class="doc-header">
      <h1>Lembar Rencana Kerja Jangka Pendek (RKJP)</h1>
      <p>Tahun Anggaran ${escHtml(tahun)}</p>
    </div>

    <table class="meta-table">
      <tr>
        <td class="meta-label">Nama Satuan</td>
        <td class="meta-sep">:</td>
        <td><strong>${escHtml(namaSekolah)}</strong></td>
        <td class="meta-label">Kecamatan</td>
        <td class="meta-sep">:</td>
        <td>${escHtml(kecamatan)}</td>
      </tr>
      <tr>
        <td class="meta-label">NPSN</td>
        <td class="meta-sep">:</td>
        <td>${escHtml(npsn)}</td>
        <td class="meta-label">Tahun Anggaran</td>
        <td class="meta-sep">:</td>
        <td>${escHtml(tahun)}</td>
      </tr>
    </table>

    <table class="print-table">
      <thead>
        <tr>
          <th style="width: 4.5%;">No</th>
          <th style="width: 17.5%;">Identifikasi<small>Indikator prioritas perbaikan layanan</small></th>
          <th style="width: 18%;">Akar Masalah<small>Akar masalah dari Rapor Pendidikan</small></th>
          <th style="width: 21%;">Kegiatan Benahi<small>Kegiatan untuk menyelesaikan akar masalah</small></th>
          <th style="width: 29%;">Penjelasan Implementasi Kegiatan<small>Rincian kegiatan spesifik di satuan pendidikan</small></th>
          <th style="width: 10%;">Membutuhkan Biaya?<small>(Ya / Tidak)</small></th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <p class="statement-box">
      Dokumen Rencana Kerja Jangka Pendek (RKJP) ini telah disusun berdasarkan tahapan Perencanaan Berbasis Data (PBD) dengan menggunakan data Rapor Pendidikan dan data dari sumber lain yang relevan. Proses penyusunan RKJP ini telah dilakukan secara kolaboratif bersama komite sekolah, warga sekolah, dan pihak lain yang relevan untuk memperbaiki kualitas layanan pendidikan.
    </p>

    ${renderSignatureHtml(user, printOptions)}
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 260);
    });
  </script>
</body>
</html>`;

    openPrintWindow(htmlDoc);
  }

  /**
   * ==========================================================================
   * 2. EKSPOR EXCEL RKJP (.xlsx SIAP PRINT)
   * ==========================================================================
   */
  function exportRkjpExcel(rkjpList, sekolah, user, printOptions) {
    if (typeof XLSX === 'undefined') {
      notify('Pustaka Excel (SheetJS) belum termuat. Periksa koneksi internet.', 'error');
      return;
    }
    if (!Array.isArray(rkjpList) || rkjpList.length === 0) {
      notify('Belum ada data Lembar Kerja RKJP untuk diekspor.', 'warning');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '-';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';

    const sorted = [...rkjpList].sort((a, b) => (num(a.no) || 999) - (num(b.no) || 999));
    const aoa = [
      ['LEMBAR RENCANA KERJA JANGKA PENDEK (RKJP)', '', '', '', '', ''],
      ['Rencana Kerja Tahunan (RKT) — Perencanaan Berbasis Data (PBD) Tahun Anggaran ' + tahun, '', '', '', '', ''],
      ['', '', '', '', '', ''],
      ['Nama Satuan', ': ' + namaSekolah, '', '', 'Kecamatan', ': ' + kecamatan],
      ['NPSN', ': ' + npsn, '', '', 'Tahun Anggaran', ': ' + tahun],
      ['', '', '', '', '', ''],
      [
        'No',
        'Identifikasi',
        'Akar Masalah',
        'Kegiatan Benahi',
        'Penjelasan Implementasi Kegiatan',
        'Apakah Kegiatan Membutuhkan Biaya?'
      ]
    ];

    sorted.forEach((r, idx) => {
      aoa.push([
        r.no || (idx + 1),
        cleanCell(r.identifikasi),
        cleanCell(r.akar_masalah),
        cleanCell(r.kegiatan_benahi),
        cleanCell(r.penjelasan_implementasi_kegiatan),
        cleanCell(r.membutuhkan_biaya || 'Tidak')
      ]);
    });

    const stmtRowIdx = aoa.length + 1;
    aoa.push(['', '', '', '', '', '']);
    aoa.push([
      'Dokumen Rencana Kerja Jangka Pendek (RKJP) ini telah disusun berdasarkan tahapan Perencanaan Berbasis Data (PBD) dengan menggunakan data Rapor Pendidikan dan data dari sumber lain yang relevan. Proses penyusunan RKJP ini telah dilakukan secara kolaboratif bersama komite sekolah, warga sekolah, dan pihak lain yang relevan untuk memperbaiki kualitas layanan pendidikan.',
      '', '', '', '', ''
    ]);

    appendExcelSignatureBlock(aoa, 6, user, printOptions);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 30 },
      { wch: 34 },
      { wch: 48 },
      { wch: 18 }
    ];
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
      { s: { r: 3, c: 1 }, e: { r: 3, c: 3 } },
      { s: { r: 4, c: 1 }, e: { r: 4, c: 3 } },
      { s: { r: stmtRowIdx, c: 0 }, e: { r: stmtRowIdx, c: 5 } }
    ];
    ws['!pageSetup'] = { paperSize: 9, orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lembar Kerja RKJP');

    const safeName = namaSekolah.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    XLSX.writeFile(wb, `RKJP_${npsn}_${safeName}_${tahun}.xlsx`);
    notify('File Excel RKJP berhasil diunduh.', 'success');
  }

  /**
   * Helper menyusun baris terurut untuk ekspor Lembar Kerja ARKAS PBD
   */
  function prepareArkasPbdRows(arkasList, rkjpList, kegMap, rekMap) {
    const rkjpOrder = {};
    (rkjpList || []).forEach((r, idx) => {
      rkjpOrder[cleanCell(r.id_rkjp)] = num(r.no) || (idx + 1);
    });

    const sorted = [...(arkasList || [])].sort((a, b) => {
      const oa = rkjpOrder[cleanCell(a.id_rkjp)] || 9999;
      const ob = rkjpOrder[cleanCell(b.id_rkjp)] || 9999;
      if (oa !== ob) return oa - ob;
      const c1 = cleanCell(a.kode_kegiatan).localeCompare(cleanCell(b.kode_kegiatan));
      if (c1 !== 0) return c1;
      const c2 = cleanCell(a.kode_rekening).localeCompare(cleanCell(b.kode_rekening));
      if (c2 !== 0) return c2;
      return cleanCell(a.uraian_barang).localeCompare(cleanCell(b.uraian_barang));
    });

    return sorted.map((r, idx) => {
      const keg = (kegMap && kegMap[r.kode_kegiatan]) || {};
      const rek = (rekMap && rekMap[r.kode_rekening]) || {};
      const jumlah = num(r.jumlah);
      const harga = num(r.harga_satuan);
      const total = num(r.total) || Math.round(jumlah * harga);
      return {
        no: idx + 1,
        kegiatan_benahi: cleanCell(r.kegiatan_benahi),
        penjelasan_implementasi: cleanCell(r.penjelasan_implementasi_kegiatan),
        kode_kegiatan: cleanCell(r.kode_kegiatan),
        nama_kegiatan: cleanCell(keg.uraian),
        kode_rekening: cleanCell(r.kode_rekening),
        nama_rekening: cleanCell(rek.rincian_objek),
        uraian_barang: cleanCell(r.uraian_barang),
        bulan_dianggarkan: cleanCell(r.bulan_dianggarkan),
        jumlah,
        satuan: cleanCell(r.satuan),
        harga_satuan: harga,
        total
      };
    });
  }

  /**
   * ==========================================================================
   * 3. CETAK / SIMPAN PDF LEMBAR KERJA ARKAS (BERBASIS PBD — A4 LANDSCAPE)
   * ==========================================================================
   */
  function printArkasPbdPdf(arkasList, rkjpList, kegMap, rekMap, sekolah, user, printOptions) {
    if (!Array.isArray(arkasList) || arkasList.length === 0) {
      notify('Belum ada rincian belanja pada Lembar Kerja ARKAS (Berbasis PBD) untuk dicetak.', 'warning');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '-';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';
    const pagu = num(sekolah && sekolah.pagu);

    const rows = prepareArkasPbdRows(arkasList, rkjpList, kegMap, rekMap);
    const grandTotal = rows.reduce((acc, r) => acc + r.total, 0);

    const rowsHtml = rows.map(r => `
      <tr>
        <td class="c-center">${r.no}</td>
        <td>${escHtml(r.kegiatan_benahi)}</td>
        <td>${escHtml(r.penjelasan_implementasi).replace(/\n/g, '<br>')}</td>
        <td>
          <strong>${escHtml(r.kode_kegiatan)}</strong>
          <span class="sub-muted">${escHtml(r.nama_kegiatan)}</span>
        </td>
        <td>
          <strong>${escHtml(r.uraian_barang)}</strong>
          <span class="sub-muted">${escHtml(r.kode_rekening)}${r.nama_rekening ? ' — ' + escHtml(r.nama_rekening) : ''}</span>
        </td>
        <td class="c-center">${escHtml(r.bulan_dianggarkan || '-')}</td>
        <td class="c-right">${r.jumlah}</td>
        <td class="c-center">${escHtml(r.satuan)}</td>
        <td class="c-right">${fmtRp(r.harga_satuan)}</td>
        <td class="c-right"><strong>${fmtRp(r.total)}</strong></td>
      </tr>
    `).join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Lembar_Kerja_ARKAS_PBD_${escHtml(npsn)}_${escHtml(tahun)}</title>
  <style>${getCommonPrintCss()}</style>
</head>
<body>
  <div class="no-print-bar">
    <span>Pratinjau Cetak PDF Lembar Kerja ARKAS PBD (A4 Landscape) &mdash; ${escHtml(namaSekolah)}</span>
    <button type="button" onclick="window.print()">Cetak / Simpan sebagai PDF</button>
  </div>
  <div class="doc-wrapper">
    <div class="top-note">Perencanaan Berbasis Data (PBD) &mdash; Rincian Anggaran Kegiatan Benahi</div>
    <div class="doc-header">
      <h1>Lembar Kerja ARKAS (Berbasis PBD)</h1>
      <p>Tahun Anggaran ${escHtml(tahun)}</p>
    </div>

    <table class="meta-table">
      <tr>
        <td class="meta-label">Nama Satuan</td>
        <td class="meta-sep">:</td>
        <td><strong>${escHtml(namaSekolah)}</strong></td>
        <td class="meta-label">Kecamatan</td>
        <td class="meta-sep">:</td>
        <td>${escHtml(kecamatan)}</td>
      </tr>
      <tr>
        <td class="meta-label">NPSN</td>
        <td class="meta-sep">:</td>
        <td>${escHtml(npsn)}</td>
        <td class="meta-label">Pagu BOSP Reguler</td>
        <td class="meta-sep">:</td>
        <td><strong>${fmtRp(pagu)}</strong></td>
      </tr>
    </table>

    <table class="print-table">
      <thead>
        <tr>
          <th style="width: 3.5%;">No</th>
          <th style="width: 13.5%;">Kegiatan Benahi</th>
          <th style="width: 17%;">Penjelasan Implementasi Kegiatan</th>
          <th style="width: 16%;">Kegiatan ARKAS<small>Kode &amp; Uraian Kegiatan</small></th>
          <th style="width: 17%;">Uraian Barang / Jasa<small>&amp; Rekening Belanja</small></th>
          <th style="width: 7.5%;">Bulan</th>
          <th style="width: 4.5%;">Vol</th>
          <th style="width: 5.5%;">Satuan</th>
          <th style="width: 7.5%;">Harga Satuan</th>
          <th style="width: 8%;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr class="total-row">
          <td colspan="9" class="c-right">JUMLAH TOTAL ANGGARAN BERBASIS PBD</td>
          <td class="c-right">${fmtRp(grandTotal)}</td>
        </tr>
      </tbody>
    </table>

    <p class="statement-box">
      Dokumen Lembar Kerja ARKAS ini disusun sebagai rincian pembiayaan kegiatan prioritas Perencanaan Berbasis Data (PBD) satuan pendidikan berdasarkan hasil analisis Rapor Pendidikan dan ketentuan Petunjuk Teknis Pengelolaan Dana BOSP (Permendikdasmen Nomor 8 Tahun 2026).
    </p>

    ${renderSignatureHtml(user, printOptions)}
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 260);
    });
  </script>
</body>
</html>`;

    openPrintWindow(htmlDoc);
  }

  /**
   * ==========================================================================
   * 4. EKSPOR EXCEL LEMBAR KERJA ARKAS PBD (.xlsx SIAP PRINT)
   * ==========================================================================
   */
  function exportArkasPbdExcel(arkasList, rkjpList, kegMap, rekMap, sekolah, user, printOptions) {
    if (typeof XLSX === 'undefined') {
      notify('Pustaka Excel (SheetJS) belum termuat. Periksa koneksi internet.', 'error');
      return;
    }
    if (!Array.isArray(arkasList) || arkasList.length === 0) {
      notify('Belum ada rincian belanja pada Lembar Kerja ARKAS (Berbasis PBD) untuk diekspor.', 'warning');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '-';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';
    const pagu = num(sekolah && sekolah.pagu);

    const rows = prepareArkasPbdRows(arkasList, rkjpList, kegMap, rekMap);
    const grandTotal = rows.reduce((acc, r) => acc + r.total, 0);

    const aoa = [
      ['LEMBAR KERJA ARKAS (BERBASIS PERENCANAAN BERBASIS DATA / PBD)', '', '', '', '', '', '', '', '', ''],
      ['Tahun Anggaran ' + tahun, '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', ''],
      ['Nama Satuan', ': ' + namaSekolah, '', '', '', '', 'Kecamatan', ': ' + kecamatan, '', ''],
      ['NPSN', ': ' + npsn, '', '', '', '', 'Pagu BOSP Reguler', ': ' + fmtRp(pagu), '', ''],
      ['', '', '', '', '', '', '', '', '', ''],
      [
        'No',
        'Kegiatan Benahi',
        'Penjelasan Implementasi Kegiatan',
        'Kegiatan ARKAS',
        'Uraian Barang / Jasa & Rekening',
        'Bulan Dianggarkan',
        'Jumlah',
        'Satuan',
        'Harga Satuan (Rp)',
        'Total (Rp)'
      ]
    ];

    rows.forEach(r => {
      const kegText = r.nama_kegiatan ? `${r.kode_kegiatan} ${r.nama_kegiatan}` : r.kode_kegiatan;
      const urText = r.kode_rekening
        ? `${r.uraian_barang}\n[${r.kode_rekening}${r.nama_rekening ? ' - ' + r.nama_rekening : ''}]`
        : r.uraian_barang;
      aoa.push([
        r.no,
        r.kegiatan_benahi,
        r.penjelasan_implementasi,
        kegText,
        urText,
        r.bulan_dianggarkan || '-',
        r.jumlah,
        r.satuan,
        r.harga_satuan,
        r.total
      ]);
    });

    const totalRowIdx = aoa.length;
    aoa.push([
      'JUMLAH TOTAL ANGGARAN BERBASIS PBD', '', '', '', '', '', '', '', '', grandTotal
    ]);

    const stmtRowIdx = aoa.length + 1;
    aoa.push(['', '', '', '', '', '', '', '', '', '']);
    aoa.push([
      'Dokumen Lembar Kerja ARKAS ini disusun sebagai rincian pembiayaan kegiatan prioritas Perencanaan Berbasis Data (PBD) satuan pendidikan berdasarkan hasil analisis Rapor Pendidikan dan ketentuan Petunjuk Teknis Pengelolaan Dana BOSP (Permendikdasmen Nomor 8 Tahun 2026).',
      '', '', '', '', '', '', '', '', ''
    ]);

    appendExcelSignatureBlock(aoa, 10, user, printOptions);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 28 },
      { wch: 34 },
      { wch: 30 },
      { wch: 32 },
      { wch: 16 },
      { wch: 9 },
      { wch: 11 },
      { wch: 16 },
      { wch: 18 }
    ];
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
      { s: { r: 3, c: 1 }, e: { r: 3, c: 5 } },
      { s: { r: 4, c: 1 }, e: { r: 4, c: 5 } },
      { s: { r: 3, c: 7 }, e: { r: 3, c: 9 } },
      { s: { r: 4, c: 7 }, e: { r: 4, c: 9 } },
      { s: { r: totalRowIdx, c: 0 }, e: { r: totalRowIdx, c: 8 } },
      { s: { r: stmtRowIdx, c: 0 }, e: { r: stmtRowIdx, c: 9 } }
    ];
    ws['!pageSetup'] = { paperSize: 9, orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lembar Kerja ARKAS PBD');

    const safeName = namaSekolah.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    XLSX.writeFile(wb, `Lembar_Kerja_ARKAS_PBD_${npsn}_${safeName}_${tahun}.xlsx`);
    notify('File Excel Lembar Kerja ARKAS PBD berhasil diunduh.', 'success');
  }

  /**
   * ==========================================================================
   * 5. IMPOR EXCEL RAPOR PENDIDIKAN (MULTI-SHEET ASLI & AMAN DATABASE)
   * ==========================================================================
   */
  async function parseRaporExcelFile(file) {
    if (typeof XLSX === 'undefined') {
      throw new Error('Pustaka pembaca Excel (SheetJS) belum termuat.');
    }
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const names = wb.SheetNames || [];

    const findSheet = (patterns) => {
      for (const re of patterns) {
        const hit = names.find(n => re.test(n.toLowerCase()));
        if (hit) return hit;
      }
      return null;
    };

    const raporSheetName = findSheet([
      /^laporan_rapor$/,
      /laporan.*rapor/,
      /^1\./,
      /rapor/
    ]);

    const rekomSheetName = findSheet([
      /^rekom_prioritas$/,
      /rekom.*prioritas/,
      /2\.2/,
      /prioritas/
    ]);

    const laporan_rapor = raporSheetName ? extractLaporanRapor(wb.Sheets[raporSheetName]) : [];
    const rekom_prioritas = rekomSheetName ? extractRekomPrioritas(wb.Sheets[rekomSheetName]) : [];

    if (laporan_rapor.length === 0 && rekom_prioritas.length === 0) {
      throw new Error(
        'Sheet Laporan Rapor atau Rekomendasi Prioritas tidak ditemukan di file Excel ini. ' +
        'Sheet terbaca: ' + names.join(', ')
      );
    }

    return {
      laporan_rapor,
      rekom_prioritas,
      meta: {
        fileName: file.name || 'rapor.xlsx',
        sheetNames: names,
        raporSheet: raporSheetName || '-',
        rekomSheet: rekomSheetName || '-',
        totalRapor: laporan_rapor.length,
        totalRekom: rekom_prioritas.length
      }
    };
  }

  function locateHeaderRow(matrix, requiredTokens) {
    const limit = Math.min(matrix.length, 30);
    for (let r = 0; r < limit; r++) {
      const rowNorm = (matrix[r] || []).map(normHeader);
      const matched = requiredTokens.every(tok =>
        rowNorm.some(h => h.indexOf(tok) !== -1)
      );
      if (matched) return { headerIndex: r, headers: rowNorm };
    }
    return null;
  }

  function findColIndex(headers, candidates) {
    for (const c of candidates) {
      const exact = headers.findIndex(h => h === c);
      if (exact !== -1) return exact;
    }
    for (const c of candidates) {
      const partial = headers.findIndex(h => h.indexOf(c) !== -1);
      if (partial !== -1) return partial;
    }
    return -1;
  }

  function extractLaporanRapor(sheet) {
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    const found = locateHeaderRow(matrix, ['indikator', 'capaian']);
    if (!found) return [];

    const h = found.headers;
    const idxNo = findColIndex(h, ['no', 'nomor']);
    const idxInd = findColIndex(h, ['indikator']);
    const idxCap = findColIndex(h, ['capaian']);
    const idxSkorCur = findColIndex(h, ['skor_rapor_2026', 'skor_rapor_2027', 'skor_rapor', 'skor_2026', 'nilai']);
    const idxDef = findColIndex(h, ['definisi_capaian', 'definisi']);
    const idxPerub = findColIndex(h, ['perubahan_skor_dari_tahun_2025', 'perubahan_skor', 'perubahan']);
    const idxSkorPrev = findColIndex(h, ['skor_rapor_2025', 'skor_rapor_tahun_lalu', 'skor_2025']);
    const idxKab = findColIndex(h, ['peringkat_di_kab_kota', 'peringkat_kab', 'kab_kota']);
    const idxNas = findColIndex(h, ['peringkat_secara_nasional', 'peringkat_nasional', 'nasional']);
    const idxSmb = findColIndex(h, ['sumber_data', 'sumber']);

    const out = [];
    for (let r = found.headerIndex + 1; r < matrix.length; r++) {
      const row = matrix[r] || [];
      const indikator = idxInd >= 0 ? cleanCell(row[idxInd]) : '';
      const capaian = idxCap >= 0 ? cleanCell(row[idxCap]) : '';
      if (!indikator && !capaian) continue;
      if (/^(catatan|keterangan|sumber\s*:|raporpendidikan|\[contoh\])/i.test(indikator)) continue;

      out.push({
        no: idxNo >= 0 ? cleanCell(row[idxNo]) : '',
        indikator,
        capaian,
        skor_rapor_2026: idxSkorCur >= 0 ? cleanCell(row[idxSkorCur]) : '',
        definisi_capaian: idxDef >= 0 ? cleanCell(row[idxDef]) : '',
        perubahan_skor_dari_tahun_2025: idxPerub >= 0 ? cleanCell(row[idxPerub]) : '',
        skor_rapor_2025: idxSkorPrev >= 0 ? cleanCell(row[idxSkorPrev]) : '',
        peringkat_di_kab_kota: idxKab >= 0 ? cleanCell(row[idxKab]) : '',
        peringkat_secara_nasional: idxNas >= 0 ? cleanCell(row[idxNas]) : '',
        sumber_data: idxSmb >= 0 ? cleanCell(row[idxSmb]) : ''
      });
    }
    return out;
  }

  function extractRekomPrioritas(sheet) {
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    const found = locateHeaderRow(matrix, ['identifikasi', 'benahi']);
    if (!found) return [];

    const h = found.headers;
    const idxNo = findColIndex(h, ['no', 'nomor']);
    const idxIden = findColIndex(h, ['identifikasi']);
    const idxCap = findColIndex(h, ['capaian']);
    const idxSkor = findColIndex(h, ['skor']);
    const idxAkar1 = findColIndex(h, ['akar_masalah_level_1', 'akar_masalah_1', 'akar_masalah']);
    const idxAkar2 = findColIndex(h, ['akar_masalah_level_2', 'akar_masalah_2', 'sub_indikator_akar']);
    const idxBenahi = findColIndex(h, ['kegiatan_benahi']);
    const idxInsp = findColIndex(h, ['inspirasi_kegiatan_benahi', 'inspirasi']);
    const idxTautan = findColIndex(h, ['tautan_referensi_benahi', 'tautan', 'referensi']);
    const idxArkas = findColIndex(h, ['kegiatan_arkas', 'arkas']);

    const out = [];
    for (let r = found.headerIndex + 1; r < matrix.length; r++) {
      const row = matrix[r] || [];
      const identifikasi = idxIden >= 0 ? cleanCell(row[idxIden]) : '';
      const benahi = idxBenahi >= 0 ? cleanCell(row[idxBenahi]) : '';
      if (!identifikasi && !benahi) continue;
      if (/^(catatan|keterangan|raporpendidikan|\[contoh\])/i.test(identifikasi)) continue;

      out.push({
        no: (idxNo >= 0 ? cleanCell(row[idxNo]) : '') || String(out.length + 1),
        identifikasi,
        capaian: idxCap >= 0 ? cleanCell(row[idxCap]) : '',
        skor: idxSkor >= 0 ? cleanCell(row[idxSkor]) : '',
        akar_masalah_level_1: idxAkar1 >= 0 ? cleanCell(row[idxAkar1]) : '',
        akar_masalah_level_2: idxAkar2 >= 0 ? cleanCell(row[idxAkar2]) : '',
        kegiatan_benahi: benahi,
        inspirasi_kegiatan_benahi: idxInsp >= 0 ? cleanCell(row[idxInsp]) : '',
        tautan_referensi_benahi: idxTautan >= 0 ? cleanCell(row[idxTautan]) : '',
        kegiatan_arkas: idxArkas >= 0 ? cleanCell(row[idxArkas]) : ''
      });
    }
    return out;
  }

  return {
    printRkjpPdf,
    exportRkjpExcel,
    printArkasPbdPdf,
    exportArkasPbdExcel,
    parseRaporExcelFile,
    buildSignatorySlots
  };
})();
