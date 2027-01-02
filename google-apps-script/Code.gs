/**
 * Google Apps Script — Pengarsipan 2 Mode Per Siswa TIM-PTN 2027
 * SMA Muhammadiyah 18 Jakarta (School of Champion)
 *
 * Mode:
 * - 'SHEET' : hanya menyimpan riwayat konsultasi ke Google Sheet (TANPA menyentuh DriveApp),
 *             otomatis menyisipkan baris tepat di bawah baris terakhir siswa yang sama (insertRowAfter).
 * - 'DRIVE' : menyimpan PDF ringkasan formal & backup .json ke Google Drive (menimpa file lama
 *             siswa yang sama), lalu memperbarui baris terakhir menjadi 'Final' + tautan Drive
 *             (atau menyisipkan baris 'Final' baru tepat di bawahnya jika target/skor berubah
 *             atau siswa belum pernah tersimpan di Sheet).
 *
 * Khusus 1 siswa yang sedang dibuka (TANPA pengolahan lintas siswa / tabrakan).
 */

const CONFIG = {
  FOLDER_ID: 'GANTI_DENGAN_ID_FOLDER_DRIVE',
  SHEET_ID: 'GANTI_DENGAN_ID_GOOGLE_SHEET',
  SECRET_TOKEN: 'GANTI_DENGAN_TOKEN_RAHASIA_PANJANG',
  TIMEZONE: 'Asia/Jakarta',
};

const HEADERS = {
  SNBP: [
    'Waktu Simpan',
    'Kunci Unik',
    'Sesi Ke-',
    'Status Konsul',
    'Nama Siswa',
    'Kelas',
    'Rumpun',
    'Status Eligible',
    'Peringkat Kuota',
    'Rerata Semua Mapel',
    'Modal Rapor 50/50',
    'Rerata TKA Biasa',
    'Detail 5 Nilai TKA (200-800)',
    'PTN Pil. 1',
    'Prodi Pil. 1',
    'TKA Terbobot P1',
    'ITK P1 (%)',
    'Beta TKA P1',
    'Peluang P1 (%)',
    'Status P1',
    'PTN Pil. 2',
    'Prodi Pil. 2',
    'TKA Terbobot P2',
    'ITK P2 (%)',
    'Beta TKA P2',
    'Peluang P2 (%)',
    'Status P2',
    'Catatan BK',
    'Link PDF Ringkas',
    'Link Backup JSON',
    'Hasil Resmi SNBP',
    'Prodi Diterima',
  ],
  SNBT: [
    'Waktu Simpan',
    'Kunci Unik',
    'Sesi Ke-',
    'Status Konsul',
    'Nama Siswa',
    'Kelas',
    'Rerata TO 1',
    'Rerata TO 2',
    'Rerata TO 3',
    'Proyeksi 50:30:20',
    'Subtes Tertinggi',
    'Subtes Bottleneck',
    'PTN Pil. 1',
    'Prodi Pil. 1',
    'Peluang P1 (%)',
    'Status P1',
    'PTN Pil. 2',
    'Prodi Pil. 2',
    'Peluang P2 (%)',
    'Status P2',
    'Catatan BK',
    'Link PDF Ringkas',
    'Link Backup JSON',
    'Hasil Resmi SNBT',
    'Prodi Diterima',
  ],
  Mandiri: [
    'Waktu Simpan',
    'Kunci Unik',
    'Sesi Ke-',
    'Status Konsul',
    'Nama Siswa',
    'Kelas',
    'Mode',
    'Skor Akademik',
    'Bonus Prestasi/Tahfidz/Portofolio',
    'Target Pil. 1',
    'Peluang P1 (%)',
    'Status P1',
    'Target Pil. 2',
    'Peluang P2 (%)',
    'Status P2',
    'Catatan BK',
    'Link PDF Ringkas',
    'Link Backup JSON',
    'Hasil Resmi Mandiri',
    'Instansi/Prodi Diterima',
  ],
};

