"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Printer, ArrowLeft } from "lucide-react";

interface PTNAnalytics {
  baseScore?: number;
  totalBonus?: number;
  finalScore?: number;
  peluangKelulusan?: number;
}

interface SKDAnalytics {
  totalSKD?: number;
  passTWK?: boolean;
  passTIU?: boolean;
  passTKP?: boolean;
  passTotal?: boolean;
  isLulusPassingGrade?: boolean;
  predikatKompetisi?: string;
  peluangLolosTahap1?: number;
}

interface InstansiData {
  id?: string;
  nama?: string;
  jurusan?: string;
  syaratTambahan?: string;
}

interface MandiriReportData {
  activeTab?: "PTN" | "KEDINASAN";
  namaSiswa?: string;
  kelasSiswa?: string;
  tanggal?: string;
  rumpun?: string;
  rankingParalel?: number | string | null;
  modalAkademikPTN?: number;
  targetMandiri1?: string;
  targetMandiri2?: string;
  bobotPrestasi?: number;
  bobotTahfidz?: number;
  bobotPortofolio?: number;
  ptnAnalytics?: PTNAnalytics | null;
  activeInstansi?: InstansiData | null;
  skorTWK?: number;
  skorTIU?: number;
  skorTKP?: number;
  nilaiRaporKedinasan?: number;
  skdAnalytics?: SKDAnalytics | null;
  catatanKonseling?: string;
}

// Palet cetak resmi identik dengan app/snbp/report/page.tsx
const NAVY = "#1E40AF";
const BLUE_COMP = "#3B82F6";
const SERIES_TERTIARY = "#4B5563";
const BLACK = "#000000";
const GRID_GRAY = "#CBD5E1";
const AXIS_GRAY = "#666666";
const SERIF_FONT = '"Times New Roman", Georgia, serif';
const SANS_FONT = 'Arial, "Segoe UI", "Helvetica Neue", sans-serif';

const DEFAULT_CATATAN_PTN =
  "Siapkan berkas asli sertifikat prestasi, tahfidz, atau portofolio sejak jauh hari sebelum pendaftaran mandiri dibuka. Tetap jaga ritme belajar ujian tulis mandiri dan pastikan pilihan cadangan sesuai minat serta kesiapan biaya.";

const DEFAULT_CATATAN_DINAS =
  "Lanjutkan latihan soal SKD berbasis waktu agar kecepatan mengerjakan TWK, TIU, dan TKP lebih stabil. Selain kesiapan tes tulis, siapkan pula pemeriksaan kesehatan dan latihan fisik sesuai ketentuan instansi yang dituju.";

const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const formatSigned = (n: number): string => {
  if (n > 0) return `+${n}`;
  return `${n}`;
};

const getPeluangStatus = (peluang: number) => {
  if (peluang <= 0) {
    return { label: "Belum Lengkap", color: "#000000", bar: "#9CA3AF" };
  }
  if (peluang >= 65) {
    return { label: "Realistis", color: "#0F5132", bar: "#0F5132" };
  }
  if (peluang >= 45) {
    return { label: "Moderat", color: "#8A4B08", bar: "#8A4B08" };
  }
  return { label: "Sangat Ketat", color: "#842029", bar: "#842029" };
};

