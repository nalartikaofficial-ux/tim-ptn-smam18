"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Printer, ArrowLeft, CheckCircle2 } from "lucide-react";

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
}

const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

export default function LaporanResmiMandiriPage() {
  const router = useRouter();
  const [data, setData] = useState<MandiriReportData | null>(null);

  // State yang bisa diedit langsung sebelum dicetak ke PDF
  const [namaSiswaEdit, setNamaSiswaEdit] = useState("");
  const [kelasSiswaEdit, setKelasSiswaEdit] = useState("");
  const [namaKonselorEdit, setNamaKonselorEdit] = useState(
    "Fadhillah Umar, S.Pd."
  );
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
      } catch {
        setData(null);
      }
    }
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans text-slate-700">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-3 max-w-sm w-full">
          <p className="text-xs font-bold text-slate-600">
            Data lembar rekomendasi Mandiri &amp; Kedinasan belum tersedia.
            Silakan lengkapi input terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/mandiri")}
            className="px-4 py-2 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Kembali ke Input Mandiri
          </button>
        </div>
      </div>
    );
  }

  const activeTab = data.activeTab === "KEDINASAN" ? "KEDINASAN" : "PTN";
  const tanggal =
    data.tanggal ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // Data PTN dengan guard aman
  const modalAkademikPTN = safeNumber(data.modalAkademikPTN);
  const targetMandiri1 = (data.targetMandiri1 || "").trim();
  const targetMandiri2 = (data.targetMandiri2 || "").trim();
  const bobotPrestasi = safeNumber(data.bobotPrestasi);
  const bobotTahfidz = safeNumber(data.bobotTahfidz);
  const bobotPortofolio = safeNumber(data.bobotPortofolio);
  const ptnAnalytics = data.ptnAnalytics || {};
  const finalScore = safeNumber(ptnAnalytics.finalScore);
  const totalBonus = safeNumber(ptnAnalytics.totalBonus);
  const peluangKelulusan = safeNumber(ptnAnalytics.peluangKelulusan);

  // Data Kedinasan dengan guard aman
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

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 font-sans text-slate-800">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              body { background: white !important; padding: 0 !important; margin: 0 !important; }
              .no-print { display: none !important; }
              .print-card { box-shadow: none !important; border: none !important; width: 100% !important; max-width: 100% !important; padding: 0 !important; border-radius: 0 !important; }
              .signature-block { break-inside: avoid !important; page-break-inside: avoid !important; }
              @page { size: A4 portrait; margin: 8mm; }
              input, textarea { border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; padding: 0 !important; }
            }
          `,
        }}
      />

      {/* ACTION BAR ATAS */}
      <div className="max-w-4xl mx-auto mb-4 bg-white rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/mandiri")}
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Nilai</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            Nama, NBM &amp; Tanda Tangan dapat diedit langsung sebelum cetak
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Dokumen Rekomendasi (PDF)</span>
          </button>
        </div>
      </div>

      {/* LEMBAR CETAK RESMI A4 */}
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-6 print-card text-left">
        {/* KOP SURAT FORMAL RESMI DUAL-LOGO SIMETRIS */}
        <div className="flex items-center justify-between gap-3 sm:gap-4 border-b-2 border-slate-900 pb-4 text-center">
          <img
            src="/logo.png"
            alt="Logo SMA Muhammadiyah 18 Jakarta"
            className="w-16 h-16 sm:w-20 sm:h-20 print:w-[72px] print:h-[72px] object-contain shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="text-[9.5px] sm:text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              MAJELIS PENDIDIKAN DASAR DAN MENENGAH DAN PENDIDIKAN NONFORMAL
            </div>
            <div className="text-[9.5px] sm:text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              PIMPINAN CABANG MUHAMMADIYAH KEBAYORAN LAMA
            </div>
            <h1 className="text-base sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
              SMA MUHAMMADIYAH 18 JAKARTA
            </h1>
            <div className="text-[10px] sm:text-[10.5px] font-bold font-mono text-indigo-900 uppercase">
              TIM PTN &mdash; SCHOOL OF CHAMPION
            </div>
            <p className="text-[9.5px] sm:text-[10px] text-slate-600">
              Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan
            </p>
          </div>
          <img
            src="/logo-tim-ptn.png"
            alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
            className="w-16 h-16 sm:w-20 sm:h-20 print:w-[72px] print:h-[72px] object-contain rounded-full shrink-0"
          />
        </div>

        {/* IDENTITAS SISWA & STATUS KELAYAKAN (EDITABLE & FULL KAPITAL) */}
        <div
          className="p-4 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs"
          style={{ backgroundColor: "#1e3a8a" }}
        >
          <div className="space-y-1 w-full sm:w-auto">
            <div className="font-mono text-[10px] text-blue-200 font-bold uppercase">
              {activeTab === "PTN"
                ? "LEMBAR PEMETAAN SELEKSI MANDIRI PTN 2026"
                : "LEMBAR PREDIKSI SPMB SEKOLAH KEDINASAN (BKN)"}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[11px] text-blue-200 uppercase shrink-0">
                NAMA:
              </span>
              <input
                type="text"
                value={namaSiswaEdit}
                onChange={(e) => setNamaSiswaEdit(e.target.value.toUpperCase())}
                placeholder="NAMA LENGKAP SISWA"
                className="font-black text-base uppercase tracking-wide bg-transparent text-white placeholder:text-blue-200/60 border-b border-blue-400 focus:outline-none focus:border-amber-400 w-full sm:w-80"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-blue-100 font-mono">
              <span className="text-blue-200">KELAS:</span>
              <input
                type="text"
                value={kelasSiswaEdit}
                onChange={(e) =>
                  setKelasSiswaEdit(e.target.value.toUpperCase())
                }
                placeholder="XII-1"
                className="font-bold uppercase tracking-wide bg-transparent text-blue-100 placeholder:text-blue-200/60 border-b border-blue-400 focus:outline-none w-24"
              />
              <span>&bull; ANGKATAN 2026/2027 &bull; TIM PTN SMAM 18</span>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] text-blue-200 font-mono block uppercase">
              TANGGAL PENILAIAN
            </span>
            <span className="font-mono font-bold text-xs">{tanggal}</span>
          </div>
        </div>

        {/* ========================================= */}
        {/* KONTEN RAPOR MODE A: MANDIRI PTN */}
        {/* ========================================= */}
        {activeTab === "PTN" && (
          <div className="space-y-5">
            {/* Banner Skor Akhir */}
            <div
              className="p-5 rounded-2xl text-white text-center space-y-1 shadow-xs"
              style={{ backgroundColor: "#312e81" }}
            >
              <div className="text-[11px] font-mono font-bold text-indigo-200 uppercase tracking-wider">
                TOTAL NILAI MODAL SELEKSI MANDIRI (TERMASUK PRESTASI &amp;
                TAHFIDZ)
              </div>
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-white my-1">
                {finalScore} Poin
              </div>
              <div className="text-[10.5px] text-indigo-200 font-mono">
                Modal Akademik: {modalAkademikPTN} (70%) &bull; Bonus Prestasi
                &amp; Afirmasi: +{totalBonus} Poin
              </div>
            </div>

            {/* Target Pilihan Mandiri */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                  PILIHAN 1 MANDIRI PTN:
                </span>
                <div className="text-sm font-black text-slate-900">
                  {targetMandiri1 || "Belum diisi"}
                </div>
                <div className="pt-2 flex items-baseline justify-between border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-600">
                    Estimasi Peluang:
                  </span>
                  <span className="text-xl font-black text-emerald-700 font-mono">
                    {peluangKelulusan > 0 ? `${peluangKelulusan}%` : "-"}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                  PILIHAN 2 (ALTERNATIF):
                </span>
                <div className="text-sm font-black text-slate-900">
                  {targetMandiri2 || "Belum diisi"}
                </div>
                <div className="pt-2 flex items-baseline justify-between border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-600">
                    Status Cadangan:
                  </span>
                  <span className="text-xs font-bold text-blue-900 font-mono">
                    {targetMandiri2 ? "Mitigasi Siap" : "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* Rincian Bobot Portofolio */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <span className="font-bold uppercase font-mono text-slate-800 block">
                Rincian Portofolio &amp; Afirmasi Keagamaan Siswa:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-slate-600">
                <div>
                  <span className="text-slate-500 block text-[9.5px]">
                    Sertifikat Juara:
                  </span>
                  <strong className="text-slate-900">
                    +{bobotPrestasi} Poin
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9.5px]">
                    Tahfidz Qur&apos;an (&ge; 3 Juz):
                  </span>
                  <strong className="text-emerald-700">
                    +{bobotTahfidz} Poin
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9.5px]">
                    Portofolio Seni/Fisik:
                  </span>
                  <strong className="text-slate-900">
                    +{bobotPortofolio} Poin
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================= */}
        {/* KONTEN RAPOR MODE B: SEKOLAH KEDINASAN    */}
        {/* ========================================= */}
        {activeTab === "KEDINASAN" && (
          <div className="space-y-5">
            {/* Banner SKD Total */}
            <div
              className="p-5 rounded-2xl text-white text-center space-y-1 shadow-xs"
              style={{
                backgroundColor:
                  totalSKD === 0
                    ? "#334155"
                    : isLulusPassingGrade
                    ? "#065f46"
                    : "#881337",
              }}
            >
              <div className="text-[11px] font-mono font-bold text-white/80 uppercase tracking-wider">
                AKUMULASI SKOR SKD CAT BKN (110 SOAL)
              </div>
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-white my-1">
                {totalSKD} / 550
              </div>
              <div className="text-[10.5px] text-white/90 font-mono">
                Status:{" "}
                {totalSKD === 0
                  ? "BELUM MELAKUKAN SIMULASI SKD"
                  : isLulusPassingGrade
                  ? "MEMENUHI AMBANG BATAS RESMI (P/L)"
                  : "TIDAK MEMENUHI PASSING GRADE (GUGUR)"}
              </div>
            </div>

            {/* Target Instansi */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                  INSTANSI TARGET
                </span>
                <span className="text-sm font-black text-slate-900">
                  {activeInstansi.nama || "-"}
                </span>
                <span className="text-xs text-slate-600 block">
                  {activeInstansi.jurusan || "-"}
                  {nilaiRaporKedinasan > 0
                    ? ` • Rapor Pendukung: ${nilaiRaporKedinasan}`
                    : ""}
                </span>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                  PELUANG TAHAP 1
                </span>
                <span className="text-xl font-black font-mono text-blue-900">
                  {totalSKD > 0 ? `${peluangLolosTahap1}%` : "-"}
                </span>
              </div>
            </div>

            {/* Tabel Subtes SKD CAT BKN */}
            <div className="border border-slate-200 rounded-2xl overflow-x-auto text-xs">
              <table className="w-full min-w-[460px] text-left">
                <thead className="bg-slate-100 font-mono text-[10px] text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-3">KOMPONEN TES SKD CAT</th>
                    <th className="p-3 text-center">PASSING GRADE</th>
                    <th className="p-3 text-center">NILAI SISWA</th>
                    <th className="p-3 text-center">STATUS KELULUSAN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  <tr>
                    <td className="p-3 font-bold text-slate-800">
                      Tes Wawasan Kebangsaan (TWK)
                    </td>
                    <td className="p-3 text-center font-mono">65</td>
                    <td className="p-3 text-center font-mono font-bold">
                      {skorTWK}
                    </td>
                    <td className="p-3 text-center font-mono text-[11px]">
                      {totalSKD === 0 ? (
                        <span className="text-slate-500">Belum Diisi</span>
                      ) : passTWK ? (
                        <span className="text-emerald-700 font-bold">
                          Lolos (&ge; 65)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold">
                          Gugur (&lt; 65)
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-800">
                      Tes Inteligensia Umum (TIU)
                    </td>
                    <td className="p-3 text-center font-mono">80</td>
                    <td className="p-3 text-center font-mono font-bold">
                      {skorTIU}
                    </td>
                    <td className="p-3 text-center font-mono text-[11px]">
                      {totalSKD === 0 ? (
                        <span className="text-slate-500">Belum Diisi</span>
                      ) : passTIU ? (
                        <span className="text-emerald-700 font-bold">
                          Lolos (&ge; 80)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold">
                          Gugur (&lt; 80)
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-800">
                      Tes Karakteristik Pribadi (TKP)
                    </td>
                    <td className="p-3 text-center font-mono">166</td>
                    <td className="p-3 text-center font-mono font-bold">
                      {skorTKP}
                    </td>
                    <td className="p-3 text-center font-mono text-[11px]">
                      {totalSKD === 0 ? (
                        <span className="text-slate-500">Belum Diisi</span>
                      ) : passTKP ? (
                        <span className="text-emerald-700 font-bold">
                          Lolos (&ge; 166)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold">
                          Gugur (&lt; 166)
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATATAN RESMI */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 text-slate-800">
          <div className="font-bold uppercase font-mono text-slate-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              KLAUSUL AKADEMIK TIM PTN &amp; KONSELING KEDINASAN SMAM 18 JAKARTA
            </span>
          </div>
          <p className="leading-relaxed italic">
            &quot;Hasil evaluasi ini merupakan instrumen pengambilan keputusan
            rasionalisasi jalur mandiri dan SPMB BKN. Persiapkan kesiapan fisik,
            tes kesehatan, dan kelengkapan portofolio asli sebelum pembukaan
            pendaftaran resmi.&quot;
          </p>
        </div>

        {/* TANDA TANGAN FORMAL 3 KOLOM RESMI (LANGSUNG BISA DIEDIT) */}
        <div className="signature-block break-inside-avoid pt-6 pb-2 grid grid-cols-3 gap-4 text-center text-xs font-serif text-slate-800 border-t border-slate-200">
          {/* Kolom 1: Siswa */}
          <div className="flex flex-col justify-between h-44">
            <div>
              <p className="text-[11px]">Jakarta, {tanggal}</p>
              <p className="font-bold text-[11.5px]">Siswa Peserta Asesmen</p>
            </div>
            <div className="space-y-0.5">
              <input
                type="text"
                value={namaSiswaEdit}
                onChange={(e) => setNamaSiswaEdit(e.target.value.toUpperCase())}
                placeholder="NAMA SISWA"
                className="font-bold underline text-center w-full uppercase bg-transparent border-b border-dashed border-slate-300 focus:outline-none"
              />
              <p className="text-[10px] font-mono text-slate-600">
                Kelas: {kelasSiswaEdit || "-"}
              </p>
            </div>
          </div>

          {/* Kolom 2: TIM PTN */}
          <div className="flex flex-col justify-between h-44">
            <div>
              <p className="text-[11px]">Konselor Pendamping,</p>
              <p className="font-bold text-[11.5px] uppercase">
                TIM PTN SMAM 18 Jakarta
              </p>
            </div>
            <div className="space-y-0.5">
              <input
                type="text"
                value={namaKonselorEdit}
                onChange={(e) => setNamaKonselorEdit(e.target.value)}
                className="font-bold underline text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none"
              />
              <p className="text-[10px] font-mono text-slate-600">
                Koordinator Bimbingan PTN
              </p>
            </div>
          </div>

          {/* Kolom 3: Kepala Sekolah */}
          <div className="flex flex-col justify-between h-44">
            <div>
              <p className="text-[11px]">Mengetahui,</p>
              <p className="font-bold text-[11.5px] uppercase">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>
            </div>
            <div className="space-y-0.5">
              <input
                type="text"
                value={namaKepsekEdit}
                onChange={(e) => setNamaKepsekEdit(e.target.value)}
                className="font-bold underline text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none"
              />
              <input
                type="text"
                value={nbmKepsekEdit}
                onChange={(e) => setNbmKepsekEdit(e.target.value)}
                aria-label="NBM atau Keterangan Kepala Sekolah"
                className="text-[10px] font-mono text-slate-600 text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