const COMPARE_COLUMNS = {
  SNBP: [
    'PTN Pil. 1',
    'Prodi Pil. 1',
    'PTN Pil. 2',
    'Prodi Pil. 2',
    'Modal Rapor 50/50',
    'Rerata TKA Biasa',
    'Detail 5 Nilai TKA (200-800)',
  ],
  SNBT: [
    'PTN Pil. 1',
    'Prodi Pil. 1',
    'PTN Pil. 2',
    'Prodi Pil. 2',
    'Proyeksi 50:30:20',
  ],
  Mandiri: [
    'Mode',
    'Target Pil. 1',
    'Target Pil. 2',
    'Skor Akademik',
    'Bonus Prestasi/Tahfidz/Portofolio',
  ],
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: 'Payload kosong.' });
    }

    const body = JSON.parse(e.postData.contents);
    if (!body || body.token !== CONFIG.SECRET_TOKEN) {
      return jsonOut_({ ok: false, error: 'Token arsip tidak valid.' });
    }

    const mode = String(body.mode || 'SHEET').trim().toUpperCase();
    if (mode !== 'SHEET' && mode !== 'DRIVE') {
      return jsonOut_({ ok: false, error: 'Mode arsip harus SHEET atau DRIVE.' });
    }

    const jalurRaw = cleanText_(body.jalur);
    const jalur =
      jalurRaw === 'SNBP' || jalurRaw === 'SNBT' || jalurRaw === 'Mandiri'
        ? jalurRaw
        : '';
    if (!jalur) {
      return jsonOut_({ ok: false, error: 'Jalur harus SNBP, SNBT, atau Mandiri.' });
    }

    const r = body.ringkasan || {};
    const nama = cleanText_(r.nama).toUpperCase();
    const kelas = cleanText_(r.kelas || '-').toUpperCase();
    if (!nama) {
      return jsonOut_({ ok: false, error: 'Nama siswa wajib diisi sebelum mengarsipkan.' });
    }

    const now = new Date();
    const timestamp = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    const kunciUnik = sanitizeFile_(kelas) + '_' + sanitizeFile_(nama);

    const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
    const sheetName = 'Rekap_' + jalur;
    const headers = HEADERS[jalur];
    const sheet = getOrCreateSheet_(ss, sheetName, headers);
    const existing = findStudentRows_(sheet, kunciUnik);

    // =========================================================================
    // MODE 1: SHEET (Riwayat konsultasi saja — TANPA menyentuh DriveApp)
    // =========================================================================
    if (mode === 'SHEET') {
      let sesiKe = 1;
      let action = 'inserted_session';

      if (existing.lastRow === 0) {
        sesiKe = 1;
        const newRow = buildRow_(
          jalur,
          r,
          nama,
          kelas,
          kunciUnik,
          sesiKe,
          'Konsultasi',
          timestamp,
          '-',
          '-'
        );
        sheet.appendRow(newRow);
        action = 'inserted_session';
      } else {
        sesiKe = existing.count + 1;
        const newRow = buildRow_(
          jalur,
          r,
          nama,
          kelas,
          kunciUnik,
          sesiKe,
          'Konsultasi',
          timestamp,
          '-',
          '-'
        );
        sheet.insertRowAfter(existing.lastRow);
        sheet.getRange(existing.lastRow + 1, 1, 1, headers.length).setValues([newRow]);
        action = 'grouped_session';
      }

      return jsonOut_({
        ok: true,
        mode: 'SHEET',
        action: action,
        kunciUnik: kunciUnik,
        sesiKe: sesiKe,
        statusKonsul: 'Konsultasi',
        sheetName: sheetName,
        timestamp: timestamp,
      });
    }

    // =========================================================================
    // MODE 2: DRIVE (Simpan Final PDF + JSON ke Drive & sinkronisasi ke Sheet)
    // =========================================================================
    const baseName = jalur + '_' + kunciUnik;
    const pdfName = baseName + '.pdf';
    const jsonName = baseName + '.json';

    const rootFolder = DriveApp.getFolderById(CONFIG.FOLDER_ID);
    const jalurFolder = getOrCreateFolder_(rootFolder, jalur + '_2027');
    const jsonFolder = getOrCreateFolder_(jalurFolder, 'JSON_Backup');

    // Ganti file lama milik siswa yang sama agar memori Drive tetap hemat
    trashByName_(jalurFolder, pdfName);
    trashByName_(jsonFolder, jsonName);

    const jsonBlob = Utilities.newBlob(
      JSON.stringify(body.rawData || {}, null, 2),
      'application/json',
      jsonName
    );
    const jsonFile = jsonFolder.createFile(jsonBlob);
    const jsonUrl = jsonFile.getUrl();

    const htmlContent = buildSummaryHtml_(jalur, r, nama, kelas, timestamp);
    const htmlBlob = Utilities.newBlob(htmlContent, MimeType.HTML, baseName + '.html');
    const pdfBlob = htmlBlob.getAs(MimeType.PDF).setName(pdfName);
    const pdfFile = jalurFolder.createFile(pdfBlob);
    const pdfUrl = pdfFile.getUrl();

    let sesiKe = 1;
    let action = 'final_inserted';

    if (existing.lastRow === 0) {
      sesiKe = 1;
      const newRow = buildRow_(
        jalur,
        r,
        nama,
        kelas,
        kunciUnik,
        sesiKe,
        'Final',
        timestamp,
        pdfUrl,
        jsonUrl
      );
      sheet.appendRow(newRow);
      action = 'final_inserted';
    } else {
      const lastRowValues = sheet
        .getRange(existing.lastRow, 1, 1, headers.length)
        .getValues()[0];
      const candidateRow = buildRow_(
        jalur,
        r,
        nama,
        kelas,
        kunciUnik,
        existing.count + 1,
        'Final',
        timestamp,
        pdfUrl,
        jsonUrl
      );

      if (isSameSubmission_(jalur, headers, lastRowValues, candidateRow)) {
        const sesiColIdx = headers.indexOf('Sesi Ke-');
        const existingSesi =
          sesiColIdx >= 0 ? Number(lastRowValues[sesiColIdx]) : NaN;
        sesiKe =
          Number.isFinite(existingSesi) && existingSesi > 0
            ? existingSesi
            : existing.count;

        // Perbarui kolom yang relevan saja menggunakan headers.indexOf agar aman
        // dari pergeseran kolom dan mempertahankan kolom manual Hasil Resmi.
        setCellByHeader_(sheet, headers, existing.lastRow, 'Waktu Simpan', timestamp);
        setCellByHeader_(sheet, headers, existing.lastRow, 'Status Konsul', 'Final');
        setCellByHeader_(sheet, headers, existing.lastRow, 'Link PDF Ringkas', pdfUrl);
        setCellByHeader_(sheet, headers, existing.lastRow, 'Link Backup JSON', jsonUrl);
        setCellByHeader_(
          sheet,
          headers,
          existing.lastRow,
          'Catatan BK',
          cleanText_(r.catatanBK || '-')
        );
        action = 'final_updated';
      } else {
        sesiKe = existing.count + 1;
        sheet.insertRowAfter(existing.lastRow);
        sheet
          .getRange(existing.lastRow + 1, 1, 1, headers.length)
          .setValues([candidateRow]);
        action = 'final_grouped';
      }
    }

    return jsonOut_({
      ok: true,
      mode: 'DRIVE',
      action: action,
      kunciUnik: kunciUnik,
      sesiKe: sesiKe,
      statusKonsul: 'Final',
      sheetName: sheetName,
      pdfName: pdfName,
      pdfUrl: pdfUrl,
      jsonUrl: jsonUrl,
      timestamp: timestamp,
    });
  } catch (err) {
    return jsonOut_({
      ok: false,
      error:
        err && err.message
          ? String(err.message)
          : 'Terjadi kesalahan saat menyimpan arsip.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // Abaikan bila lock sudah dilepas
    }
  }
}

