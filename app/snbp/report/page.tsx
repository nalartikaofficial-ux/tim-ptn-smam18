"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Printer,
  ArrowLeft,
  Target,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface ProdiReport {
  kampus?: string;
  prodi?: string;
  jenjang?: string;
  dayaTampung?: number;
  peminat?: number;
  keketatan?: number;
  passingGrade?: number;
}

interface MapelItem {
  id: string;
  name: string;
}

interface TargetAnalysis {
  p1Id?: string;
  p1Name?: string;
  avgP1?: number;
  p2Id?: string;
  p2Name?: string;
  avgP2?: number;
  avgPendukung?: number;
  mapelPendukungIRT?: number;
  kontribusiPendukung?: number;
  kontribusiTKA?: number;
  modalSNBP?: number;
  itk?: number;
  klaster?: string;
  peluang?: number;
  isLengkap?: boolean;
  trenLabel?: "Naik" | "Stabil" | "Turun" | "-";
  trenDelta?: number | null;
}

interface SNBPReportData {
  namaSiswa?: string;
  kelasSiswa?: string;
  rankingParalel?: number | null;
  rumpun?: string;
  tanggal?: string;
  target1?: ProdiReport | null;
  target2?: ProdiReport | null;
  grandAvgRapor?: number;
  indeksEligible?: number;
  raporIRT?: number;
  skorTKA?: number;
  modalAkademikSNBP?: number;
  peluangP1?: number;
  peluangP2?: number;
  mapelPendukungT1?: [string, string];
  mapelPendukungT2?: [string, string];
  analisisT1?: TargetAnalysis | null;
  analisisT2?: TargetAnalysis | null;
  catatanKonseling?: string;
  raporData?: Record<string, number[]>;
  activeMapelList?: MapelItem[];
}

const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const getKlasterFromTarget = (
  target: ProdiReport | null,
  itk: number
): string => {
  if (!target) return "-";
  const daya = safeNumber(target.dayaTampung);
  const peminat = safeNumber(target.peminat);
  if (peminat <= 0 || daya <= 0) return "-";
  if (itk <= 3) return "A1";
  if (itk <= 6) return "A2";
  if (itk <= 10) return "A3";
  if (itk <= 20) return "B";
  if (itk <= 35) return "C";
  return "D";
};

