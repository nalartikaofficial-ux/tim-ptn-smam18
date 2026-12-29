"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Printer, ArrowLeft, Target, AlertTriangle } from "lucide-react";

interface ProdiReport {
  kampus?: string;
  prodi?: string;
  jenjang?: string;
  dayaTampung?: number;
  keketatan?: number;
  passingGrade?: number;
}

interface SubtesMetric {
  label?: string;
  score?: number;
}

interface SNBTAnalytics {
  avgTO1?: number;
  avgTO2?: number;
  avgTO3?: number;
  weightedScore?: number;
  deltaTotal?: number;
  velocity?: number;
  bottleneck?: SubtesMetric;
  strongest?: SubtesMetric;
  peluang1?: number;
  peluang2?: number;
}

interface SNBTReportData {
  namaSiswa?: string;
  kelasSiswa?: string;
  tanggal?: string;
  target1?: ProdiReport | null;
  target2?: ProdiReport | null;
  subtesScores?: Record<string, number[]>;
  analytics?: SNBTAnalytics | null;
}

const SUBTES_LABELS: Record<string, string> = {
  pu: "Penalaran Umum (PU)",
  pk: "Pengetahuan Kuantitatif (PK)",
  pm: "Penalaran Matematika (PM)",
  pbm: "Pemahaman Bacaan & Menulis (PBM)",
  ppu: "Pengetahuan & Pemahaman Umum (PPU)",
  indo: "Literasi Bahasa Indonesia",
  ing: "Literasi Bahasa Inggris",
};

const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