// Inline SVG: Batang Vertikal Komposisi Modal Seleksi Mandiri PTN
function MandiriComponentsBarSVG({
  baseScore,
  bobotPrestasi,
  bobotTahfidz,
  bobotPortofolio,
  finalScore,
}: {
  baseScore: number;
  bobotPrestasi: number;
  bobotTahfidz: number;
  bobotPortofolio: number;
  finalScore: number;
}) {
  const items = [
    { label: "Akademik", sub: "70%", value: baseScore, color: NAVY },
    { label: "Prestasi", sub: "Juara", value: bobotPrestasi, color: BLUE_COMP },
    { label: "Tahfidz", sub: "Afirmasi", value: bobotTahfidz, color: SERIES_TERTIARY },
    { label: "Portofolio", sub: "Seni/Fisik", value: bobotPortofolio, color: SERIES_TERTIARY },
    { label: "Total", sub: "Skor Akhir", value: finalScore, color: NAVY },
  ];

  const maxData = Math.max(100, ...items.map((i) => i.value));
  const maxY = Math.ceil(maxData / 20) * 20;
  const ticks = [0, Math.round(maxY / 2), maxY];

  const W = 380;
  const H = 152;
  const padL = 32;
  const padR = 12;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yOf = (v: number) =>
    padT + plotH - (Math.max(0, Math.min(maxY, v)) / (maxY || 1)) * plotH;

  const slotW = plotW / items.length;
  const barW = 34;

  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[152px] block"
        role="img"
        aria-label="Grafik komposisi skor seleksi mandiri PTN"
      >
        {ticks.map((t, i) => {
          const y = yOf(t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={i === 0 ? AXIS_GRAY : GRID_GRAY}
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="8.8"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {t}
              </text>
            </g>
          );
        })}

        {items.map((it, idx) => {
          const cx = padL + slotW * idx + slotW / 2;
          const x = cx - barW / 2;
          const y = yOf(it.value);
          const h = Math.max(0, padT + plotH - y);
          return (
            <g key={it.label}>
              <rect x={x} y={y} width={barW} height={h} fill={it.color} />
              <text
                x={cx}
                y={Math.max(12, y - 5)}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.value > 0 ? Number(it.value.toFixed(1)) : "0"}
              </text>
              <text
                x={cx}
                y={H - 16}
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.label}
              </text>
              <text
                x={cx}
                y={H - 5}
                textAnchor="middle"
                fontSize="8"
                fill="#222222"
                fontFamily={SANS_FONT}
              >
                {it.sub}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[8.5px] text-[#000000] px-0.5">
        <span>Satuan: poin modal (skala 0 sampai {maxY})</span>
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: NAVY }}
            />
            Akademik / Total
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: BLUE_COMP }}
            />
            Prestasi
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: SERIES_TERTIARY }}
            />
            Afirmasi
          </span>
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Perbandingan Skor Siswa vs Ambang Batas Resmi SKD CAT BKN
function SKDVsThresholdSVG({
  skorTWK,
  skorTIU,
  skorTKP,
}: {
  skorTWK: number;
  skorTIU: number;
  skorTKP: number;
}) {
  const items = [
    { label: "TWK", sub: "Maks 150", score: skorTWK, pg: 65 },
    { label: "TIU", sub: "Maks 175", score: skorTIU, pg: 80 },
    { label: "TKP", sub: "Maks 225", score: skorTKP, pg: 166 },
  ];

  const maxY = 240;
  const ticks = [0, 80, 160, 240];

  const W = 360;
  const H = 148;
  const padL = 32;
  const padR = 12;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yOf = (v: number) =>
    padT + plotH - (Math.max(0, Math.min(maxY, v)) / maxY) * plotH;

  const groupW = plotW / items.length;
  const barW = 28;
  const gapBar = 8;

  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[148px] block"
        role="img"
        aria-label="Grafik perbandingan skor SKD siswa terhadap ambang batas resmi BKN"
      >
        {ticks.map((t, i) => {
          const y = yOf(t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={i === 0 ? AXIS_GRAY : GRID_GRAY}
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="8.8"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {t}
              </text>
            </g>
          );
        })}

        {items.map((it, idx) => {
          const cx = padL + groupW * idx + groupW / 2;
          const xScore = cx - barW - gapBar / 2;
          const xPg = cx + gapBar / 2;
          const yScore = yOf(it.score);
          const hScore = Math.max(0, padT + plotH - yScore);
          const yPg = yOf(it.pg);
          const hPg = Math.max(0, padT + plotH - yPg);

          return (
            <g key={it.label}>
              <rect x={xScore} y={yScore} width={barW} height={hScore} fill={NAVY} />
              <text
                x={xScore + barW / 2}
                y={Math.max(12, yScore - 5)}
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.score > 0 ? it.score : "0"}
              </text>

              <rect x={xPg} y={yPg} width={barW} height={hPg} fill={BLUE_COMP} />
              <text
                x={xPg + barW / 2}
                y={Math.max(12, yPg - 5)}
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.pg}
              </text>

              <text
                x={cx}
                y={H - 16}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.label}
              </text>
              <text
                x={cx}
                y={H - 5}
                textAnchor="middle"
                fontSize="8"
                fill="#222222"
                fontFamily={SANS_FONT}
              >
                {it.sub}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[8.5px] text-[#000000] px-0.5">
        <span>Skala sumbu Y: 0 sampai 240</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: NAVY }}
            />
            Skor Siswa
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: BLUE_COMP }}
            />
            Ambang Batas
          </span>
        </span>
      </div>
    </div>
  );
}

// Footer Seragam (1 halaman A4)
function ReportFooter() {
  return (
    <footer
      className="report-footer mt-auto pt-1.5 pb-0 border-t border-[#333333] flex items-center justify-between gap-3 text-[9px] text-[#111111] leading-none"
      style={{ fontFamily: SANS_FONT }}
    >
      <span className="truncate">
        TIM-PTN SMA Muhammadiyah 18 Jakarta - School of Champion
      </span>
      <span className="shrink-0">smamuh18jakarta.sch.id</span>
      <span className="shrink-0 font-bold text-[#000000] tabular-nums">
        Halaman 1 dari 1
      </span>
    </footer>
  );
}

