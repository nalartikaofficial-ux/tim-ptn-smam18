"use client";

import databaseSnbtLokal from "@/data/database_snbt.json";
import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Target,
  Search,
  BookOpen,
  X,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Zap,
  BarChart3,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";

interface ProdiItem {
  id: string;
  kodeKampus?: string;
  kampus: string;
  kodeProdi?: string | null;
  prodi: string;
  jenjang: string;
  dayaTampung: number;
  peminat: number;
  keketatan: number;
  passingGrade: number;
}

const SAMPLE_TARGET_1_FALLBACK: ProdiItem = {
  id: "snbt-4448",
  kampus: "UNIVERSITAS SEBELAS MARET",
  prodi: "KEDOKTERAN",
  jenjang: "S1",
  dayaTampung: 73,
  peminat: 2520,
  keketatan: 2.86,
  passingGrade: 730,
};

const SAMPLE_TARGET_2_FALLBACK: ProdiItem = {
  id: "snbt-1328",
  kampus: "INSTITUT TEKNOLOGI BANDUNG",
  prodi: "SEKOLAH TEKNIK ELEKTRO DAN INFORMATIKA - KOMPUTASI (STEI-K)",
  jenjang: "S1",
  dayaTampung: 67,
  peminat: 3526,
  keketatan: 2.55,
  passingGrade: 730,
};

const SUBTES_LABELS: Record<string, string> = {
  pu: "Penalaran Umum (PU)",
  pk: "Pengetahuan Kuantitatif (PK)",
  pm: "Penalaran Matematika (PM)",
  pbm: "Pemahaman Bacaan & Menulis (PBM)",
  ppu: "Pengetahuan & Pemahaman Umum (PPU)",
  indo: "Literasi Bahasa Indonesia",
  ing: "Literasi Bahasa Inggris",
};

const INITIAL_SUBTES_SCORES: Record<string, number[]> = {
  pu: [0, 0, 0],
  pk: [0, 0, 0],
  pm: [0, 0, 0],
  pbm: [0, 0, 0],
  ppu: [0, 0, 0],
  indo: [0, 0, 0],
  ing: [0, 0, 0],
};

const clampScore = (val: number) =>
  Math.max(0, Math.min(1000, Number.isFinite(val) ? val : 0));

