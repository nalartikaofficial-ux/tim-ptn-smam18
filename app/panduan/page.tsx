"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";

// Palet cetak resmi identik dengan app/snbp/report/page.tsx
const NAVY = "#1E40AF";
const BLUE_COMP = "#3B82F6";
const DARK_GRAY = "#4B5563";
const SERIF_FONT = '"Times New Roman", Georgia, serif';
const SANS_FONT = 'Arial, "Segoe UI", "Helvetica Neue", sans-serif';

const LANGKAH_ALUR = [
  {
    nomor: "1",
    judul: "Hitung Modal Awal",
    isi: "Ukur skor dasar siswa sesuai jalur seleksi, seperti nilai rapor dan TKA, rata-rata try out, atau modal akademik.",
    accent: NAVY,
  },
  {
    nomor: "2",
    judul: "Bandingkan Ambang",
    isi: "Hitung selisih antara modal siswa dan perkiraan ambang batas jurusan atau syarat lulus tahap pertama.",
    accent: BLUE_COMP,
  },
  {
    nomor: "3",
    judul: "Sesuaikan Kondisi",
    isi: "Perhitungkan keketatan kursi, urutan pilihan, tren nilai, subtes penghambat, atau tambahan poin prestasi.",
    accent: NAVY,
  },
  {
    nomor: "4",
    judul: "Ubah ke Persentase",
    isi: "Terjemahkan hasil menjadi angka peluang dalam rentang wajar agar mudah dibandingkan antar pilihan jurusan.",
    accent: BLUE_COMP,
  },
];

const KLASTER_ITK = [
  {
    kode: "A1",
    rentang: "3% ke bawah",
    arti: "Sangat ketat ekstrem",
    koreksi: "Ambang +15 poin",
  },
  {
    kode: "A2",
    rentang: "di atas 3% - 6%",
    arti: "Sangat ketat",
    koreksi: "Acuan standar",
  },
  {
    kode: "A3",
    rentang: "di atas 6% - 10%",
    arti: "Ketat",
    koreksi: "Acuan standar",
  },
  {
    kode: "B",
    rentang: "di atas 10% - 20%",
    arti: "Cukup ketat",
    koreksi: "Di atas 15%: -15 poin",
  },
  {
    kode: "C",
    rentang: "di atas 20% - 35%",
    arti: "Cukup longgar",
    koreksi: "Ambang -15 poin",
  },
  {
    kode: "D",
    rentang: "di atas 35%",
    arti: "Longgar",
    koreksi: "Ambang -15 poin",
  },
];

const STATUS_PELUANG = [
  {
    status: "Realistis",
    color: "#0F5132",
    rentang: "65% ke atas",
    arti: "Modal siswa sudah sejalan atau melampaui perkiraan ambang. Tetap jaga konsistensi nilai dan latihan.",
  },
  {
    status: "Moderat",
    color: "#8A4B08",
    rentang: "SNBP 40-64%, SNBT 50-64%, Mandiri 45-64%",
    arti: "Masih terbuka namun cukup bersaing. Perlu penguatan belajar serta pilihan cadangan yang aman.",
  },
  {
    status: "Sangat Ketat",
    color: "#842029",
    rentang: "Di bawah batas Moderat",
    arti: "Jarak nilai cukup jauh atau kursi sangat terbatas. Disarankan menyiapkan opsi jurusan yang lebih aman.",
  },
];