function findStudentRows_(sheet, kunciUnik) {
  const sheetLastRow = sheet.getLastRow();
  if (sheetLastRow < 2) {
    return { lastRow: 0, count: 0 };
  }
  const keyValues = sheet.getRange(2, 2, sheetLastRow - 1, 1).getValues();
  let lastRow = 0;
  let count = 0;
  for (let i = 0; i < keyValues.length; i++) {
    if (String(keyValues[i][0] || '').trim() === kunciUnik) {
      lastRow = i + 2;
      count++;
    }
  }
  return { lastRow: lastRow, count: count };
}

function isSameSubmission_(jalur, headers, existingRowValues, candidateRowValues) {
  const cols = COMPARE_COLUMNS[jalur] || [];
  for (let i = 0; i < cols.length; i++) {
    const idx = headers.indexOf(cols[i]);
    if (idx < 0) continue;
    if (
      normalizeCompareValue_(existingRowValues[idx]) !==
      normalizeCompareValue_(candidateRowValues[idx])
    ) {
      return false;
    }
  }
  return true;
}

function normalizeCompareValue_(val) {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '-';
  }
  const s = cleanText_(val);
  if (s === '') return '-';
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (Number.isFinite(num)) return String(num);
  }
  return s;
}

function setCellByHeader_(sheet, headers, rowNumber, headerName, value) {
  const idx = headers.indexOf(headerName);
  if (idx >= 0) {
    sheet.getRange(rowNumber, idx + 1).setValue(value);
  }
}

