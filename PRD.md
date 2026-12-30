# PRD — TIM PTN Decision Support System (`tim-ptn`)

Dokumen ini menjadi **acuan tunggal (single source of truth)** untuk penyelarasan, perbaikan kode, dan verifikasi kualitas aplikasi `tim-ptn` SMA Muhammadiyah 18 Jakarta.

---

## 1. Identitas & Branding

- **Nama Sekolah:** SMA Muhammadiyah 18 Jakarta
- **Tagline Resmi:** `"School of Champion"`
- **Alamat Resmi (Seragam di Seluruh Halaman & Kop Surat):**
  `Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan`
  - Ganti seluruh varian alamat lama/berbeda (termasuk `Jl. Cipulir I No.15, Kebayoran Lama, Jakarta Selatan` pada footer `app/page.tsx`).
  - Pada kop surat laporan cetak, gunakan alamat inti yang seragam dengan format resmi yang konsisten.
- **Logo Resmi:**
  - Gunakan `/logo-tim-ptn.png` sebagai identitas utama aplikasi TIM PTN (splash screen, navbar, favicon, dan sisi kanan kop surat).
  - Pertahankan `/logo.png` sebagai logo resmi SMA Muhammadiyah 18 Jakarta (sisi kiri kop surat dan footer).
  - Tidak boleh ada teks placeholder `"M18"` pada UI di halaman mana pun (termasuk mengganti teks `... M18` pada `app/mandiri/report/page.tsx`). Gunakan `"SMA Muhammadiyah 18 Jakarta"` atau `"SMAM 18"` bila perlu bentuk singkat.
- **Metadata Aplikasi (`app/layout.tsx`):**
  - Sesuaikan `lang="id"`, `title`, dan `description` agar mencerminkan identitas `TIM PTN — SMA Muhammadiyah 18 Jakarta` (tidak lagi `"Create Next App"`).

---

## 2. Standar Form & Input (`/snbp`, `/snbt`, `/mandiri`)

- **State Awal Bersih:**
  - Seluruh form dimulai dalam kondisi bersih tanpa data dummy bawaan (nama siswa kosong, kelas kosong, skor/nilai kosong atau `0` sesuai tipe input).
  - Jangan mengisi otomatis nama siswa contoh, kelas contoh, atau skor contoh saat halaman pertama kali dibuka.
  - Catatan/target default dievaluasi agar tetap konsisten sebagai pilihan kosong/netral atau dipilih eksplisit oleh pengguna bila diperlukan sesuai arah implementasi.
- **Huruf Kapital Otomatis:**
  - Setiap input **nama siswa** dan **kelas** wajib otomatis diubah ke huruf kapital menggunakan `.toUpperCase()` pada handler `onChange`, tetap konsisten dengan class CSS `uppercase`, dan dinormalisasi `.toUpperCase()` saat dikirim ke `localStorage` maupun dimuat di halaman laporan.
- **Tombol Simulasi / Contoh Data:**
  - Setiap modul wajib tetap menyediakan tombol **"Contoh Data / Simulasi"** untuk keperluan demo dan pengujian:
    - `/snbp`: *Simulasi Nilai Rapor*
    - `/snbt`: *Muat Data Contoh*
    - `/mandiri`: *Contoh Data*
- **Keamanan Kalkulasi (`NaN` & Division-by-Zero Guard):**
  - Tidak boleh ada hasil `NaN`, `Infinity`, atau pembagian dengan nol ketika input kosong, belum lengkap, atau bernilai `0`.
  - Rata-rata nilai harus memvalidasi jumlah pembagi (`count > 0`) sebelum membagi; nilai kosong dikonversi aman ke `0` untuk komputasi numerik dan ditampilkan ramah pengguna (`"-"` atau `"0"`).

---

## 3. Rumus Baku per Modul