export default function PanduanMetodologiPage() {
  const [tanggalEdit, setTanggalEdit] = useState("");
  const [namaKepsekEdit, setNamaKepsekEdit] = useState(
    "Achmad Saifudin, S.Pd."
  );
  const [nbmKepsekEdit, setNbmKepsekEdit] = useState("NBM: 108 5345");

  // Set tanggal dinamis di client agar aman dari hydration mismatch
  useEffect(() => {
    setTanggalEdit(
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  return (
    <div
      className="report-shell min-h-screen bg-[#E5E7EB] py-6 px-3 sm:px-6 text-[#000000]"
      style={{ fontFamily: SANS_FONT }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              html, body {
                background: #ffffff !important;
                padding: 0 !important;
                margin: 0 !important;
                min-height: 0 !important;
                color: #000000 !important;
              }
              .report-shell {
                min-height: 0 !important;
                padding: 0 !important;
                margin: 0 !important;
                gap: 0 !important;
                background: #ffffff !important;
              }
              .no-print { display: none !important; }
              .report-page {
                box-sizing: border-box !important;
                box-shadow: none !important;
                border: none !important;
                width: auto !important;
                max-width: none !important;
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
                min-height: 256mm !important;
                height: auto !important;
                overflow: visible !important;
                display: flex !important;
                flex-direction: column !important;
                break-after: auto !important;
                page-break-after: auto !important;
              }
              .report-footer {
                margin-top: auto !important;
                padding-top: 6px !important;
                padding-bottom: 0 !important;
                break-inside: avoid !important;
                page-break-inside: avoid !important;
              }
              .signature-block { break-inside: avoid !important; page-break-inside: avoid !important; }
              @page { size: A4 portrait; margin: 7mm 9mm; }
              input:not(.kepsek-name-input), textarea {
                border: none !important;
                background: transparent !important;
                box-shadow: none !important;
                outline: none !important;
                padding: 0 !important;
              }
              input.kepsek-name-input {
                border-top: none !important;
                border-left: none !important;
                border-right: none !important;
                border-bottom: 1px solid #000000 !important;
                background: transparent !important;
                box-shadow: none !important;
                outline: none !important;
              }
            }
          `,
        }}
      />

      {/* ACTION BAR KHUSUS LAYAR (NO PRINT) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white border border-[#333333] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs print:hidden no-print text-left">
        <Link
          href="/"
          className="px-3.5 py-1.5 border border-[#333333] hover:bg-slate-100 text-[#1E40AF] font-bold text-xs flex items-center gap-1.5 shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3">
          <span className="text-[10.5px] text-[#222222] text-center sm:text-right">
            Kertas A4 Portrait, matikan Headers &amp; footers, aktifkan
            Background graphics
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-bold text-xs flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* LEMBAR A4 TUNGGAL */}
      <section className="report-page max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-[#333333] shadow-md p-6 sm:p-[10mm] flex flex-col text-left">
        <div className="mb-2">
          {/* 1. KOP SURAT RESMI DUAL-LOGO */}
          <header className="mb-2.5">
            <div className="flex items-center justify-between gap-3 text-center pb-2">
              <img
                src="/logo.png"
                alt="Logo SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div
                  className="text-[10.5px] sm:text-[11.5px] font-bold uppercase text-[#1E40AF] leading-tight"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  MAJLIS PENDIDIKAN DASAR DAN MENENGAH
                </div>
                <div
                  className="text-[10.5px] sm:text-[11.5px] font-bold uppercase text-[#1E40AF] leading-tight mt-0.5"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  PIMPINAN DAERAH MUHAMMADIYAH JAKARTA SELATAN
                </div>
                <h1
                  className="text-[15.5px] sm:text-[19px] font-bold uppercase text-[#1E40AF] leading-tight mt-0.5"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  SMA MUHAMMADIYAH 18 TERAKREDITASI &quot;A&quot;
                </h1>
                <p className="text-[8.5px] text-[#000000] leading-snug mt-1">
                  Alamat : Jalan Panjang Cipulir Kebayoran Lama Jakarta Selatan
                  12230 Telp/Fax. 7229192
                </p>
                <p className="text-[8.5px] text-[#000000] leading-snug">
                  Website : https://smamuh18jakarta.sch.id/ E-mail :
                  smumuh18@gmail.com
                </p>
                <p className="text-[9px] font-bold text-[#1E40AF] mt-1">
                  TIM-PTN SMA Muhammadiyah 18 Jakarta (School of Champion)
                </p>
              </div>
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain rounded-full shrink-0"
              />
            </div>

            <div
              className="w-full"
              style={{
                borderTop: `2px solid ${NAVY}`,
                height: "2px",
                backgroundColor: "#FFFFFF",
                borderBottom: `1px solid ${NAVY}`,
                boxSizing: "content-box",
              }}
            />
          </header>

          {/* 2. JUDUL & SUBJUDUL */}
          <div className="text-center mb-2.5">
            <h2
              className="text-[15.5px] sm:text-[17px] font-bold text-[#1E40AF] leading-tight"
              style={{ fontFamily: SERIF_FONT }}
            >
              Panduan Ringkas Metodologi Pemetaan TIM-PTN 2027
            </h2>
            <p className="text-[9.2px] text-[#222222] leading-snug mt-1">
              Ringkasan cara membaca modal nilai, keketatan jurusan, dan
              estimasi peluang bagi siswa, orang tua, serta pimpinan sekolah
            </p>
          </div>

          {/* 3. PARAGRAF PENGANTAR */}
          <p className="text-[9.4px] leading-[1.48] text-[#000000] mb-2.5 text-justify">
            Sistem pemetaan ini dirancang dengan satu standar yang rapi untuk
            jalur SNBP, SNBT, dan Mandiri atau Kedinasan menggunakan data yang
            terbuka, seperti daya tampung, jumlah peminat, nilai rapor, skor
            TKA, hasil try out, serta bukti prestasi atau portofolio bila ada.
            Tujuannya adalah membantu siswa membandingkan pilihan jurusan secara
            realistis saat konseling, bukan meniru rumus rahasia lembaga luar
            maupun mengklaim aturan resmi panitia SNPMB.
          </p>

          {/* 4. ALUR 4 LANGKAH HORIZONTAL */}
          <div className="mb-3">
            <h3 className="text-[10.2px] font-bold text-[#1E40AF] border-b border-[#333333] pb-0.5 mb-2">
              Alur Pemetaan Secara Singkat
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LANGKAH_ALUR.map((step) => (
                <div
                  key={step.nomor}
                  className="bg-white rounded-[2px] p-2.5 text-left"
                  style={{
                    border: "1px solid #475569",
                    borderTop: `2.5px solid ${step.accent}`,
                  }}
                >
                  <div className="text-[9.5px] font-bold text-[#1E40AF] leading-tight tabular-nums">
                    {step.nomor}. {step.judul}
                  </div>
                  <p className="text-[8.6px] text-[#000000] leading-[1.38] mt-1">
                    {step.isi}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 5. TABEL 1 - KOMPONEN PENILAIAN DI TIGA JALUR */}
          <div className="mb-3">
            <h3 className="text-[10.2px] font-bold text-[#1E40AF] mb-1">
              1. Komponen Penilaian di Tiga Jalur
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse border border-[#333333] text-[8.8px] leading-[1.36] text-[#000000]">
                <thead>
                  <tr className="bg-[#EEF2F6] border-b border-[#333333]">
                    <th className="px-2 py-1.5 text-left font-bold text-[#1E40AF] border-r border-[#333333] w-[14%]">
                      Jalur
                    </th>
                    <th className="px-2 py-1.5 text-left font-bold text-[#1E40AF] border-r border-[#333333] w-[31%]">
                      Modal Dasar
                    </th>
                    <th className="px-2 py-1.5 text-left font-bold text-[#1E40AF] border-r border-[#333333] w-[36%]">
                      Faktor Penyesuaian Utama
                    </th>
                    <th className="px-2 py-1.5 text-left font-bold text-[#1E40AF] w-[19%]">
                      Rentang Hasil
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  <tr>
                    <td className="px-2 py-[5px] font-bold border-r border-[#333333] align-top">
                      SNBP
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      70% dua mapel pendukung jurusan (skala 200-800) ditambah
                      30% skor TKA. Indeks Eligible semua mapel dipisahkan
                      sebagai referensi pemeringkatan sekolah.
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Ambang acuan (default 680) disesuaikan +15 poin jika kursi
                      di bawah 3% peminat, atau -15 poin jika di atas 15%.
                      Pilihan 1 dihitung dari titik 62% (+0,75 per poin gap),
                      Pilihan 2 lebih hati-hati dari 48% (+0,60 per poin gap).
                    </td>
                    <td className="px-2 py-[5px] align-top tabular-nums">
                      <strong>5% sampai 92%</strong>. Kenaikan per poin terasa
                      bertahap tanpa angka 0% atau 100%.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-[5px] font-bold border-r border-[#333333] align-top">
                      SNBT
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Rata-rata 7 subtes dari 3 gelombang try out dengan bobot
                      50% TO 3, 30% TO 2, dan 20% TO 1 (skala 0-1000).
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Selisih proyeksi terhadap passing grade prodi (default
                      650) dihitung dari titik 55% (+0,85 per poin). Dikurangi
                      5% bila keketatan prodi di bawah 2,5%. Tren TO dan subtes
                      terendah dicatat sebagai prioritas latihan.
                    </td>
                    <td className="px-2 py-[5px] align-top tabular-nums">
                      <strong>10% sampai 96%</strong>. Lebih responsif mengikuti
                      hasil try out terbaru.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-[5px] font-bold border-r border-[#333333] align-top">
                      Mandiri PTN
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      70% modal nilai akademik (skala 0-100) dari rerata rapor
                      atau konversi nilai try out siswa.
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Ditambah bonus sertifikat juara (+5, +10, atau +15),
                      afirmasi Tahfidz Al-Qur&apos;an (+5, +10, atau +15), dan
                      portofolio seni atau olahraga (+10 atau +15). Peluang
                      dihitung dari skor akhir dikali 0,95.
                    </td>
                    <td className="px-2 py-[5px] align-top tabular-nums">
                      <strong>15% sampai 95%</strong>. Nilai 0% tampil jika
                      modal akademik belum diisi.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-[5px] font-bold border-r border-[#333333] align-top">
                      Sekolah Kedinasan (BKN)
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Skor simulasi SKD CAT BKN (110 soal, maks 550): TWK (maks
                      150), TIU (maks 175), dan TKP (maks 225).
                    </td>
                    <td className="px-2 py-[5px] border-r border-[#333333] align-top tabular-nums">
                      Berlaku aturan gugur mutlak: TWK min. 65, TIU min. 80,
                      TKP min. 166, dan total min. 311. Satu bagian kurang
                      otomatis tidak memenuhi ambang batas tahap pertama.
                    </td>
                    <td className="px-2 py-[5px] align-top tabular-nums">
                      <strong>45%</strong> (311-369), <strong>70%</strong>{" "}
                      (370-409), <strong>88%</strong> (410 ke atas), atau gugur.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[8.2px] text-[#222222] mt-1 leading-snug">
              Catatan angka: seluruh bobot di atas disalin langsung dari kode
              hitung aktif modul SNBP, SNBT, dan Mandiri sehingga sama persis
              dengan laporan cetak siswa.
            </p>
          </div>

          {/* 6. BAGIAN 2 KOLOM SEJAJAR: TABEL ITK & ARTI PERSENTASE */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mb-3 items-stretch">
            {/* Kiri: Tingkat Keketatan Kursi (ITK) */}
            <div className="sm:col-span-6 flex flex-col">
              <h3 className="text-[10px] font-bold text-[#1E40AF] mb-1">
                2. Tingkat Keketatan Kursi (ITK)
              </h3>
              <table className="w-full border-collapse border border-[#333333] text-[8.5px] text-[#000000]">
                <thead>
                  <tr className="bg-[#EEF2F6] border-b border-[#333333]">
                    <th className="px-1.5 py-1 text-center font-bold text-[#1E40AF] border-r border-[#333333]">
                      Klaster
                    </th>
                    <th className="px-1.5 py-1 text-left font-bold text-[#1E40AF] border-r border-[#333333]">
                      Rentang ITK
                    </th>
                    <th className="px-1.5 py-1 text-left font-bold text-[#1E40AF] border-r border-[#333333]">
                      Arti Singkat
                    </th>
                    <th className="px-1.5 py-1 text-left font-bold text-[#1E40AF]">
                      Koreksi SNBP
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  {KLASTER_ITK.map((row) => (
                    <tr key={row.kode}>
                      <td className="px-1.5 py-[3.5px] text-center font-bold border-r border-[#333333] tabular-nums">
                        {row.kode}
                      </td>
                      <td className="px-1.5 py-[3.5px] border-r border-[#333333] tabular-nums">
                        {row.rentang}
                      </td>
                      <td className="px-1.5 py-[3.5px] border-r border-[#333333]">
                        {row.arti}
                      </td>
                      <td className="px-1.5 py-[3.5px] tabular-nums">
                        {row.koreksi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[8.1px] text-[#222222] mt-1 leading-snug">
                Rumus ITK = Daya Tampung dibagi Peminat dikali 100%. Makin kecil
                angkanya, makin banyak pesaing untuk setiap kursi.
              </p>
            </div>

            {/* Kanan: Arti Persentase Peluang */}
            <div className="sm:col-span-6 flex flex-col">
              <h3 className="text-[10px] font-bold text-[#1E40AF] mb-1">
                3. Arti Persentase Peluang
              </h3>
              <table className="w-full border-collapse border border-[#333333] text-[8.5px] text-[#000000] flex-1">
                <thead>
                  <tr className="bg-[#EEF2F6] border-b border-[#333333]">
                    <th className="px-2 py-1 text-left font-bold text-[#1E40AF] border-r border-[#333333] w-[26%]">
                      Status
                    </th>
                    <th className="px-2 py-1 text-left font-bold text-[#1E40AF] border-r border-[#333333] w-[29%]">
                      Rentang
                    </th>
                    <th className="px-2 py-1 text-left font-bold text-[#1E40AF]">
                      Tindak Lanjut
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  {STATUS_PELUANG.map((row) => (
                    <tr key={row.status}>
                      <td
                        className="px-2 py-[4.5px] font-bold border-r border-[#333333] align-top"
                        style={{ color: row.color }}
                      >
                        {row.status}
                      </td>
                      <td className="px-2 py-[4.5px] font-semibold border-r border-[#333333] align-top tabular-nums">
                        {row.rentang}
                      </td>
                      <td className="px-2 py-[4.5px] align-top leading-[1.35]">
                        {row.arti}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[8.1px] text-[#222222] mt-1 leading-snug">
                Batas atas dan bawah (misal 5%-92% pada SNBP) menjaga hasil
                tetap realistis: tidak ada jurusan yang pasti 100% lolos maupun
                pasti 0% gagal hanya dari simulasi nilai.
              </p>
            </div>
          </div>

          {/* 7. PANDUAN SINGKAT SAAT KONSELING */}
          <div className="mb-2.5">
            <h3 className="text-[10.2px] font-bold text-[#1E40AF] border-b border-[#333333] pb-0.5 mb-1.5">
              Panduan Singkat Saat Konseling
            </h3>
            <div
              className="pl-3.5 py-0.5 space-y-1.5 text-[9.1px] leading-[1.46] text-[#000000]"
              style={{ borderLeft: `2.5px solid ${NAVY}` }}
            >
              <p>
                <strong>Untuk siswa dan orang tua:</strong> gunakan persentase
                peluang untuk membandingkan pilihan mana yang lebih realistis
                dibanding pilihan lain, sekaligus melihat mata pelajaran atau
                subtes mana yang paling perlu diperkuat. Selalu siapkan satu
                pilihan cadangan yang persaingannya lebih longgar.
              </p>
              <p>
                <strong>Untuk pimpinan sekolah dan evaluasi tahunan:</strong>{" "}
                bobot serta batas poin pada tahun seleksi 2027 adalah taksiran
                awal berbasis indikator terbuka. Angka acuan ini dapat ditinjau
                ulang dan disempurnakan dengan rekam jejak kelulusan alumni SMA
                Muhammadiyah 18 Jakarta pada angkatan berikutnya.
              </p>
            </div>
          </div>

          {/* 8. KOTAK CATATAN PEMETAAN */}
          <div
            className="px-3 py-2 mb-3 space-y-0.5 text-[#000000]"
            style={{
              backgroundColor: "#F6F7F9",
              border: "1px solid #475569",
              borderLeft: `3.5px solid ${NAVY}`,
            }}
          >
            <div className="text-[9.5px] font-bold text-[#1E40AF]">
              Catatan Pemetaan
            </div>
            <p className="text-[8.9px] leading-[1.4] text-[#000000]">
              Seluruh rumus sederhana, ambang estimasi, pengelompokan keketatan,
              dan persentase peluang dalam dokumen ini adalah acuan pemetaan
              internal TIM-PTN SMA Muhammadiyah 18 Jakarta untuk pendampingan
              siswa. Instrumen ini bukan rumus resmi SNPMB, PTN, instansi
              kedinasan, maupun lembaga bimbingan belajar luar, dan bukan
              jaminan kelulusan.
            </p>
          </div>

          {/* 9. PENGESAHAN (TANGGAL RATA KANAN, BLOK TTD RATA TENGAH DI KANAN) */}
          <div className="signature-block break-inside-avoid text-[#000000]">
            <div className="w-full text-right text-[9.8px] leading-snug mb-1">
              <span>Jakarta, </span>
              <div className="inline-grid items-center justify-items-end align-baseline">
                <span
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 whitespace-pre text-[9.8px]"
                >
                  {tanggalEdit || " "}
                </span>
                <input
                  type="text"
                  value={tanggalEdit}
                  onChange={(e) => setTanggalEdit(e.target.value)}
                  aria-label="Tanggal Pengesahan"
                  className="col-start-1 row-start-1 w-full min-w-0 border-0 bg-transparent p-0 text-right text-[9.8px] text-[#000000] outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent"
                />
              </div>
            </div>

            <div className="ml-auto w-fit min-w-[230px] text-center break-inside-avoid">
              <p className="text-[9.8px] text-[#000000] leading-snug text-center">
                Mengetahui,
              </p>
              <p className="text-[9.8px] font-bold text-[#000000] leading-snug text-center">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>

              <div className="h-12" />

              <div className="inline-grid items-center justify-items-center">
                <span
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 whitespace-pre font-serif text-[11px] font-bold"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  {namaKepsekEdit || " "}
                </span>
                <input
                  type="text"
                  value={namaKepsekEdit}
                  onChange={(e) => setNamaKepsekEdit(e.target.value)}
                  aria-label="Nama Kepala Sekolah"
                  className="kepsek-name-input col-start-1 row-start-1 w-full min-w-0 border-0 border-b border-black bg-transparent p-0 pb-0.5 text-center font-serif text-[11px] font-bold text-black outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent"
                  style={{ fontFamily: SERIF_FONT }}
                />
              </div>

              <div className="mt-0.5 text-center">
                <div className="inline-grid items-center justify-items-center">
                  <span
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 whitespace-pre text-[9.2px]"
                  >
                    {nbmKepsekEdit || " "}
                  </span>
                  <input
                    type="text"
                    value={nbmKepsekEdit}
                    onChange={(e) => setNbmKepsekEdit(e.target.value)}
                    aria-label="NBM Kepala Sekolah"
                    className="col-start-1 row-start-1 w-full min-w-0 border-0 bg-transparent p-0 text-center text-[9.2px] text-[#000000] outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 10. FOOTER SERAGAM */}
        <footer
          className="report-footer mt-auto pt-1.5 pb-0 border-t flex items-center justify-between gap-3 text-[9px] text-[#111111] leading-none"
          style={{
            fontFamily: SANS_FONT,
            borderColor: DARK_GRAY,
          }}
        >
          <span className="truncate">
            TIM-PTN SMA Muhammadiyah 18 Jakarta - School of Champion
          </span>
          <span className="shrink-0">smamuh18jakarta.sch.id</span>
          <span className="shrink-0 font-bold text-[#000000] tabular-nums">
            Halaman 1 dari 1
          </span>
        </footer>
      </section>
    </div>
  );
}