export default function ModulSNBTPage() {
  const router = useRouter();

  // 1. DATA DATABASE RESMI (145 PTN)
  const rawDatabase: ProdiItem[] = useMemo(() => {
    return Array.isArray(databaseSnbtLokal)
      ? (databaseSnbtLokal as ProdiItem[])
      : [];
  }, []);

  // 2. STATE IDENTITAS & TARGET (BERSIH TANPA DATA DUMMY)
  const [namaSiswa, setNamaSiswa] = useState("");
  const [kelasSiswa, setKelasSiswa] = useState("");
  const [target1, setTarget1] = useState<ProdiItem | null>(null);
  const [target2, setTarget2] = useState<ProdiItem | null>(null);

  // 3. MODAL SELECTOR STATE
  const [showModal, setShowModal] = useState(false);
  const [activeSlot, setActiveSlot] = useState<1 | 2>(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [jenjangFilter, setJenjangFilter] = useState<"ALL" | "S1" | "D4" | "D3">(
    "ALL"
  );

  const filteredProdi = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return rawDatabase.filter((item) => {
      const matchSearch =
        !q ||
        (item.prodi || "").toLowerCase().includes(q) ||
        (item.kampus || "").toLowerCase().includes(q);
      const matchJenjang =
        jenjangFilter === "ALL" || (item.jenjang || "S1") === jenjangFilter;
      return matchSearch && matchJenjang;
    });
  }, [rawDatabase, searchQuery, jenjangFilter]);

  const handleSelectProdi = (item: ProdiItem) => {
    if (activeSlot === 1) {
      setTarget1(item);
    } else {
      setTarget2(item);
    }
    setShowModal(false);
    setSearchQuery("");
  };

  // 4. SKOR 7 SUBTES (MULTI-TO) - BERSIH SECARA DEFAULT
  const [subtesScores, setSubtesScores] = useState<Record<string, number[]>>(
    INITIAL_SUBTES_SCORES
  );

  // Fitur muat data contoh untuk simulasi/presentasi
  const handleLoadContohData = () => {
    setNamaSiswa("FADHILLAH UMAR");
    setKelasSiswa("XII-1");
    const sample1 =
      rawDatabase.find((item) => item.id === "snbt-4448") ||
      rawDatabase.find(
        (item) =>
          item.kampus.includes("SEBELAS MARET") &&
          item.prodi.includes("KEDOKTERAN")
      ) ||
      SAMPLE_TARGET_1_FALLBACK;
    const sample2 =
      rawDatabase.find((item) => item.id === "snbt-1328") ||
      rawDatabase.find(
        (item) =>
          item.kampus.includes("TEKNOLOGI BANDUNG") &&
          item.prodi.includes("INFORMATIKA")
      ) ||
      SAMPLE_TARGET_2_FALLBACK;
    setTarget1(sample1);
    setTarget2(sample2);
    setSubtesScores({
      pu: [640, 675, 720],
      pk: [650, 685, 735],
      pm: [630, 675, 720],
      pbm: [620, 660, 690],
      ppu: [610, 645, 680],
      indo: [650, 685, 720],
      ing: [640, 670, 700],
    });
  };

  const handleResetForm = () => {
    setNamaSiswa("");
    setKelasSiswa("");
    setTarget1(null);
    setTarget2(null);
    setSubtesScores(INITIAL_SUBTES_SCORES);
  };

  // 5. ENGINE ANALISIS MULTI-TO
  const analytics = useMemo(() => {
    const keys = Object.keys(subtesScores);
    const count = keys.length > 0 ? keys.length : 7;

    const avgTO1 = Math.round(
      keys.reduce((acc, k) => acc + clampScore(subtesScores[k]?.[0] || 0), 0) /
        count
    );
    const avgTO2 = Math.round(
      keys.reduce((acc, k) => acc + clampScore(subtesScores[k]?.[1] || 0), 0) /
        count
    );
    const avgTO3 = Math.round(
      keys.reduce((acc, k) => acc + clampScore(subtesScores[k]?.[2] || 0), 0) /
        count
    );

    // Weighted Score: Bobot 50% TO 3 + 30% TO 2 + 20% TO 1
    const weightedScore = Math.round(
      0.5 * avgTO3 + 0.3 * avgTO2 + 0.2 * avgTO1
    );
    const deltaTotal = avgTO3 - avgTO1;
    const velocity = Math.round(deltaTotal / 2);

    // Identifikasi Subtes Terkuat & Bottleneck dari skor TO 3
    const hasTO3Data = keys.some((k) => clampScore(subtesScores[k]?.[2] || 0) > 0);
    let bottleneck = { label: "-", score: 0 };
    let strongest = { label: "-", score: 0 };

    if (hasTO3Data) {
      let bottleneckKey = keys[0];
      let minScore = Infinity;
      let strongestKey = keys[0];
      let maxScore = -Infinity;

      keys.forEach((k) => {
        const val = clampScore(subtesScores[k]?.[2] || 0);
        if (val < minScore) {
          minScore = val;
          bottleneckKey = k;
        }
        if (val > maxScore) {
          maxScore = val;
          strongestKey = k;
        }
      });

      bottleneck = {
        label: SUBTES_LABELS[bottleneckKey] || "-",
        score: Number.isFinite(minScore) ? minScore : 0,
      };
      strongest = {
        label: SUBTES_LABELS[strongestKey] || "-",
        score: Number.isFinite(maxScore) ? maxScore : 0,
      };
    }

    const calcPeluang = (prodi: ProdiItem | null): number => {
      if (weightedScore === 0 || !prodi) return 0;
      const pg =
        Number.isFinite(prodi.passingGrade) && prodi.passingGrade > 0
          ? prodi.passingGrade
          : 650;
      const diff = weightedScore - pg;
      let p = Math.round(55 + diff * 0.85);
      if (Number.isFinite(prodi.keketatan) && prodi.keketatan < 2.5) p -= 5;
      return Math.max(10, Math.min(96, p));
    };

    return {
      avgTO1,
      avgTO2,
      avgTO3,
      weightedScore,
      deltaTotal,
      velocity,
      bottleneck,
      strongest,
      peluang1: calcPeluang(target1),
      peluang2: calcPeluang(target2),
    };
  }, [subtesScores, target1, target2]);

  // 6. GENERATE & LANJUT KE RAPOR
  const handleProceedToReport = () => {
    const reportData = {
      namaSiswa: namaSiswa.trim().toUpperCase(),
      kelasSiswa: kelasSiswa.trim().toUpperCase(),
      tanggal: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      target1,
      target2,
      subtesScores,
      analytics,
    };
    localStorage.setItem("m18_snbt_report_data", JSON.stringify(reportData));
    router.push("/snbt/report");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans pb-16">
      {/* MODAL SEARCH SELEKTOR PRODI RESMI */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col text-left">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm text-slate-900 truncate">
                    Database SNBT &bull; Pilih Target{" "}
                    {activeSlot === 1 ? "Pilihan 1" : "Pilihan 2"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Menampilkan prodi terdaftar resmi SNPMB (
                    {filteredProdi.length} program studi)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup pencarian prodi"
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari kampus (UNS, UI, ITB, UGM) atau program studi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
                {(["ALL", "S1", "D4", "D3"] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJenjangFilter(j)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer ${
                      jenjangFilter === j
                        ? "bg-[#1E40AF] text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {j === "ALL" ? "Semua Jenjang" : j}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[260px]">
              {filteredProdi.slice(0, 50).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleSelectProdi(item)}
                  className="w-full p-3 rounded-2xl border border-slate-200 hover:border-blue-600 hover:bg-blue-50/50 cursor-pointer transition-all space-y-1 text-left group block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono text-[9px] font-bold shrink-0">
                        {item.jenjang || "S1"}
                      </span>
                      <span className="text-xs font-black text-slate-900 group-hover:text-blue-900 truncate">
                        {item.prodi}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-blue-700 font-bold shrink-0">
                      PG: &ge; {item.passingGrade}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 font-mono pt-1">
                    <span>{item.kampus}</span>
                    <span>
                      Daya: {item.dayaTampung} | Keketatan: {item.keketatan}%
                    </span>
                  </div>
                </button>
              ))}

              {filteredProdi.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-xs font-medium">
                  Program studi tidak ditemukan. Periksa kembali kata kunci
                  pencarian Anda.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HEADER NAVIGASI DENGAN LOGO RESMI */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/"
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition flex items-center justify-center shrink-0"
              title="Kembali ke Portal Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-10 h-10 p-0.5 rounded-full bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="text-left min-w-0">
              <span className="text-xs sm:text-sm font-black tracking-tight text-[#1E40AF] uppercase block truncate">
                SMA Muhammadiyah 18 Jakarta
              </span>
              <span className="text-[10px] text-[#1E40AF] font-mono font-bold block truncate">
                MODUL ANALISIS &amp; DIAGNOSTIK SNBT 2027
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-xs font-bold text-slate-700 hidden sm:inline">
              Database SNBT Terhubung
            </span>
          </div>
        </div>
      </header>

      {/* KONTEN UTAMA MODUL SNBT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* BANNER MODUL */}
        <div className="bg-gradient-to-r from-slate-900 via-[#1E40AF] to-blue-950 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left">
          <div className="space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-blue-950 text-[10px] font-black uppercase tracking-wider">
              Diagnostik Terstandarisasi
            </span>
            <h1 className="text-xl sm:text-2xl font-black">
              Modul Analisis Multi-Try Out SNBT
            </h1>
            <p className="text-xs text-blue-100/90">
              Evaluasi kurva kenaikan skor 7 subtes berkala terhadap passing
              grade resmi 145 PTN nasional.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleLoadContohData}
              className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-blue-950 rounded-xl text-xs font-black transition shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Zap className="w-4 h-4" />
              <span>Muat Data Contoh</span>
            </button>
          </div>
        </div>

        {/* FORM CONTAINER */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-8 text-left">
          {/* Identitas Siswa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Nama Lengkap Siswa (Otomatis Kapital):
              </label>
              <input
                type="text"
                placeholder="MASUKKAN NAMA LENGKAP SISWA..."
                value={namaSiswa}
                onChange={(e) => setNamaSiswa(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-700 outline-none uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Kelas / Rombel:
              </label>
              <input
                type="text"
                placeholder="CONTOH: XII-1"
                value={kelasSiswa}
                onChange={(e) => setKelasSiswa(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-700 outline-none uppercase font-mono"
              />
            </div>
          </div>

          {/* Target Pilihan 1 & 2 */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-700" />
              <span>Target Program Studi &amp; Perguruan Tinggi Negeri</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Card Pilihan 1 */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-blue-950 uppercase">
                    PILIHAN 1 (UTAMA)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlot(1);
                      setShowModal(true);
                    }}
                    className="text-[10.5px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Search className="w-3 h-3" />
                    <span>
                      {target1 ? "Ubah dari Database" : "Pilih dari Database"}
                    </span>
                  </button>
                </div>

                {target1 ? (
                  <>
                    <div className="bg-white p-3.5 rounded-xl border border-blue-200 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[9px] font-bold shrink-0">
                          {target1.jenjang || "S1"}
                        </span>
                        <span className="text-xs font-black text-slate-900">
                          {target1.prodi}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium">
                        {target1.kampus}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-600">
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Daya Tampung:
                        </span>
                        <strong className="text-slate-900">
                          {target1.dayaTampung} Kursi
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Keketatan:
                        </span>
                        <strong className="text-rose-600">
                          {target1.keketatan}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Passing Grade:
                        </span>
                        <strong className="text-emerald-700">
                          &ge; {target1.passingGrade}
                        </strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-blue-200/80 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        Estimasi Peluang:
                      </span>
                      <span className="font-mono font-black text-blue-900">
                        {analytics.peluang1 > 0 ? `${analytics.peluang1}%` : "-"}
                      </span>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlot(1);
                      setShowModal(true);
                    }}
                    className="w-full p-4 rounded-xl border-2 border-dashed border-blue-300 bg-white/80 hover:bg-white text-center text-xs font-bold text-blue-800 transition cursor-pointer"
                  >
                    + Belum dipilih &mdash; Klik untuk memilih Pilihan 1 dari
                    Database
                  </button>
                )}
              </div>

              {/* Card Pilihan 2 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-700 uppercase">
                    PILIHAN 2 (CADANGAN)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlot(2);
                      setShowModal(true);
                    }}
                    className="text-[10.5px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Search className="w-3 h-3" />
                    <span>
                      {target2 ? "Ubah dari Database" : "Pilih dari Database"}
                    </span>
                  </button>
                </div>

                {target2 ? (
                  <>
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[9px] font-bold shrink-0">
                          {target2.jenjang || "S1"}
                        </span>
                        <span className="text-xs font-black text-slate-900">
                          {target2.prodi}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium">
                        {target2.kampus}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-600">
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Daya Tampung:
                        </span>
                        <strong className="text-slate-900">
                          {target2.dayaTampung} Kursi
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Keketatan:
                        </span>
                        <strong className="text-rose-600">
                          {target2.keketatan}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          Passing Grade:
                        </span>
                        <strong className="text-emerald-700">
                          &ge; {target2.passingGrade}
                        </strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        Estimasi Peluang:
                      </span>
                      <span className="font-mono font-black text-slate-800">
                        {analytics.peluang2 > 0 ? `${analytics.peluang2}%` : "-"}
                      </span>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlot(2);
                      setShowModal(true);
                    }}
                    className="w-full p-4 rounded-xl border-2 border-dashed border-slate-300 bg-white/80 hover:bg-white text-center text-xs font-bold text-slate-700 transition cursor-pointer"
                  >
                    + Belum dipilih &mdash; Klik untuk memilih Pilihan 2 dari
                    Database
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Grid Input 7 Subtes Multi-TO */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Matriks Nilai 7 Subtes UTBK (Skala 0–1000)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Lacak perkembangan skor dari Try Out 1 sampai Try Out 3.
                </p>
              </div>
              <span className="text-[10.5px] font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl">
                Laju Belajar:{" "}
                {analytics.velocity >= 0
                  ? `+${analytics.velocity}`
                  : analytics.velocity}{" "}
                Poin/TO
              </span>
            </div>

            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full min-w-[560px] text-left text-xs border border-slate-200 rounded-2xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-mono text-[11px]">
                  <tr>
                    <th className="p-3">SUBTES UTBK</th>
                    <th className="p-3 text-center">TO 1 (AWAL)</th>
                    <th className="p-3 text-center">TO 2 (MID)</th>
                    <th className="p-3 text-center bg-blue-50 text-blue-950 font-black">
                      TO 3 (AKHIR)
                    </th>
                    <th className="p-3 text-center">DELTA &amp; TREN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {Object.entries(subtesScores).map(([k, vals]) => {
                    const deltaSub = (vals[2] || 0) - (vals[0] || 0);
                    const isUp = deltaSub >= 0;

                    return (
                      <tr key={k} className="hover:bg-slate-50/70">
                        <td className="p-3 font-bold text-slate-800">
                          {SUBTES_LABELS[k] || k}
                        </td>
                        {[0, 1, 2].map((idx) => (
                          <td
                            key={idx}
                            className={`p-2.5 text-center ${
                              idx === 2 ? "bg-blue-50/40" : ""
                            }`}
                          >
                            <input
                              type="number"
                              min={0}
                              max={1000}
                              placeholder="0"
                              value={vals[idx] !== 0 ? vals[idx] : ""}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const parsed =
                                  raw === "" ? 0 : clampScore(Number(raw));
                                const copy = [...vals];
                                copy[idx] = parsed;
                                setSubtesScores({ ...subtesScores, [k]: copy });
                              }}
                              className={`w-20 text-center border rounded-lg py-1.5 px-1 text-xs font-mono font-bold outline-none focus:border-blue-700 ${
                                idx === 2
                                  ? "bg-white border-blue-400 text-blue-950 shadow-2xs"
                                  : "bg-slate-50 border-slate-200 text-slate-800"
                              }`}
                            />
                          </td>
                        ))}
                        <td className="p-2.5 text-center font-mono font-bold text-xs">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] ${
                              isUp
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {isUp ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            <span>{isUp ? `+${deltaSub}` : deltaSub}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dashboard Diagnostik */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-1">
              <span className="text-[10px] font-mono font-bold text-blue-800 uppercase block">
                SKOR PROYEKSI HARI-H (WEIGHTED)
              </span>
              <p className="text-3xl font-black text-blue-950 font-mono">
                {analytics.weightedScore}
              </p>
              <p className="text-[10.5px] text-blue-700">
                Formula Bobot: 50% TO 3 + 30% TO 2 + 20% TO 1
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
              <span className="text-[10px] font-mono font-bold text-emerald-800 uppercase block">
                SUBTES TERTINGGI (ASET UTAMA)
              </span>
              <p className="text-sm font-black text-emerald-950">
                {analytics.strongest.label}
              </p>
              <p className="text-xs font-mono font-bold text-emerald-700">
                Skor: {analytics.strongest.score} Poin
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-[10px] font-mono font-bold text-amber-900 uppercase flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>BOTTLENECK (PRIORITAS EVALUASI)</span>
              </span>
              <p className="text-sm font-black text-amber-950">
                {analytics.bottleneck.label}
              </p>
              <p className="text-xs font-mono font-bold text-amber-800">
                Skor: {analytics.bottleneck.score} Poin &bull; Perlu latihan
                intensif
              </p>
            </div>
          </div>

          {/* Tombol Lanjut ke Rapor */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleProceedToReport}
              className="w-full py-4 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-bold rounded-2xl transition text-xs shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span>
                Buka Dokumen Rapor Diagnostik Multi-TO &amp; Rekomendasi Resmi
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