### 3.1 Modul `/snbp`
- **Pemisahan Indeks Eligible vs Rumus Peluang PTN:**
  - **Indeks Eligible (Referensi Semua Mapel):** rata-rata nilai rapor Semester 1–5 (`grandAvgRapor`) dari seluruh mapel yang terisi nilai valid (`> 0`). Ditampilkan terpisah sebagai referensi pemeringkatan sekolah dan **bukan** input utama rumus peluang prodi.
  - **2 Mapel Pendukung per Target (`P1` & `P2`):** siswa memilih 2 mapel pendukung jurusan pada masing-masing kartu Target 1 dan Target 2. `avgPendukung` dihitung dari rata-rata semester 1–5 nilai valid (`> 0`) mapel pendukung terpilih (`0` jika belum ada nilai valid).
  - Konversi `avgPendukung` skala `0–100` ke skala baku `200–800`:
    $$
    \text{mapelPendukungIRT} = \begin{cases}
    \text{round}\!\left(200 + \dfrac{\text{avgPendukung}}{100} \times 600\right), & \text{jika } \text{avgPendukung} > 0 \\
    0, & \text{lainnya}
    \end{cases}
    $$
  - **Modal SNBP per Target (70% Mapel Pendukung + 30% TKA Berbobot 5 Mapel):**
    $$
    \text{modalSNBP} = \begin{cases}
    \text{round}(0.7 \times \text{mapelPendukungIRT} + 0.3 \times \text{tkaTerbobot}), & \text{jika target, pendukung, \& TKA valid} \\
    0, & \text{lainnya}
    \end{cases}
    $$
  - **Normalisasi & Pembobotan Dinamis TKA (`lib/peluang-engine.ts` — `hitungTKATerbobot`):**
    - Menerima hingga 5 nilai TKA (**3 Wajib:** `Bahasa Indonesia`, `Matematika`, `Bahasa Inggris`; **2 Pilihan:** dari daftar mapel `P1`/`P2`) dengan pilihan `skala`: `"100"` (`200 + (nilai/100) × 600`) atau `"800"` (langsung clamp `200–800`).
    - **Alias pencocokan kanonis** memastikan `Matematika` / `Matematika Umum` / `Matematika Wajib` terpisah tegas dari `Matematika Tingkat Lanjut` / `Matematika Lanjut` / `Matematika TL`, serta menyamakan `B. Indonesia` / `B. Inggris` / `Sejarah TL` / `PKn`.
    - **Bobot `1` vs `3`:** tiap mapel valid memiliki bobot dasar `w = 1`, dan menjadi **`w = 3`** apabila cocok dengan `P1` atau `P2` target prodi terkait.
    - **`tkaTerbobot800`:** `Math.round(sum(w × s800) / sum(w))`.
    - **Koreksi `betaTKA` (clamp `[-10, 4]`):**
      - `betaLinearitas`: **`+4`** jika `jumlahCocok === 2` dan semua skor mapel cocok `≥ 650` (`≥ 75` skala 100); **`-4`** jika `jumlahCocok === 0` (dengan min. 4 mapel terisi); selain itu `0`.
      - `betaBottleneck`: **`-6`** jika ada mapel valid `< 500` (`< 50` skala 100); selain itu `0`.
    - **Backward-compatible:** bila `tkaDetail` belum ada di `localStorage` lama, laporan tetap fallback mulus ke `skorTKA` tunggal lama (`betaTKA = 0`).
  - **Fungsi Peluang Sigmoid (`hitungPeluangSigmoid`, default `s = 32` untuk SNBP):**
    - `gapEfektif = Math.round(gapDasar + betaPerforma + betaBonus + betaTKA + faktorITK + betaUrutan)`
    - `peluang = clamp(Math.round(100 / (1 + Math.exp(-gapEfektif / s))), 5, 92)`.
- **Peta Persaingan Prodi & Rasionalisasi (Estimasi Internal):**
  - **ITK / Keketatan:** `peminat > 0 ? (dayaTampung / peminat) * 100 : 0`.
  - **Klaster Keketatan:** `A1` (`≤ 3%`), `A2` (`> 3–6%`), `A3` (`> 6–10%`), `B` (`> 10–20%`), `C` (`> 20–35%`), `D` (`> 35%`), atau `"-"` bila data daya tampung/peminat kosong.
  - **Estimasi Daya Saing (`calcPeluangSNBP`):** menggunakan `modalSNBP` terhadap `passingGrade`, rasio daya tampung/peminat, dan urutan pilihan. Saat lengkap, hasil dibatasi pada rentang wajar **`5%–92%`** (mengembalikan `0` bila belum lengkap).
  - **Indikator Tren Rapor Jurusan** (Sem. 5 vs Sem. 1: *Naik / Stabil / Turun*) bersifat informasional dan tidak mengubah bobot `70/30`.
  - **Peringatan Strategis Urutan Pilihan** ditampilkan bila `ITK` Target 2 lebih ketat daripada Target 1.
  - Seluruh hasil diberi label **estimasi pemetaan internal TIM PTN** — bukan rumus resmi SNPMB/PTN maupun jaminan kelulusan.

### 3.2 Modul `/snbt`
- **Skor Proyeksi (Weighted Moving Average):**
  - Rata-rata 7 subtes dihitung per gelombang Try Out (`avgTO1`, `avgTO2`, `avgTO3`).
  - Bobot proyeksi hari-H (**50% TO 3 + 30% TO 2 + 20% TO 1**):
    $$
    \text{weightedScore} = \text{round}(0.5 \times \text{avgTO3} + 0.3 \times \text{avgTO2} + 0.2 \times \text{avgTO1})
    $$
- **Metrik Diagnostik:**
  - **Delta kenaikan:** `deltaTotal = avgTO3 - avgTO1` (dan delta per subtes `vals[2] - vals[0]`).
  - **Laju belajar:** `velocity = round(deltaTotal / 2)`.
  - **Identifikasi subtes terkuat** (skor TO 3 tertinggi) dan **subtes bottleneck** (skor TO 3 terendah).
  - **Peluang kelulusan** dihitung terhadap `passingGrade` dan keketatan prodi (mengembalikan `0` saat `weightedScore === 0`).