function buildRow_(
  jalur,
  r,
  nama,
  kelas,
  kunciUnik,
  sesiKe,
  statusKonsul,
  timestamp,
  pdfUrl,
  jsonUrl
) {
  if (jalur === 'SNBP') {
    return [
      timestamp,
      kunciUnik,
      sesiKe,
      statusKonsul,
      nama,
      kelas,
      cleanText_(r.rumpun || '-'),
      cleanText_(r.statusEligible || 'Eligible'),
      cleanText_(r.peringkatKuota || '-'),
      numOrDash_(r.rerataSemuaMapel),
      numOrDash_(r.modalRapor5050),
      numOrDash_(r.rerataTKABiasa),
      cleanText_(r.detail5TKA || '-'),
      cleanText_(r.ptn1 || '-'),
      cleanText_(r.prodi1 || '-'),
      numOrDash_(r.tkaTerbobot1),
      numOrDash_(r.itk1),
      signedOrDash_(r.betaTKA1),
      numOrDash_(r.peluang1),
      cleanText_(r.status1 || '-'),
      cleanText_(r.ptn2 || '-'),
      cleanText_(r.prodi2 || '-'),
      numOrDash_(r.tkaTerbobot2),
      numOrDash_(r.itk2),
      signedOrDash_(r.betaTKA2),
      numOrDash_(r.peluang2),
      cleanText_(r.status2 || '-'),
      cleanText_(r.catatanBK || '-'),
      pdfUrl,
      jsonUrl,
      '', // Hasil Resmi SNBP (manual)
      '', // Prodi Diterima (manual)
    ];
  }

  if (jalur === 'SNBT') {
    return [
      timestamp,
      kunciUnik,
      sesiKe,
      statusKonsul,
      nama,
      kelas,
      numOrDash_(r.avgTO1),
      numOrDash_(r.avgTO2),
      numOrDash_(r.avgTO3),
      numOrDash_(r.proyeksi),
      cleanText_(r.subtesTertinggi || '-'),
      cleanText_(r.subtesBottleneck || '-'),
      cleanText_(r.ptn1 || '-'),
      cleanText_(r.prodi1 || '-'),
      numOrDash_(r.peluang1),
      cleanText_(r.status1 || '-'),
      cleanText_(r.ptn2 || '-'),
      cleanText_(r.prodi2 || '-'),
      numOrDash_(r.peluang2),
      cleanText_(r.status2 || '-'),
      cleanText_(r.catatanBK || '-'),
      pdfUrl,
      jsonUrl,
      '', // Hasil Resmi SNBT (manual)
      '', // Prodi Diterima (manual)
    ];
  }

  return [
    timestamp,
    kunciUnik,
    sesiKe,
    statusKonsul,
    nama,
    kelas,
    cleanText_(r.mode || 'PTN'),
    numOrDash_(r.skorAkademik),
    cleanText_(r.bonus || '-'),
    cleanText_(r.target1 || '-'),
    numOrDash_(r.peluang1),
    cleanText_(r.status1 || '-'),
    cleanText_(r.target2 || '-'),
    numOrDash_(r.peluang2),
    cleanText_(r.status2 || '-'),
    cleanText_(r.catatanBK || '-'),
    pdfUrl,
    jsonUrl,
    '', // Hasil Resmi Mandiri (manual)
    '', // Instansi/Prodi Diterima (manual)
  ];
}

