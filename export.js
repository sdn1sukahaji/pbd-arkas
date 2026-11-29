/**
 * ============================================================================
 * MODUL EKSPOR & IMPOR — PERENCANAAN BERBASIS DATA (PBD)
 * 1. Cetak / Ekspor PDF RKJP (A4 Landscape Siap Print)
 * 2. Ekspor Excel RKJP (.xlsx Siap Print)
 * 3. Impor File Excel Unduhan Rapor Pendidikan (Laporan Rapor & Rekom Prioritas)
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

  function normHeader(val) {
    return cleanCell(val)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  /**
   * ==========================================================================
   * 1. CETAK / EKSPOR PDF RKJP (A4 LANDSCAPE)
   *    - Blok Kiri  : Mengetahui, Pengawas Sekolah (nama dikosongkan)
   *    - Blok Kanan : Mengesahkan, Kepala Sekolah (dari users_sekolah),
   *                   tempat & tanggal dikosongkan
   * ==========================================================================
   */
  function printRkjpPdf(rkjpList, sekolah, user) {
    if (!Array.isArray(rkjpList) || rkjpList.length === 0) {
      if (window.PBDToast) window.PBDToast('Belum ada data Lembar Kerja RKJP untuk dicetak.', 'warning');
      else alert('Belum ada data Lembar Kerja RKJP untuk dicetak.');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';
    const kepsek = cleanCell(user && user.kepala_sekolah);
    const nipKepsek = cleanCell(user && user.nip_kepala_sekolah);

    const sorted = [...rkjpList].sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999));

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
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm 14mm 14mm 14mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.5pt;
      line-height: 1.4;
      color: #111827;
      background: #ffffff;
    }
    .doc-wrapper {
      width: 100%;
    }
    .top-note {
      font-size: 8.5pt;
      color: #4b5563;
      margin-bottom: 4px;
    }
    .doc-header {
      text-align: center;
      border-bottom: 2px solid #111827;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .doc-header h1 {
      margin: 0;
      font-size: 13pt;
      font-weight: 700;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }
    .doc-header p {
      margin: 3px 0 0;
      font-size: 10pt;
      font-weight: 600;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 9.5pt;
    }
    .meta-table td {
      padding: 2px 6px 2px 0;
      vertical-align: top;
    }
    .meta-label {
      width: 135px;
      font-weight: 700;
    }
    .meta-sep {
      width: 12px;
      text-align: center;
    }
    table.rkjp-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: 9pt;
    }
    table.rkjp-table th,
    table.rkjp-table td {
      border: 1px solid #1f2937;
      padding: 6px 7px;
      vertical-align: top;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    table.rkjp-table thead th {
      background: #e5edf8;
      color: #0f172a;
      font-weight: 700;
      text-align: center;
      vertical-align: middle;
    }
    table.rkjp-table thead th small {
      display: block;
      font-weight: 400;
      font-size: 7.8pt;
      color: #374151;
      margin-top: 2px;
    }
    table.rkjp-table tr {
      page-break-inside: avoid;
    }
    .c-center { text-align: center; }
    .statement-box {
      margin-top: 12px;
      font-size: 9pt;
      text-align: justify;
      line-height: 1.45;
    }
    .signature-grid {
      margin-top: 18px;
      width: 100%;
      border-collapse: collapse;
      page-break-inside: avoid;
    }
    .signature-grid td {
      width: 50%;
      vertical-align: top;
      text-align: center;
      padding: 0 24px;
    }
    .sig-date {
      min-height: 16px;
      margin-bottom: 2px;
    }
    .sig-role {
      font-weight: 400;
      margin: 0;
    }
    .sig-space {
      height: 62px;
    }
    .sig-name {
      font-weight: 700;
      text-decoration: underline;
      margin: 0;
      min-height: 16px;
    }
    .sig-nip {
      margin: 2px 0 0;
      font-size: 9pt;
      min-height: 15px;
    }
    .no-print-bar {
      position: sticky;
      top: 0;
      background: #1e293b;
      color: #fff;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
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
  </style>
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
        <td>${escHtml(kecamatan || '-')}</td>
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

    <table class="rkjp-table">
      <thead>
        <tr>
          <th style="width: 4.5%;">No</th>
          <th style="width: 17.5%;">Identifikasi<small>Indikator prioritas perbaikan layanan</small></th>
          <th style="width: 18%;">Akar Masalah<small>Akar masalah dari Rapor Pendidikan</small></th>
          <th style="width: 22%;">Kegiatan Benahi<small>Kegiatan untuk menyelesaikan akar masalah</small></th>
          <th style="width: 28%;">Penjelasan Implementasi Kegiatan<small>Rincian kegiatan spesifik di satuan pendidikan</small></th>
          <th style="width: 10%;">Apakah Kegiatan Membutuhkan Biaya?<small>(Ya / Tidak)</small></th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <p class="statement-box">
      Dokumen Rencana Kerja Jangka Pendek (RKJP) ini telah disusun berdasarkan tahapan Perencanaan Berbasis Data (PBD) dengan menggunakan data Rapor Pendidikan dan data dari sumber lain yang relevan. Proses penyusunan RKJP ini telah dilakukan secara kolaboratif bersama komite sekolah, warga sekolah, dan pihak lain yang relevan untuk memperbaiki kualitas layanan pendidikan.
    </p>

    <table class="signature-grid">
      <tr>
        <td>
          <div class="sig-date">&nbsp;</div>
          <p class="sig-role">Mengetahui,</p>
          <p class="sig-role">Pengawas Sekolah</p>
          <div class="sig-space"></div>
          <p class="sig-name" style="text-decoration:none;">&nbsp;</p>
          <p class="sig-nip">&nbsp;</p>
        </td>
        <td>
          <div class="sig-date">&nbsp;</div>
          <p class="sig-role">Mengesahkan,</p>
          <p class="sig-role">Kepala Sekolah</p>
          <div class="sig-space"></div>
          <p class="sig-name">${escHtml(kepsek)}</p>
          <p class="sig-nip">${nipKepsek ? 'NIP. ' + escHtml(nipKepsek) : '&nbsp;'}</p>
        </td>
      </tr>
    </table>
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1120,height=780');
    if (!win) {
      if (window.PBDToast) window.PBDToast('Popup diblokir browser. Izinkan popup untuk mencetak PDF RKJP.', 'error');
      else alert('Popup diblokir browser. Izinkan popup untuk mencetak PDF RKJP.');
      return;
    }
    win.document.open();
    win.document.write(htmlDoc);
    win.document.close();
  }

  /**
   * ==========================================================================
   * 2. EKSPOR EXCEL RKJP (.xlsx SIAP PRINT)
   *    Struktur selaras dengan format resmi RKJP & pengaturan tanda tangan
   * ==========================================================================
   */
  function exportRkjpExcel(rkjpList, sekolah, user) {
    if (typeof XLSX === 'undefined') {
      if (window.PBDToast) window.PBDToast('Pustaka Excel (SheetJS) belum termuat. Periksa koneksi internet.', 'error');
      return;
    }
    if (!Array.isArray(rkjpList) || rkjpList.length === 0) {
      if (window.PBDToast) window.PBDToast('Belum ada data Lembar Kerja RKJP untuk diekspor.', 'warning');
      return;
    }

    const namaSekolah = cleanCell(sekolah && sekolah.nama_sekolah) || '-';
    const npsn = cleanCell(sekolah && sekolah.npsn) || '-';
    const kecamatan = cleanCell(sekolah && sekolah.kecamatan) || '-';
    const tahun = cleanCell(sekolah && sekolah.tahun_anggaran) || '2027';
    const kepsek = cleanCell(user && user.kepala_sekolah);
    const nipKepsek = cleanCell(user && user.nip_kepala_sekolah);

    const sorted = [...rkjpList].sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999));

    const aoa = [
      ['LEMBAR RENCANA KERJA JANGKA PENDEK (RKJP)', '', '', '', '', ''],
      ['Rencana Kerja Tahunan (RKT) — Perencanaan Berbasis Data (PBD) Tahun Anggaran ' + tahun, '', '', '', '', ''],
      [''],
      ['Nama Satuan', ': ' + namaSekolah, '', '', 'Kecamatan', ': ' + kecamatan],
      ['NPSN', ': ' + npsn, '', '', 'Tahun Anggaran', ': ' + tahun],
      [''],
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
    aoa.push(['']);
    aoa.push([
      'Dokumen Rencana Kerja Jangka Pendek (RKJP) ini telah disusun berdasarkan tahapan Perencanaan Berbasis Data (PBD) dengan menggunakan data Rapor Pendidikan dan data dari sumber lain yang relevan. Proses penyusunan RKJP ini telah dilakukan secara kolaboratif bersama komite sekolah, warga sekolah, dan pihak lain yang relevan untuk memperbaiki kualitas layanan pendidikan.',
      '', '', '', '', ''
    ]);
    aoa.push(['']);
    // Baris tempat & tanggal sengaja dikosongkan
    aoa.push(['', '', '', '', '', '']);
    aoa.push(['', 'Mengetahui,', '', '', 'Mengesahkan,', '']);
    aoa.push(['', 'Pengawas Sekolah', '', '', 'Kepala Sekolah', '']);
    aoa.push(['']);
    aoa.push(['']);
    aoa.push(['']);
    // Blok kiri nama pengawas kosong; blok kanan nama & NIP kepala sekolah
    aoa.push(['', '', '', '', kepsek, '']);
    aoa.push(['', '', '', '', nipKepsek ? 'NIP. ' + nipKepsek : '', '']);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 30 },
      { wch: 34 },
      { wch: 46 },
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
  }

  /**
   * ==========================================================================
   * 3. IMPOR EXCEL RAPOR PENDIDIKAN (MULTI-SEKOLAH)
   *    Mendukung format unduhan resmi Kemendikdasmen maupun format snake_case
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
      throw new Error('Sheet Laporan Rapor atau Rekomendasi Prioritas tidak ditemukan di file Excel ini.');
    }

    return {
      laporan_rapor,
      rekom_prioritas,
      meta: {
        raporSheet: raporSheetName || '-',
        rekomSheet: rekomSheetName || '-'
      }
    };
  }

  function locateHeaderRow(matrix, requiredTokens) {
    const limit = Math.min(matrix.length, 25);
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
      // Lewati baris catatan kaki / footer unduhan resmi
      if (/^(catatan|keterangan|sumber\s*:|raporpendidikan)/i.test(indikator)) continue;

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
      if (/^(catatan|keterangan|raporpendidikan)/i.test(identifikasi)) continue;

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
    parseRaporExcelFile
  };
})();