export default function LaporanResmiSNBPPage() {
  const router = useRouter();
  const [data, setData] = useState<SNBPReportData | null>(null);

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
    const raw = localStorage.getItem("m18_snbp_report_data");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as SNBPReportData;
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
            Data lembar keputusan SNBP belum tersedia. Silakan lengkapi input
            terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbp")}
            className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Kembali ke Input SNBP
          </button>
        </div>
      </div>
    );
  }

  const rankingParalel =
    typeof data.rankingParalel === "number" && data.rankingParalel > 0
      ? data.rankingParalel
      : null;
  const rumpun = data.rumpun || "-";
  const tanggal =
    data.tanggal ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const target1 = data.target1 || null;
  const target2 = data.target2 || null;
  const indeksEligible = safeNumber(data.indeksEligible ?? data.grandAvgRapor);
  const skorTKA = safeNumber(data.skorTKA);
  const catatanKonseling = (data.catatanKonseling || "").trim();
  const raporData = data.raporData || {};
  const activeMapelList = Array.isArray(data.activeMapelList)
    ? data.activeMapelList
    : [];

  // Fallback aman untuk data localStorage lama yang belum memiliki analisisT1 / T2
  const normalizeAnalisis = (
    analisis: TargetAnalysis | null | undefined,
    target: ProdiReport | null,
    legacyPeluang: number
  ) => {
    const daya = target ? safeNumber(target.dayaTampung) : 0;
    const peminat = target ? safeNumber(target.peminat) : 0;
    const fallbackITK =
      target && peminat > 0 ? Number(((daya / peminat) * 100).toFixed(2)) : 0;
    const itk = analisis ? safeNumber(analisis.itk) : fallbackITK;
    const klaster =
      analisis?.klaster || getKlasterFromTarget(target, itk);
    const avgP1 = safeNumber(analisis?.avgP1);
    const avgP2 = safeNumber(analisis?.avgP2);
    const mapelPendukungIRT = safeNumber(analisis?.mapelPendukungIRT);
    const kontribusiPendukung = safeNumber(analisis?.kontribusiPendukung);
    const kontribusiTKA = safeNumber(analisis?.kontribusiTKA);
    const modalSNBP = safeNumber(analisis?.modalSNBP);
    const peluang =
      analisis && analisis.peluang !== undefined
        ? safeNumber(analisis.peluang)
        : safeNumber(legacyPeluang);

    return {
      p1Name: analisis?.p1Name || "",
      p2Name: analisis?.p2Name || "",
      avgP1,
      avgP2,
      mapelPendukungIRT,
      kontribusiPendukung,
      kontribusiTKA,
      modalSNBP,
      itk,
      klaster,
      peluang,
      trenLabel: analisis?.trenLabel || "-",
      trenDelta:
        typeof analisis?.trenDelta === "number" &&
        Number.isFinite(analisis.trenDelta)
          ? analisis.trenDelta
          : null,
    };
  };

  const a1 = normalizeAnalisis(data.analisisT1, target1, safeNumber(data.peluangP1));
  const a2 = normalizeAnalisis(data.analisisT2, target2, safeNumber(data.peluangP2));
  const showUrutanWarning =
    Boolean(target1) &&
    Boolean(target2) &&
    a1.itk > 0 &&
    a2.itk > 0 &&
    a2.itk < a1.itk;

  const renderTargetBlock = (
    label: string,
    target: ProdiReport | null,
    a: ReturnType<typeof normalizeAnalisis>
  ) => (
    <div className="p-3.5 print:p-3 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
      <div className="text-[10px] font-mono font-bold text-slate-500 uppercase">
        {label}
      </div>
      {target ? (
        <>
          <div>
            <div className="text-sm font-black text-slate-900 leading-tight">
              [{target.jenjang || "S1"}] {target.prodi || "-"}
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {target.kampus || "-"}
            </div>
          </div>

          <div className="pt-1.5 border-t border-slate-200 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
            <div className="flex justify-between gap-1">
              <span className="text-slate-500 truncate">
                P1{a.p1Name ? ` (${a.p1Name})` : ""}:
              </span>
              <span className="font-mono font-bold text-slate-900 shrink-0">
                {a.avgP1 > 0 ? a.avgP1.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-500 truncate">
                P2{a.p2Name ? ` (${a.p2Name})` : ""}:
              </span>
              <span className="font-mono font-bold text-slate-900 shrink-0">
                {a.avgP2 > 0 ? a.avgP2.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-500">Pendukung (IRT, 70%):</span>
              <span className="font-mono font-bold text-emerald-800 shrink-0">
                {a.kontribusiPendukung > 0
                  ? `${a.kontribusiPendukung.toFixed(1)} (${a.mapelPendukungIRT})`
                  : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-500">Skor TKA (30%):</span>
              <span className="font-mono font-bold text-indigo-800 shrink-0">
                {a.kontribusiTKA > 0 ? a.kontribusiTKA.toFixed(1) : "-"}
              </span>
            </div>
          </div>

          <div className="pt-1.5 border-t border-slate-200 grid grid-cols-4 gap-1.5 text-center font-mono text-[9.5px]">
            <div className="bg-white rounded-lg py-1 border border-slate-200/80">
              <span className="text-slate-500 block text-[8.5px]">
                Modal 70/30
              </span>
              <strong className="text-slate-900 text-xs">
                {a.modalSNBP > 0 ? a.modalSNBP : "-"}
              </strong>
            </div>
            <div className="bg-white rounded-lg py-1 border border-slate-200/80">
              <span className="text-slate-500 block text-[8.5px]">Klaster</span>
              <strong className="text-slate-900 text-xs">{a.klaster}</strong>
            </div>
            <div className="bg-white rounded-lg py-1 border border-slate-200/80">
              <span className="text-slate-500 block text-[8.5px]">
                Keketatan
              </span>
              <strong className="text-rose-600 text-xs">
                {a.itk > 0 ? `${a.itk.toFixed(2)}%` : "-"}
              </strong>
            </div>
            <div className="bg-emerald-50 rounded-lg py-1 border border-emerald-200/80">
              <span className="text-slate-600 block text-[8.5px]">
                Daya Saing
              </span>
              <strong
                className={`text-xs ${
                  a.peluang >= 65
                    ? "text-emerald-700"
                    : a.peluang >= 45
                    ? "text-amber-700"
                    : a.peluang > 0
                    ? "text-rose-600"
                    : "text-slate-400"
                }`}
              >
                {a.peluang > 0 ? `${a.peluang}%` : "-"}
              </strong>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] pt-0.5">
            <span className="text-slate-500">Tren Rapor Jurusan (S5 vs S1):</span>
            <span
              className={`font-mono font-bold ${
                a.trenLabel === "Naik"
                  ? "text-emerald-700"
                  : a.trenLabel === "Turun"
                  ? "text-rose-600"
                  : "text-slate-600"
              }`}
            >
              {a.trenLabel === "-" || a.trenDelta === null
                ? "-"
                : `${a.trenLabel} (${a.trenDelta >= 0 ? "+" : ""}${a.trenDelta.toFixed(1)})`}
            </span>
          </div>
        </>
      ) : (
        <p className="text-xs font-semibold text-slate-500 italic py-4">
          Program studi belum dipilih.
        </p>
      )}
    </div>
  );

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
          onClick={() => router.push("/snbp")}
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Rapor</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            Nama, NBM &amp; Tanda Tangan dapat diedit langsung sebelum cetak
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Dokumen Keputusan (PDF)</span>
          </button>
        </div>
      </div>

      {/* LEMBAR DOKUMEN CETAK A4 */}
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-9 print:p-0 space-y-4 print:space-y-3 print-card text-left">
        {/* KOP SURAT FORMAL RESMI DUAL-LOGO SIMETRIS */}
        <div className="flex items-center justify-between gap-3 sm:gap-4 border-b-2 border-slate-900 pb-3.5 print:pb-2.5 text-center">
          <img
            src="/logo.png"
            alt="Logo SMA Muhammadiyah 18 Jakarta"
            className="w-16 h-16 sm:w-20 sm:h-20 print:w-[68px] print:h-[68px] object-contain shrink-0"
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
            <div className="text-[10px] sm:text-[10.5px] font-bold font-mono text-emerald-900 uppercase">
              TIM PTN &mdash; SCHOOL OF CHAMPION
            </div>
            <p className="text-[9.5px] sm:text-[10px] text-slate-600">
              Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan
            </p>
          </div>
          <img
            src="/logo-tim-ptn.png"
            alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
            className="w-16 h-16 sm:w-20 sm:h-20 print:w-[68px] print:h-[68px] object-contain rounded-full shrink-0"
          />
        </div>

        {/* IDENTITAS SISWA (EDITABLE & FULL KAPITAL) */}
        <div
          className="p-3.5 print:p-3 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shadow-xs"
          style={{ backgroundColor: "#065f46" }}
        >
          <div className="space-y-1 w-full sm:w-auto">
            <div className="font-mono text-[10px] text-emerald-200 font-bold uppercase">
              LEMBAR KEPUTUSAN PEMETAAN SNBP 2026
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[11px] text-emerald-200 uppercase shrink-0">
                NAMA:
              </span>
              <input
                type="text"
                value={namaSiswaEdit}
                onChange={(e) => setNamaSiswaEdit(e.target.value.toUpperCase())}
                placeholder="NAMA LENGKAP SISWA"
                className="font-black text-base uppercase tracking-wide bg-transparent text-white placeholder:text-emerald-200/60 border-b border-emerald-400 focus:outline-none focus:border-amber-400 w-full sm:w-80"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-100 font-mono">
              <span className="text-emerald-200">KELAS:</span>
              <input
                type="text"
                value={kelasSiswaEdit}
                onChange={(e) =>
                  setKelasSiswaEdit(e.target.value.toUpperCase())
                }
                placeholder="XII-1"
                className="font-bold uppercase tracking-wide bg-transparent text-emerald-100 placeholder:text-emerald-200/60 border-b border-emerald-400 focus:outline-none w-24"
              />
              <span>
                &bull; RUMPUN: {rumpun} &bull; PERINGKAT:{" "}
                {rankingParalel ? `#${rankingParalel}` : "-"}
              </span>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] text-emerald-200 font-mono block uppercase">
              TANGGAL KONSULTASI
            </span>
            <span className="font-mono font-bold text-xs">{tanggal}</span>
          </div>
        </div>

        {/* INDEKS ELIGIBLE (REFERENSI TERPISAH DARI PELUANG PRODI) */}
        <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-mono text-[10px] font-bold text-slate-500 uppercase block">
              Indeks Eligible (Referensi Semua Mapel)
            </span>
            <span className="text-[11px] text-slate-600">
              Rata-rata nilai rapor seluruh mata pelajaran &mdash; digunakan
              sebagai referensi pemeringkatan sekolah, bukan bobot utama peluang
              prodi.
            </span>
          </div>
          <div className="text-right font-mono shrink-0">
            <span className="text-2xl font-black text-slate-900">
              {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
            </span>
            <span className="text-[10px] text-slate-500 block">
              TKA: {skorTKA > 0 ? skorTKA : "-"} IRT
            </span>
          </div>
        </div>

        {/* BLOK ANALISIS PELUANG MASUK PTN (70% MAPEL PENDUKUNG + 30% TKA) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-800 font-mono uppercase">
            <span className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-700" />
              <span>
                ANALISIS PELUANG MASUK PTN (70% MAPEL PENDUKUNG + 30% TKA)
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {renderTargetBlock("PILIHAN 1 (PRIORITAS UTAMA):", target1, a1)}
            {renderTargetBlock("PILIHAN 2 (CADANGAN):", target2, a2)}
          </div>

          {showUrutanWarning && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-[11px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <b>Peringatan Strategis Urutan Pilihan:</b> Keketatan{" "}
                <b>Pilihan 2 ({a2.itk.toFixed(2)}%)</b> lebih ketat daripada{" "}
                <b>Pilihan 1 ({a1.itk.toFixed(2)}%)</b>. Pertimbangkan meninjau
                ulang urutan agar sesuai strategi pemilihan SNBP.
              </span>
            </div>
          )}
        </div>

        {/* TABEL NILAI RAPOR 5 SEMESTER */}
        <div className="space-y-1">
          <div
            className="px-3 py-2 rounded-t-xl text-white flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold font-mono"
            style={{ backgroundColor: "#065f46" }}
          >
            <span>REKAPITULASI NILAI RAPOR SEMESTER 1 S/D 5</span>
            <span>
              Indeks Eligible:{" "}
              {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
            </span>
          </div>

          <div className="border border-slate-200 rounded-b-xl overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-[11px]">
              <thead className="bg-slate-50 text-[9.5px] font-mono font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="p-2">MATA PELAJARAN</th>
                  <th className="p-2 text-center">SMT 1</th>
                  <th className="p-2 text-center">SMT 2</th>
                  <th className="p-2 text-center">SMT 3</th>
                  <th className="p-2 text-center">SMT 4</th>
                  <th className="p-2 text-center bg-amber-50 text-amber-900 font-bold">
                    SMT 5
                  </th>
                  <th className="p-2 text-center bg-emerald-50 text-emerald-950 font-bold">
                    RERATA
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {activeMapelList.length > 0 ? (
                  activeMapelList.map((m) => {
                    const rawVals = Array.isArray(raporData[m.id])
                      ? raporData[m.id]
                      : [];
                    const validVals = rawVals.filter(
                      (v) =>
                        typeof v === "number" && Number.isFinite(v) && v > 0
                    );
                    const avg =
                      validVals.length > 0
                        ? validVals.reduce((a, b) => a + b, 0) /
                          validVals.length
                        : 0;

                    return (
                      <tr key={m.id} className="hover:bg-slate-50/50">
                        <td className="px-2 py-1.5 font-bold text-slate-900">
                          {m.name}
                        </td>
                        {[0, 1, 2, 3].map((idx) => {
                          const cell = rawVals[idx];
                          return (
                            <td
                              key={idx}
                              className="px-2 py-1.5 text-center font-mono"
                            >
                              {typeof cell === "number" &&
                              Number.isFinite(cell) &&
                              cell > 0
                                ? cell
                                : "-"}
                            </td>
                          );
                        })}
                        <td className="px-2 py-1.5 text-center font-mono font-bold text-amber-900 bg-amber-50/40">
                          {typeof rawVals[4] === "number" &&
                          Number.isFinite(rawVals[4]) &&
                          rawVals[4] > 0
                            ? rawVals[4]
                            : "-"}
                        </td>
                        <td className="px-2 py-1.5 text-center font-mono font-bold text-emerald-950 bg-emerald-50/40">
                          {avg > 0 ? avg.toFixed(1) : "-"}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-4 text-center text-slate-500 italic"
                    >
                      Belum ada data mata pelajaran rapor yang dimasukkan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CATATAN KONSELING & LINEARITAS */}
        <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-[11px] space-y-1 text-slate-800">
          <div className="font-bold uppercase font-mono text-emerald-950 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>
              VERIFIKASI LINEARITAS &amp; CATATAN PEMBIMBING BK (TIM PTN SMAM
              18)
            </span>
          </div>
          <p className="leading-relaxed italic">
            &quot;
            {catatanKonseling ||
              "Belum ada catatan konseling khusus. Lengkapi evaluasi linearitas mata pelajaran pendukung bersama pembimbing BK."}
            &quot;
          </p>
        </div>

        {/* CATATAN KAKI RESMI TIPIS */}
        <p className="text-[9.5px] leading-snug text-slate-500 italic border-t border-slate-200 pt-2">
          Catatan: Model 70% mapel pendukung + 30% TKA, klaster keketatan, dan
          persentase daya saing merupakan estimasi pemetaan internal TIM PTN SMA
          Muhammadiyah 18 Jakarta untuk pendampingan konseling &mdash; bukan
          rumus resmi SNPMB/PTN maupun jaminan kelulusan.
        </p>

        {/* TANDA TANGAN FORMAL 3 KOLOM RESMI (LANGSUNG BISA DIEDIT) */}
        <div className="signature-block break-inside-avoid pt-3 pb-1 grid grid-cols-3 gap-4 text-center text-xs font-serif text-slate-800">
          {/* Kolom 1: Siswa */}
          <div className="flex flex-col justify-between h-36 print:h-32">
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
          <div className="flex flex-col justify-between h-36 print:h-32">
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
          <div className="flex flex-col justify-between h-36 print:h-32">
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