export default function LaporanResmiMultiTOPage() {
  const router = useRouter();
  const [data, setData] = useState<SNBTReportData | null>(null);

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
    const raw = localStorage.getItem("m18_snbt_report_data");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as SNBTReportData;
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
            Data rapor evaluasi SNBT belum tersedia. Silakan lengkapi input
            terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbt")}
            className="px-4 py-2 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Kembali ke Input SNBT
          </button>
        </div>
      </div>
    );
  }

  const tanggal =
    data.tanggal ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const target1 = data.target1 || null;
  const target2 = data.target2 || null;
  const subtesScores = data.subtesScores || {};
  const subtesEntries = Object.entries(subtesScores);
  const analytics = data.analytics || {};

  const weightedScore = safeNumber(analytics.weightedScore);
  const deltaTotal = safeNumber(analytics.deltaTotal);
  const peluang1 = safeNumber(analytics.peluang1);
  const peluang2 = safeNumber(analytics.peluang2);
  const strongestLabel = analytics.strongest?.label || "-";
  const strongestScore = safeNumber(analytics.strongest?.score);
  const bottleneckLabel = analytics.bottleneck?.label || "-";
  const bottleneckScore = safeNumber(analytics.bottleneck?.score);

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
          onClick={() => router.push("/snbt")}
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
            <span>Cetak Dokumen Rapor (PDF)</span>
          </button>
        </div>
      </div>

      {/* LEMBAR RAPOR RESMI A4 */}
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
            <div className="text-[10px] sm:text-[10.5px] font-bold font-mono text-blue-900 uppercase">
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

        {/* IDENTITAS SISWA (EDITABLE & FULL KAPITAL) */}
        <div
          className="p-4 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs"
          style={{ backgroundColor: "#1e3a8a" }}
        >
          <div className="space-y-1 w-full sm:w-auto">
            <div className="font-mono text-[10px] text-blue-200 font-bold uppercase">
              LEMBAR EVALUASI &amp; PROYEKSI MULTI-TRY OUT SNBT
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[11px] text-blue-200 uppercase shrink-0">
                NAMA:
              </span>
              <input
                type="text"
                value={namaSiswaEdit}
                onChange={(e) => setNamaSiswaEdit(e.target.value.toUpperCase())}
                placeholder="NAMA SISWA LENGKAP"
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
              TANGGAL KONSULTASI
            </span>
            <span className="font-mono font-bold text-xs">{tanggal}</span>
          </div>
        </div>

        {/* PROYEKSI NILAI IRT */}
        <div
          className="p-5 rounded-2xl text-white text-center space-y-1 shadow-xs"
          style={{ backgroundColor: "#1c4cb7" }}
        >
          <div className="text-[11px] font-mono font-bold text-blue-100 uppercase tracking-wider">
            SKOR PROYEKSI UTBK HARI-H (WEIGHTED MOVING AVERAGE)
          </div>
          <div className="text-4xl sm:text-5xl font-black tracking-tight text-white my-1">
            {weightedScore}
          </div>
          <div className="text-[10.5px] text-blue-100 font-mono">
            Kombinasi Bobot: 50% TO 3 (Terakhir) + 30% TO 2 (Mid) + 20% TO 1
            (Awal) &bull; Skala Baku IRT
          </div>
        </div>

        {/* TARGET KAMPUS & PELUANG */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 font-mono uppercase">
            <Target className="w-4 h-4 text-blue-700" />
            <span>PILIHAN PROGRAM STUDI &amp; STATUS KELULUSAN TARGET</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Pilihan 1 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="text-[10px] font-mono font-bold text-slate-500 uppercase">
                PILIHAN 1 (UTAMA):
              </div>
              {target1 ? (
                <>
                  <div className="text-sm font-black text-slate-900 leading-tight">
                    [{target1.jenjang || "S1"}] {target1.prodi || "-"}
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    {target1.kampus || "-"}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono font-bold border-t border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Daya Tampung:
                      </span>
                      <span className="text-slate-800">
                        {safeNumber(target1.dayaTampung)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Keketatan:
                      </span>
                      <span className="text-rose-600">
                        {safeNumber(target1.keketatan)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Passing Grade:
                      </span>
                      <span className="text-emerald-700">
                        &ge; {safeNumber(target1.passingGrade)}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-500 italic py-3">
                  Program studi pilihan 1 belum dipilih.
                </p>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Peluang Kelulusan:
                </span>
                <span
                  className={`text-lg font-black font-mono ${
                    peluang1 >= 65
                      ? "text-emerald-700"
                      : peluang1 >= 50
                      ? "text-amber-700"
                      : peluang1 > 0
                      ? "text-rose-600"
                      : "text-slate-400"
                  }`}
                >
                  {target1 && peluang1 > 0 ? `${peluang1}%` : "-"}
                </span>
              </div>
            </div>

            {/* Pilihan 2 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="text-[10px] font-mono font-bold text-slate-500 uppercase">
                PILIHAN 2 (CADANGAN):
              </div>
              {target2 ? (
                <>
                  <div className="text-sm font-black text-slate-900 leading-tight">
                    [{target2.jenjang || "S1"}] {target2.prodi || "-"}
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    {target2.kampus || "-"}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono font-bold border-t border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Daya Tampung:
                      </span>
                      <span className="text-slate-800">
                        {safeNumber(target2.dayaTampung)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Keketatan:
                      </span>
                      <span className="text-rose-600">
                        {safeNumber(target2.keketatan)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        Passing Grade:
                      </span>
                      <span className="text-emerald-700">
                        &ge; {safeNumber(target2.passingGrade)}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-500 italic py-3">
                  Program studi pilihan 2 belum dipilih.
                </p>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Peluang Kelulusan:
                </span>
                <span
                  className={`text-lg font-black font-mono ${
                    peluang2 >= 65
                      ? "text-emerald-700"
                      : peluang2 >= 50
                      ? "text-amber-700"
                      : peluang2 > 0
                      ? "text-rose-600"
                      : "text-slate-400"
                  }`}
                >
                  {target2 && peluang2 > 0 ? `${peluang2}%` : "-"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* TABEL PROGRES 7 SUBTES */}
        <div className="space-y-1">
          <div
            className="p-2.5 rounded-t-xl text-white flex flex-wrap items-center justify-between gap-2 text-xs font-bold font-mono"
            style={{ backgroundColor: "#1e3a8a" }}
          >
            <span>REKAPITULASI CAPAIAN 7 SUBTES (SKOR 0 - 1000)</span>
            <span>
              Delta: {deltaTotal >= 0 ? `+${deltaTotal}` : deltaTotal} Poin
            </span>
          </div>
          <div className="border border-slate-200 rounded-b-xl overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-mono font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="p-2.5">SUBTES UTBK</th>
                  <th className="p-2.5 text-center">TO 1 (AWAL)</th>
                  <th className="p-2.5 text-center">TO 2 (MID)</th>
                  <th className="p-2.5 text-center bg-blue-50 text-blue-900 font-black">
                    TO 3 (AKHIR)
                  </th>
                  <th className="p-2.5 text-center">DELTA &amp; TREN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {subtesEntries.length > 0 ? (
                  subtesEntries.map(([k, rawVals]) => {
                    const vals = Array.isArray(rawVals) ? rawVals : [0, 0, 0];
                    const v1 = safeNumber(vals[0]);
                    const v2 = safeNumber(vals[1]);
                    const v3 = safeNumber(vals[2]);
                    const d = v3 - v1;
                    const isUp = d >= 0;

                    return (
                      <tr key={k} className="hover:bg-slate-50/50">
                        <td className="p-2.5 font-bold text-slate-900">
                          {SUBTES_LABELS[k] || k}
                        </td>
                        <td className="p-2.5 text-center font-mono">{v1}</td>
                        <td className="p-2.5 text-center font-mono">{v2}</td>
                        <td className="p-2.5 text-center font-mono font-bold text-blue-950 bg-blue-50/30">
                          {v3}
                        </td>
                        <td className="p-2.5 text-center font-mono text-[10.5px]">
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              isUp
                                ? "text-emerald-700 bg-emerald-50"
                                : "text-rose-700 bg-rose-50"
                            }`}
                          >
                            {isUp ? `+${d}` : d}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-4 text-center text-slate-500 italic"
                    >
                      Belum ada data skor subtes Try Out yang dimasukkan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CATATAN DIAGNOSTIK & REKOMENDASI */}
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs space-y-1.5 text-slate-800">
          <div className="font-bold uppercase font-mono text-amber-950 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              DIAGNOSTIK AKADEMIK &amp; REKOMENDASI BELAJAR (TIM PTN SMAM 18)
            </span>
          </div>
          {strongestLabel !== "-" || bottleneckLabel !== "-" ? (
            <p className="leading-relaxed">
              Siswa memiliki modal unggul pada subtes <b>{strongestLabel}</b>{" "}
              (Skor: {strongestScore}). Namun, faktor penahan (
              <i>bottleneck</i>) berada pada subtes <b>{bottleneckLabel}</b>{" "}
              (Skor: {bottleneckScore}).
            </p>
          ) : (
            <p className="leading-relaxed italic text-slate-600">
              Data skor Try Out 3 belum diisi sehingga identifikasi subtes
              terkuat dan faktor penahan (<i>bottleneck</i>) belum dapat
              dihitung.
            </p>
          )}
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