### 3.3 Modul `/mandiri`
- **Mode Seleksi Mandiri PTN:**
  - **70% modal akademik** + bonus **prestasi**, **tahfidz**, dan **portofolio**:
    $$
    \text{baseScore} = 0.7 \times \text{modalAkademikPTN}
    $$
    $$
    \text{totalBonus} = \text{bobotPrestasi} + \text{bobotTahfidz} + \text{bobotPortofolio}
    $$
    $$
    \text{finalScore} = \text{baseScore} + \text{totalBonus}
    $$
  - Peluang kelulusan diturunkan dari `finalScore` (mengembalikan `0` saat `modalAkademikPTN <= 0`).
- **Mode Sekolah Kedinasan (BKN — SKD CAT):**
  - Berlaku **aturan gugur mutlak** per subtes dan total:
    - **TWK** ≥ `65` (maks. `150`)
    - **TIU** ≥ `80` (maks. `175`)
    - **TKP** ≥ `166` (maks. `225`)
    - **Total SKD** ≥ `311` (maks. `550`)
  - Status **Lulus Ambang Batas** hanya terpenuhi jika **keempat** syarat di atas terpenuhi secara bersamaan (`totalSKD > 0 && passTWK && passTIU && passTKP && passTotal`).

---

## 4. Standar Laporan Cetak PDF A4 (`/snbp/report`, `/snbt/report`, `/mandiri/report`)

- **Kop Surat & Pengaturan Cetak:**
  - Menampilkan kop surat resmi dual-logo simetris: logo `/logo.png` (kiri, SMA Muhammadiyah 18 Jakarta), judul `SMA MUHAMMADIYAH 18 JAKARTA`, tagline `TIM PTN — SCHOOL OF CHAMPION`, alamat resmi seragam (`Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan`), dan logo `/logo-tim-ptn.png` (kanan, TIM PTN).
  - CSS `@media print` bersih dengan konfigurasi `@page { size: A4 portrait; margin: 8mm; }`.
  - Seluruh elemen navigasi/aksi menggunakan class `.no-print` dan disembunyikan saat cetak (`display: none !important`).
  - Warna latar belakang/grafis wajib tetap tercetak (`-webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;`).
  - Border/latar elemen `<input>` dibersihkan saat cetak agar menyerupai dokumen resmi.
- **Identitas Siswa Editable:**
  - Nama siswa dan kelas tampil dalam **huruf kapital** dan dapat diedit langsung di halaman laporan sebelum dicetak (`.toUpperCase()`).
- **Blok Tanda Tangan 3 Kolom Editable Sebelum Cetak:**
  1. **Siswa Peserta Asesmen** — nama siswa kapital (tersinkronisasi dengan `namaSiswaEdit`) dan kelas.
  2. **Konselor Pendamping — TIM PTN SMAM 18 Jakarta** — default nama editable: `Fadhillah Umar, S.Pd.`.
  3. **Mengetahui, Kepala SMA Muhammadiyah 18 Jakarta** — default nama editable: `Achmad Saifudin, S.Pd.`, disertai keterangan/NBM yang tetap dapat diedit atau disesuaikan sebelum cetak.

---

## 5. Batasan Teknis (Out of Scope)

- **Struktur Data:** Jangan mengubah skema maupun isi `data/database_snbt.json`.
- **Persistensi Lintas Halaman:** Pertahankan mekanisme penyimpanan `localStorage` dengan key yang sudah ada:
  - `m18_snbp_report_data`
  - `m18_snbt_report_data`
  - `m18_mandiri_report_data`
- Tidak menambahkan backend/database eksternal atau mengganti alur routing Next.js yang sudah berjalan.

---

## 6. Checklist Temuan Awal untuk Penyelarasan

- [x] **Alamat seragam:** Samakan alamat pada footer `app/page.tsx` dan kop surat ketiga halaman laporan ke `Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan`.
- [x] **Hapus sisa teks `"M18"` di UI:** Ganti `KLAUSUL AKADEMIK TIM PTN & KONSELING KEDINASAN M18` pada `app/mandiri/report/page.tsx`.
- [x] **Metadata `app/layout.tsx`:** Ganti judul/deskripsi default `"Create Next App"` dan `lang="en"`.
- [x] **Keterangan/NBM Kepala Sekolah editable:** Pastikan baris keterangan/NBM di kolom tanda tangan ke-3 pada ketiga halaman laporan dapat diedit langsung sebelum cetak.
- [x] **Audit nilai default & guard `NaN`:** Verifikasi state awal bersih serta proteksi pembagian nol pada perhitungan rata-rata dan tabel laporan (termasuk baris mapel yang sebagian atau seluruhnya bernilai `0` di `/snbp/report`).