function buildSummaryHtml_(jalur, r, nama, kelas, timestamp) {
  let rowsHtml = '';
  if (jalur === 'SNBP') {
    rowsHtml =
      kvRow_(
        'Rumpun / Status Eligible',
        cleanText_(r.rumpun || '-') +
          ' — ' +
          cleanText_(r.statusEligible || 'Eligible') +
          ' (Kurikulum)'
      ) +
      kvRow_('Peringkat Kuota (Arsip)', cleanText_(r.peringkatKuota || '-')) +
      kvRow_(
        'Rerata Semua Mapel / Modal 50/50',
        numOrDash_(r.rerataSemuaMapel) + ' / ' + numOrDash_(r.modalRapor5050)
      ) +
      kvRow_('Rerata TKA Biasa (200-800)', numOrDash_(r.rerataTKABiasa)) +
      kvRow_('Detail 5 Nilai TKA', cleanText_(r.detail5TKA || '-')) +
      kvRow_(
        'Pilihan 1',
        cleanText_(r.prodi1 || '-') +
          ' (' +
          cleanText_(r.ptn1 || '-') +
          ') | Peluang: ' +
          numOrDash_(r.peluang1) +
          '% (' +
          cleanText_(r.status1 || '-') +
          ') | TKA Terbobot: ' +
          numOrDash_(r.tkaTerbobot1) +
          ' | ITK: ' +
          numOrDash_(r.itk1) +
          '% | Beta TKA: ' +
          signedOrDash_(r.betaTKA1)
      ) +
      kvRow_(
        'Pilihan 2',
        cleanText_(r.prodi2 || '-') +
          ' (' +
          cleanText_(r.ptn2 || '-') +
          ') | Peluang: ' +
          numOrDash_(r.peluang2) +
          '% (' +
          cleanText_(r.status2 || '-') +
          ') | TKA Terbobot: ' +
          numOrDash_(r.tkaTerbobot2) +
          ' | ITK: ' +
          numOrDash_(r.itk2) +
          '% | Beta TKA: ' +
          signedOrDash_(r.betaTKA2)
      );
  } else if (jalur === 'SNBT') {
    rowsHtml =
      kvRow_(
        'Rerata TO 1 / TO 2 / TO 3',
        numOrDash_(r.avgTO1) +
          ' / ' +
          numOrDash_(r.avgTO2) +
          ' / ' +
          numOrDash_(r.avgTO3)
      ) +
      kvRow_('Proyeksi 50:30:20', numOrDash_(r.proyeksi)) +
      kvRow_('Subtes Tertinggi', cleanText_(r.subtesTertinggi || '-')) +
      kvRow_('Subtes Bottleneck', cleanText_(r.subtesBottleneck || '-')) +
      kvRow_(
        'Pilihan 1',
        cleanText_(r.prodi1 || '-') +
          ' (' +
          cleanText_(r.ptn1 || '-') +
          ') | Peluang: ' +
          numOrDash_(r.peluang1) +
          '% (' +
          cleanText_(r.status1 || '-') +
          ')'
      ) +
      kvRow_(
        'Pilihan 2',
        cleanText_(r.prodi2 || '-') +
          ' (' +
          cleanText_(r.ptn2 || '-') +
          ') | Peluang: ' +
          numOrDash_(r.peluang2) +
          '% (' +
          cleanText_(r.status2 || '-') +
          ')'
      );
  } else {
    rowsHtml =
      kvRow_('Mode Seleksi', cleanText_(r.mode || 'PTN')) +
      kvRow_('Skor Akademik / SKD', numOrDash_(r.skorAkademik)) +
      kvRow_('Bonus Prestasi/Tahfidz/Portofolio', cleanText_(r.bonus || '-')) +
      kvRow_(
        'Target Pilihan 1',
        cleanText_(r.target1 || '-') +
          ' | Peluang: ' +
          numOrDash_(r.peluang1) +
          '% (' +
          cleanText_(r.status1 || '-') +
          ')'
      ) +
      kvRow_(
        'Target Pilihan 2',
        cleanText_(r.target2 || '-') +
          ' | Peluang: ' +
          numOrDash_(r.peluang2) +
          '% (' +
          cleanText_(r.status2 || '-') +
          ')'
      );
  }

  return (
    '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' +
    'body{font-family:Arial,Helvetica,sans-serif;color:#000000;font-size:11px;margin:24px;}' +
    '.kop{text-align:center;border-bottom:2px solid #0F294A;padding-bottom:10px;margin-bottom:16px;}' +
    '.kop h1{margin:0;font-size:16px;color:#0F294A;letter-spacing:0.3px;}' +
    '.kop p{margin:3px 0 0;font-size:10px;color:#222222;}' +
    '.title{text-align:center;font-size:13px;font-weight:bold;color:#0F294A;margin-bottom:12px;}' +
    'table{width:100%;border-collapse:collapse;margin-bottom:14px;}' +
    'th,td{border:1px solid #475569;padding:6px 8px;text-align:left;vertical-align:top;}' +
    'th{background:#EEF2F6;color:#0F294A;width:30%;font-weight:bold;}' +
    '.note{background:#F6F7F9;border:1px solid #475569;border-left:4px solid #0F294A;padding:8px 10px;font-size:9.5px;line-height:1.45;margin-top:14px;}' +
    '.footer{border-top:1px solid #333333;margin-top:20px;padding-top:6px;font-size:9px;display:flex;justify-content:space-between;color:#111111;}' +
    '</style></head><body>' +
    '<div class="kop">' +
    '<h1>SMA MUHAMMADIYAH 18 JAKARTA</h1>' +
    '<p><strong>TIM-PTN</strong> &bull; School of Champion &bull; Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan</p>' +
    '</div>' +
    '<div class="title">Arsip Final Pemetaan ' +
    escapeHtml_(jalur) +
    ' 2027</div>' +
    '<table>' +
    kvRow_('Nama Siswa', nama) +
    kvRow_('Kelas', kelas) +
    kvRow_('Status Konsultasi', 'Final') +
    kvRow_('Waktu Arsip', timestamp + ' WIB') +
    rowsHtml +
    kvRow_('Catatan BK', cleanText_(r.catatanBK || '-')) +
    '</table>' +
    '<div class="note"><strong>Catatan Pemetaan:</strong> Seluruh angka peluang, estimasi ambang, dan validator TKA pada arsip ini merupakan instrumen pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta untuk pendampingan siswa, bukan rumus resmi SNPMB/PTN maupun jaminan kelulusan.</div>' +
    '<div class="footer"><span>TIM-PTN SMA Muhammadiyah 18 Jakarta - School of Champion</span><span>smamuh18jakarta.sch.id</span></div>' +
    '</body></html>'
  );
}

function kvRow_(label, value) {
  return (
    '<tr><th>' +
    escapeHtml_(label) +
    '</th><td>' +
    escapeHtml_(String(value)) +
    '</td></tr>'
  );
}

function escapeHtml_(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText_(val) {
  return String(val == null ? '' : val)
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeFile_(val) {
  return (
    cleanText_(val)
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'DATA'
  );
}

function numOrDash_(val) {
  if (val === '' || val === null || val === undefined) return '-';
  const num = Number(val);
  return Number.isFinite(num) && num !== 0 ? num : '-';
}

function signedOrDash_(val) {
  if (val === '' || val === null || val === undefined) return '-';
  const num = Number(val);
  if (!Number.isFinite(num)) return '-';
  return num > 0 ? '+' + num : String(num);
}

function getOrCreateFolder_(parentFolder, name) {
  const iter = parentFolder.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parentFolder.createFolder(name);
}

function trashByName_(folder, fileName) {
  const iter = folder.getFilesByName(fileName);
  while (iter.hasNext()) {
    iter.next().setTrashed(true);
  }
}

function getOrCreateSheet_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#0F294A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#0F294A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