export default function LaporanResmiMandiriPage() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [data, setData] = useState<MandiriReportData | null>(null);

  // State editable sebelum cetak PDF
  const [namaSiswaEdit, setNamaSiswaEdit] = useState("");
  const [kelasSiswaEdit, setKelasSiswaEdit] = useState("");
  const [tanggalEdit, setTanggalEdit] = useState("");
  const [catatanEdit, setCatatanEdit] = useState(DEFAULT_CATATAN_PTN);
  const [namaKepsekEdit, setNamaKepsekEdit] = useState(
    "Achmad Saifudin, S.Pd."
  );
  const [nbmKepsekEdit, setNbmKepsekEdit] = useState("NBM: 108 5345");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("m18_mandiri_report_data");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as MandiriReportData;
        setData(parsed);
        setNamaSiswaEdit((parsed.namaSiswa || "").toUpperCase());
        setKelasSiswaEdit((parsed.kelasSiswa || "").toUpperCase());
        setTanggalEdit(
          parsed.tanggal ||
            new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
        );
        const defaultNote =
          parsed.activeTab === "KEDINASAN"
            ? DEFAULT_CATATAN_DINAS
            : DEFAULT_CATATAN_PTN;
        const savedNote = (parsed.catatanKonseling || "").trim();
        setCatatanEdit(savedNote || defaultNote);
      } catch {
        setData(null);
      }
    }
  }, []);

  // Auto-height textarea tanpa scrollbar dan tanpa ikon resize
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(30, el.scrollHeight)}px`;
  }, [catatanEdit]);

  // Nama file default saat Save as PDF
  useEffect(() => {
    if (typeof document === "undefined") return;
    const clean = (s: string) =>
      s.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
    const parts = ["Mandiri_2027", clean(kelasSiswaEdit), clean(namaSiswaEdit)].filter(Boolean);
    document.title = parts.join("_");
  }, [namaSiswaEdit, kelasSiswaEdit]);

  if (!data) {
    return (
      <div
        className="min-h-screen bg-[#E5E7EB] flex items-center justify-center p-4 text-[#000000]"
        style={{ fontFamily: SANS_FONT }}
      >
        <div className="bg-white p-7 border border-[#333333] text-center space-y-3 max-w-sm w-full">
          <h2
            className="text-lg font-bold text-[#1E40AF]"
            style={{ fontFamily: SERIF_FONT }}
          >
            Data Laporan Belum Tersedia
          </h2>
          <p className="text-xs text-[#222222] leading-relaxed">
            Silakan lengkapi input simulasi Seleksi Mandiri PTN atau Sekolah
            Kedinasan terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/mandiri")}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
          >
            Kembali ke Input Mandiri
          </button>
        </div>
      </div>
    );
  }

  const activeTab = data.activeTab === "KEDINASAN" ? "KEDINASAN" : "PTN";
  const tanggalDisplay =
    tanggalEdit ||
    data.tanggal ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // Normalisasi opsional bila ada rumpun / ranking di data lama
  const rawRumpun = String(data.rumpun || "").trim().toUpperCase();
  const normalizedRumpun =
    rawRumpun === "SAINTEK"
      ? "IPA"
      : rawRumpun === "SOSHUM"
      ? "IPS"
      : rawRumpun;
  const cleanedRank =
    data.rankingParalel !== null && data.rankingParalel !== undefined
      ? String(data.rankingParalel).replace(/^#+\s*/, "").trim()
      : "";

  // Data PTN dengan fallback aman (identik rumus di app/mandiri/page.tsx)
  const modalAkademikPTN = safeNumber(data.modalAkademikPTN);
  const targetMandiri1 = (data.targetMandiri1 || "").trim();
  const targetMandiri2 = (data.targetMandiri2 || "").trim();
  const bobotPrestasi = safeNumber(data.bobotPrestasi);
  const bobotTahfidz = safeNumber(data.bobotTahfidz);
  const bobotPortofolio = safeNumber(data.bobotPortofolio);
  const ptnAnalytics = data.ptnAnalytics || {};

  const baseScore =
    ptnAnalytics.baseScore !== undefined
      ? safeNumber(ptnAnalytics.baseScore)
      : Number((0.7 * modalAkademikPTN).toFixed(1));
  const totalBonus =
    ptnAnalytics.totalBonus !== undefined
      ? safeNumber(ptnAnalytics.totalBonus)
      : bobotPrestasi + bobotTahfidz + bobotPortofolio;
  const finalScore =
    ptnAnalytics.finalScore !== undefined
      ? safeNumber(ptnAnalytics.finalScore)
      : Number((baseScore + totalBonus).toFixed(1));
  const peluangKelulusan =
    ptnAnalytics.peluangKelulusan !== undefined
      ? safeNumber(ptnAnalytics.peluangKelulusan)
      : modalAkademikPTN > 0
      ? Math.min(95, Math.max(15, Math.round(finalScore * 0.95)))
      : 0;
  const ptnStatus = getPeluangStatus(peluangKelulusan);

  // Data Kedinasan dengan fallback aman (aturan gugur mutlak BKN)
  const activeInstansi = data.activeInstansi || {};
  const skorTWK = safeNumber(data.skorTWK);
  const skorTIU = safeNumber(data.skorTIU);
  const skorTKP = safeNumber(data.skorTKP);
  const nilaiRaporKedinasan = safeNumber(data.nilaiRaporKedinasan);

  const passTWK = skorTWK >= 65;
  const passTIU = skorTIU >= 80;
  const passTKP = skorTKP >= 166;
  const totalSKD = skorTWK + skorTIU + skorTKP;
  const passTotal = totalSKD >= 311;
  const isLulusPassingGrade =
    totalSKD > 0 && passTWK && passTIU && passTKP && passTotal;
  const peluangLolosTahap1 = safeNumber(data.skdAnalytics?.peluangLolosTahap1);
  const skdStatus =
    totalSKD === 0
      ? { label: "Belum Simulasi", color: "#000000", bar: "#9CA3AF" }
      : isLulusPassingGrade
      ? { label: "Memenuhi Ambang Batas", color: "#0F5132", bar: "#0F5132" }
      : { label: "Belum Memenuhi Ambang Batas", color: "#842029", bar: "#842029" };

  // Narasi bahasa Indonesia lugas ala guru BK (tanpa bullet / em-dash)
  const buildNarasiPTN = (): string[] => {
    const p1 =
      modalAkademikPTN > 0
        ? `Berdasarkan modal akademik ${modalAkademikPTN} (kontribusi ${baseScore} poin) dan tambahan prestasi serta afirmasi sebesar +${totalBonus} poin, total skor pemetaan siswa mencapai ${finalScore} poin dengan perkiraan peluang ${peluangKelulusan}% (${ptnStatus.label.toLowerCase()}).`
        : "Nilai modal akademik belum diisi sehingga perkiraan peluang jalur mandiri PTN belum dapat dihitung.";
    const p2 = targetMandiri1
      ? targetMandiri2
        ? `Target utama pada ${targetMandiri1} sudah memiliki cadangan di ${targetMandiri2}. Pastikan siswa mengecek jadwal ujian tulis, syarat sertifikat asli, serta jalur nilai rapor atau UTBK yang dibuka masing-masing kampus.`
        : `Target utama pada ${targetMandiri1} sebaiknya dilengkapi satu pilihan cadangan agar siswa tetap memiliki alternatif yang aman apabila persaingan meningkat.`
      : "Tuliskan target pilihan pertama dan pilihan cadangan agar arahan persiapan berkas dan ujian mandiri bisa lebih terfokus.";
    return [p1, p2];
  };

  const buildNarasiKedinasan = (): string[] => {
    if (totalSKD === 0) {
      return [
        "Skor simulasi SKD belum diisi sehingga posisi siswa terhadap ambang batas TWK, TIU, TKP, dan total 311 belum dapat dibaca.",
        `Untuk ${activeInstansi.nama || "instansi kedinasan pilihan"}, siswa perlu mulai berlatih rutin dan memperhatikan syarat tambahan seperti kesehatan serta kesamaptaan fisik.`,
      ];
    }
    const gagal: string[] = [];
    if (!passTWK) gagal.push(`TWK (${skorTWK}, min. 65)`);
    if (!passTIU) gagal.push(`TIU (${skorTIU}, min. 80)`);
    if (!passTKP) gagal.push(`TKP (${skorTKP}, min. 166)`);
    if (!passTotal) gagal.push(`Total (${totalSKD}, min. 311)`);

    const p1 = isLulusPassingGrade
      ? `Total skor SKD sebesar ${totalSKD} dari 550 sudah melewati seluruh ambang batas wajib (TWK 65, TIU 80, TKP 166, dan total 311) dengan estimasi peluang tahap pertama ${peluangLolosTahap1}%.`
      : `Dengan total skor SKD ${totalSKD} dari 550, siswa belum memenuhi batas minimum pada bagian ${gagal.join(", ")}. Pada seleksi kedinasan, satu bagian yang kurang tetap membuat peserta tidak lanjut ke tahap berikutnya.`;

    const p2 = isLulusPassingGrade
      ? `Agar aman dalam pemeringkatan kuota tahap lanjutan di ${activeInstansi.nama || "instansi target"}, siswa tetap perlu menaikkan skor latihan terutama di bagian yang marginnya paling tipis, sembari menyiapkan tahapan lanjutan instansi.`
      : `Fokuskan latihan pada bagian yang masih di bawah batas minimum terlebih dahulu dengan simulasi waktu penuh sebelum jadwal pendaftaran ${activeInstansi.nama || "instansi target"} dibuka.`;

    return [p1, p2];
  };

  const narasiParagraf =
    activeTab === "PTN" ? buildNarasiPTN() : buildNarasiKedinasan();

  const defaultCatatanAktif =
    activeTab === "KEDINASAN" ? DEFAULT_CATATAN_DINAS : DEFAULT_CATATAN_PTN;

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

      {/* ACTION BAR ATAS (NO PRINT) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white border border-[#333333] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/mandiri")}
          className="px-3.5 py-1.5 border border-[#333333] hover:bg-slate-100 text-[#1E40AF] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Nilai</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#222222] hidden sm:inline">
            Klik langsung Nama, Kelas, Tanggal, Catatan, atau Nama Kepala
            Sekolah untuk mengedit sebelum cetak.
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan PDF (1 Hal. A4)</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* LEMBAR 1 (SATU HALAMAN A4 UTUH)                              */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-[#333333] shadow-md p-6 sm:p-[10mm] flex flex-col text-left">
        <div className="mb-2">
          {/* 1. KOP SURAT RESMI DUAL-LOGO */}
          <header className="mb-3">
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

          {/* 2. JUDUL & TABEL IDENTITAS SISWA POLOS */}
          <div className="mb-3">
            <h2
              className="text-center text-[15.5px] sm:text-[17px] font-bold text-[#1E40AF] leading-tight mb-2.5"
              style={{ fontFamily: SERIF_FONT }}
            >
              {activeTab === "PTN"
                ? "Laporan Pemetaan Seleksi Mandiri PTN 2027"
                : "Laporan Pemetaan Sekolah Kedinasan 2027"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-[10px] text-[#000000]">
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium w-28">Nama Siswa</td>
                    <td className="py-1 px-1 w-2">:</td>
                    <td className="py-1">
                      <input
                        type="text"
                        value={namaSiswaEdit}
                        onChange={(e) =>
                          setNamaSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="NAMA LENGKAP SISWA"
                        aria-label="Nama Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] uppercase"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium">Kelas</td>
                    <td className="py-1 px-1">:</td>
                    <td className="py-1">
                      <input
                        type="text"
                        value={kelasSiswaEdit}
                        onChange={(e) =>
                          setKelasSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="XII-1"
                        aria-label="Kelas Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] uppercase tabular-nums"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium">Jalur Seleksi</td>
                    <td className="py-1 px-1">:</td>
                    <td className="py-1 font-bold text-[#000000]">
                      {activeTab === "PTN"
                        ? `Seleksi Mandiri PTN${normalizedRumpun ? ` (${normalizedRumpun})` : ""}`
                        : "SPMB Sekolah Kedinasan (BKN)"}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium w-40">
                      Tanggal Konsultasi
                    </td>
                    <td className="py-1 px-1 w-2">:</td>
                    <td className="py-1">
                      <input
                        type="text"
                        value={tanggalDisplay}
                        onChange={(e) => setTanggalEdit(e.target.value)}
                        aria-label="Tanggal Konsultasi"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] tabular-nums"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium">
                      {activeTab === "PTN"
                        ? cleanedRank
                          ? "Peringkat Paralel"
                          : "Modal Akademik"
                        : "Rapor Pendukung"}
                    </td>
                    <td className="py-1 px-1">:</td>
                    <td className="py-1 font-bold text-[#000000] tabular-nums">
                      {activeTab === "PTN"
                        ? cleanedRank
                          ? cleanedRank
                          : modalAkademikPTN > 0
                          ? modalAkademikPTN
                          : "-"
                        : nilaiRaporKedinasan > 0
                        ? nilaiRaporKedinasan
                        : "-"}
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1 font-medium whitespace-nowrap">
                      {activeTab === "PTN"
                        ? "Total Skor / Peluang"
                        : "Total Skor SKD"}
                    </td>
                    <td className="py-1 px-1">:</td>
                    <td className="py-1 font-bold text-[#1E40AF] whitespace-nowrap tabular-nums">
                      {activeTab === "PTN"
                        ? modalAkademikPTN > 0
                          ? `${finalScore} poin / ${peluangKelulusan}%`
                          : "-"
                        : `${totalSKD} / 550`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ============================================================ */}
          {/* MODE A: SELEKSI MANDIRI PTN                                  */}
          {/* ============================================================ */}
          {activeTab === "PTN" && (
            <>
              {/* 3. KARTU TARGET MANDIRI */}
              <div className="mb-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#333333] pb-1 mb-2">
                  <h3 className="text-[10.8px] font-bold text-[#1E40AF]">
                    1. Target Pilihan dan Estimasi Peluang Mandiri PTN
                  </h3>
                  <span className="text-[9px] text-[#000000]">
                    Formula internal: 70% modal akademik ditambah poin prestasi,
                    tahfidz, dan portofolio
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="border border-[#333333] bg-white flex flex-col">
                    <div className="px-3 py-1.5 bg-[#EEF2F6] border-b border-[#333333] flex items-center justify-between gap-2">
                      <span className="text-[9.8px] font-bold text-[#1E40AF]">
                        Pilihan 1 - Prioritas Mandiri
                      </span>
                      <span className="text-[9px] font-bold text-[#000000] tabular-nums">
                        Skor {finalScore > 0 ? finalScore : "-"}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="text-[11.5px] font-bold text-[#000000] leading-snug min-h-[16px]">
                        {targetMandiri1 || "Belum diisi"}
                      </div>
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[9px] font-semibold text-[#000000]">
                              Estimasi Peluang
                            </span>
                            <span
                              className="text-[22px] font-bold leading-none tabular-nums"
                              style={{ color: ptnStatus.color }}
                            >
                              {peluangKelulusan > 0
                                ? `${peluangKelulusan}%`
                                : "-"}
                            </span>
                          </div>
                          <span className="text-[9px] font-semibold text-[#000000]">
                            Status:{" "}
                            <strong style={{ color: ptnStatus.color }}>
                              {ptnStatus.label}
                            </strong>
                          </span>
                        </div>
                        <div className="w-full h-[6px] bg-[#D1D5DB] overflow-hidden mt-1">
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.max(0, Math.min(100, peluangKelulusan))}%`,
                              backgroundColor: ptnStatus.bar,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#333333] bg-white flex flex-col">
                    <div className="px-3 py-1.5 bg-[#EEF2F6] border-b border-[#333333] flex items-center justify-between gap-2">
                      <span className="text-[9.8px] font-bold text-[#1E40AF]">
                        Pilihan 2 - Alternatif Cadangan
                      </span>
                      <span className="text-[9px] font-bold text-[#000000]">
                        {targetMandiri2 ? "Tercatat" : "-"}
                      </span>
                    </div>
                    <div className="p-3 flex flex-col justify-between flex-1 space-y-2">
                      <div className="text-[11.5px] font-bold text-[#000000] leading-snug">
                        {targetMandiri2 || "Belum diisi"}
                      </div>
                      <table className="w-full text-[9.2px] border-collapse text-[#000000]">
                        <tbody className="divide-y divide-[#9CA3AF]">
                          <tr>
                            <td className="py-1 font-medium">Peran Strategi</td>
                            <td className="py-1 text-right font-bold">
                              {targetMandiri2 ? "Mitigasi cadangan" : "-"}
                            </td>
                          </tr>
                          <tr>
                            <td className="pt-1 font-medium">Total Bonus</td>
                            <td className="pt-1 text-right font-bold text-[#1E40AF] tabular-nums">
                              +{totalBonus} poin
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. GRAFIK KOMPOSISI SKOR & TABEL RINCIAN */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 mb-3 items-stretch">
                <div className="sm:col-span-6 flex flex-col">
                  <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1.5">
                    2. Komposisi Modal Seleksi Mandiri
                  </h3>
                  <MandiriComponentsBarSVG
                    baseScore={baseScore}
                    bobotPrestasi={bobotPrestasi}
                    bobotTahfidz={bobotTahfidz}
                    bobotPortofolio={bobotPortofolio}
                    finalScore={finalScore}
                  />
                </div>

                <div className="sm:col-span-6 flex flex-col">
                  <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1.5">
                    3. Rincian Akademik, Prestasi, dan Afirmasi
                  </h3>
                  <table className="w-full text-[9.5px] text-[#000000] border-collapse border border-[#333333] flex-1">
                    <thead>
                      <tr className="bg-[#EEF2F6] border-b border-[#333333]">
                        <th className="px-2.5 py-1.5 text-left font-bold border-r border-[#333333]">
                          Komponen Penilaian
                        </th>
                        <th className="px-2.5 py-1.5 text-right font-bold">
                          Poin
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#333333]">
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium border-r border-[#333333]">
                          Modal Akademik ({modalAkademikPTN > 0 ? modalAkademikPTN : 0} x 70%)
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                          {baseScore}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium border-r border-[#333333]">
                          Sertifikat Juara (OSN / FLS2N / O2SN / Riset)
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                          +{bobotPrestasi}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium border-r border-[#333333]">
                          Tahfidz Al-Qur&apos;an (Afirmasi)
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                          +{bobotTahfidz}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium border-r border-[#333333]">
                          Portofolio Seni / Olahraga
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                          +{bobotPortofolio}
                        </td>
                      </tr>
                      <tr className="bg-[#EEF2F6] font-bold">
                        <td className="px-2.5 py-1.5 border-r border-[#333333]">
                          Total Skor Modal Akhir
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-[#1E40AF] tabular-nums">
                          {finalScore} poin
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5. PERTIMBANGAN PILIHAN */}
              <div className="mb-3">
                <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1.5">
                  Pertimbangan Pilihan
                </h3>
                <div
                  className="pl-3.5 py-0.5 space-y-1.5 text-[9.6px] text-[#000000] leading-[1.5]"
                  style={{ borderLeft: `2.5px solid ${NAVY}` }}
                >
                  {narasiParagraf.map((paragraf, idx) => (
                    <p key={idx}>{paragraf}</p>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ============================================================ */}
          {/* MODE B: SEKOLAH KEDINASAN (BKN)                              */}
          {/* ============================================================ */}
          {activeTab === "KEDINASAN" && (
            <>
              {/* 3. RINGKASAN INSTANSI & STATUS AMBANG BATAS */}
              <div className="mb-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#333333] pb-1 mb-2">
                  <h3 className="text-[10.8px] font-bold text-[#1E40AF]">
                    1. Instansi Target dan Status Ambang Batas SKD
                  </h3>
                  <span className="text-[9px] text-[#000000]">
                    Aturan gugur mutlak per subtes dan total minimal 311 dari
                    550
                  </span>
                </div>

                <div className="border border-[#333333] bg-white grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-7 p-3 border-b sm:border-b-0 sm:border-r border-[#333333] space-y-1">
                    <div className="text-[9px] font-bold text-[#1E40AF]">
                      Instansi dan Program Studi
                    </div>
                    <div className="text-[12.5px] font-bold text-[#000000] leading-snug">
                      {activeInstansi.nama || "-"}
                    </div>
                    <div className="text-[9.8px] text-[#222222]">
                      {activeInstansi.jurusan || "-"}
                    </div>
                    {activeInstansi.syaratTambahan && (
                      <div className="text-[8.8px] text-[#222222] pt-0.5 leading-snug">
                        <strong>Syarat tambahan:</strong>{" "}
                        {activeInstansi.syaratTambahan}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-5 p-3 bg-[#F6F7F9] flex flex-col justify-between gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[9px] font-semibold text-[#000000]">
                        Total Skor SKD
                      </span>
                      <span className="text-[20px] font-bold text-[#1E40AF] leading-none tabular-nums">
                        {totalSKD} / 550
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[9.2px]">
                      <span className="font-medium text-[#000000]">Status</span>
                      <strong
                        className="text-right"
                        style={{ color: skdStatus.color }}
                      >
                        {skdStatus.label}
                      </strong>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9px] text-[#000000]">
                        <span>Estimasi Peluang Tahap 1</span>
                        <strong
                          className="tabular-nums"
                          style={{ color: skdStatus.color }}
                        >
                          {totalSKD > 0 ? `${peluangLolosTahap1}%` : "-"}
                        </strong>
                      </div>
                      <div className="w-full h-[6px] bg-[#D1D5DB] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${totalSKD > 0 ? Math.max(0, Math.min(100, peluangLolosTahap1)) : 0}%`,
                            backgroundColor: skdStatus.bar,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. TABEL RINCIAN SUBTES SKD CAT BKN */}
              <div className="mb-3">
                <h3 className="text-[10.5px] font-bold text-[#1E40AF] mb-1">
                  2. Rincian Komponen Tes SKD CAT BKN (110 Butir Soal)
                </h3>
                <table className="w-full text-[9.5px] text-[#000000] border-collapse border border-[#333333]">
                  <thead>
                    <tr className="bg-[#EEF2F6] border-b border-[#333333]">
                      <th className="px-2.5 py-1.5 text-left font-bold border-r border-[#333333]">
                        Komponen Tes
                      </th>
                      <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                        Ambang Batas
                      </th>
                      <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                        Skor Maks
                      </th>
                      <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                        Skor Siswa
                      </th>
                      <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                        Selisih
                      </th>
                      <th className="px-2.5 py-1.5 text-center font-bold">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#333333]">
                    {[
                      {
                        label: "Tes Wawasan Kebangsaan (TWK)",
                        pg: 65,
                        max: 150,
                        score: skorTWK,
                        pass: passTWK,
                      },
                      {
                        label: "Tes Inteligensia Umum (TIU)",
                        pg: 80,
                        max: 175,
                        score: skorTIU,
                        pass: passTIU,
                      },
                      {
                        label: "Tes Karakteristik Pribadi (TKP)",
                        pg: 166,
                        max: 225,
                        score: skorTKP,
                        pass: passTKP,
                      },
                    ].map((row) => {
                      const diff = row.score - row.pg;
                      return (
                        <tr key={row.label}>
                          <td className="px-2.5 py-[4.5px] font-semibold border-r border-[#333333]">
                            {row.label}
                          </td>
                          <td className="px-2 py-[4.5px] text-center tabular-nums border-r border-[#333333]">
                            {row.pg}
                          </td>
                          <td className="px-2 py-[4.5px] text-center tabular-nums border-r border-[#333333]">
                            {row.max}
                          </td>
                          <td className="px-2 py-[4.5px] text-center font-bold tabular-nums border-r border-[#333333]">
                            {totalSKD > 0 ? row.score : "-"}
                          </td>
                          <td
                            className="px-2 py-[4.5px] text-center font-bold tabular-nums border-r border-[#333333]"
                            style={{
                              color:
                                totalSKD === 0
                                  ? BLACK
                                  : diff >= 0
                                  ? "#0F5132"
                                  : "#842029",
                            }}
                          >
                            {totalSKD > 0 ? formatSigned(diff) : "-"}
                          </td>
                          <td
                            className="px-2.5 py-[4.5px] text-center font-bold"
                            style={{
                              color:
                                totalSKD === 0
                                  ? BLACK
                                  : row.pass
                                  ? "#0F5132"
                                  : "#842029",
                            }}
                          >
                            {totalSKD === 0
                              ? "Belum Diisi"
                              : row.pass
                              ? "Memenuhi"
                              : "Kurang"}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#EEF2F6] font-bold">
                      <td className="px-2.5 py-[5px] border-r border-[#333333]">
                        Total Keseluruhan SKD
                      </td>
                      <td className="px-2 py-[5px] text-center tabular-nums border-r border-[#333333]">
                        311
                      </td>
                      <td className="px-2 py-[5px] text-center tabular-nums border-r border-[#333333]">
                        550
                      </td>
                      <td className="px-2 py-[5px] text-center text-[#1E40AF] tabular-nums border-r border-[#333333]">
                        {totalSKD > 0 ? totalSKD : "-"}
                      </td>
                      <td
                        className="px-2 py-[5px] text-center tabular-nums border-r border-[#333333]"
                        style={{
                          color:
                            totalSKD === 0
                              ? BLACK
                              : totalSKD - 311 >= 0
                              ? "#0F5132"
                              : "#842029",
                        }}
                      >
                        {totalSKD > 0 ? formatSigned(totalSKD - 311) : "-"}
                      </td>
                      <td
                        className="px-2.5 py-[5px] text-center"
                        style={{ color: skdStatus.color }}
                      >
                        {totalSKD === 0
                          ? "Belum Diisi"
                          : isLulusPassingGrade
                          ? "Lulus PG"
                          : "Belum Lulus PG"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 5. GRAFIK SKOR VS AMBANG & PERTIMBANGAN PILIHAN (SEJAJAR) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 mb-3 items-stretch">
                <div className="sm:col-span-6 flex flex-col">
                  <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1.5">
                    3. Skor Siswa vs Ambang Batas
                  </h3>
                  <SKDVsThresholdSVG
                    skorTWK={skorTWK}
                    skorTIU={skorTIU}
                    skorTKP={skorTKP}
                  />
                </div>

                <div className="sm:col-span-6 flex flex-col">
                  <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1.5">
                    Pertimbangan Pilihan
                  </h3>
                  <div
                    className="flex-1 flex flex-col justify-center pl-3.5 py-0.5 space-y-2 text-[9.5px] text-[#000000] leading-[1.52]"
                    style={{ borderLeft: `2.5px solid ${NAVY}` }}
                  >
                    {narasiParagraf.map((paragraf, idx) => (
                      <p key={idx}>{paragraf}</p>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 6. CATATAN PEMBIMBING BK */}
          <div
            className="px-3 py-1.5 mb-2.5 space-y-0.5 text-[9.5px] text-[#000000]"
            style={{ borderLeft: `2.5px solid ${NAVY}` }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-[#1E40AF] text-[9.8px]">
                Catatan Pembimbing BK
              </span>
              {activeTab === "KEDINASAN" && totalSKD > 0 && (
                <span className="text-[8.8px] text-[#000000]">
                  Predikat:{" "}
                  <strong>
                    {data.skdAnalytics?.predikatKompetisi || skdStatus.label}
                  </strong>
                </span>
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={2}
              value={catatanEdit}
              onChange={(e) => setCatatanEdit(e.target.value)}
              placeholder="Tuliskan catatan konseling dan arahan persiapan siswa..."
              className="w-full border-0 bg-transparent outline-none resize-none overflow-hidden hover:bg-slate-50 focus:bg-blue-50/50 text-[9.4px] leading-[1.4] text-[#000000] print:hidden"
            />
            <p className="hidden print:block text-[9.4px] leading-[1.4] text-[#000000] whitespace-pre-line">
              {catatanEdit || defaultCatatanAktif}
            </p>
          </div>

          {/* 7. KOTAK CATATAN PEMETAAN */}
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
            <p className="text-[9px] leading-[1.4] text-[#000000]">
              Perhitungan modal akademik, konversi prestasi, tahfidz,
              portofolio, maupun simulasi kedinasan pada laporan ini adalah
              acuan pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta untuk
              pendampingan siswa. Angka tersebut bukan aturan resmi panitia PTN
              atau instansi kedinasan maupun jaminan kelulusan.
            </p>
          </div>

          {/* 8. PENGESAHAN (TANGGAL RATA KANAN, BLOK TTD RATA TENGAH DI KANAN) */}
          <div className="signature-block break-inside-avoid text-[#000000]">
            <div className="w-full text-right text-[9.8px] leading-snug mb-1">
              <span>Jakarta, </span>
              <div className="inline-grid items-center justify-items-end align-baseline">
                <span
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 whitespace-pre text-[9.8px]"
                >
                  {tanggalDisplay || " "}
                </span>
                <input
                  type="text"
                  value={tanggalDisplay}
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

        {/* 9. FOOTER HALAMAN 1 */}
        <ReportFooter />
      </section>
    </div>
  );
}
