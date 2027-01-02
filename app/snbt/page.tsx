"use client";

import databaseSnbtLokal from "@/data/database_snbt.json";
import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import ModuleHeader from "@/components/ModuleHeader";
import ArchiveButton from "@/components/ArchiveButton";
import {
  Search,
  BookOpen,
  X,
  TrendingUp,
  TrendingDown,
  ArrowRight,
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

  const buildArchivePayload = () => {
    const nama = namaSiswa.trim().toUpperCase();
    const kelas = kelasSiswa.trim().toUpperCase();
    const statusLabel = (p: number) =>
      p <= 0 ? "-" : p >= 65 ? "Realistis" : p >= 50 ? "Moderat" : "Sangat Ketat";
    const ringkasan = {
      nama,
      kelas: kelas || "-",
      avgTO1: analytics.avgTO1,
      avgTO2: analytics.avgTO2,
      avgTO3: analytics.avgTO3,
      proyeksi: analytics.weightedScore,
      subtesTertinggi:
        analytics.strongest.score > 0
          ? `${analytics.strongest.label} (${analytics.strongest.score})`
          : "-",
      subtesBottleneck:
        analytics.bottleneck.score > 0
          ? `${analytics.bottleneck.label} (${analytics.bottleneck.score})`
          : "-",
      ptn1: target1?.kampus || "-",
      prodi1: target1?.prodi || "-",
      peluang1: analytics.peluang1,
      status1: statusLabel(analytics.peluang1),
      ptn2: target2?.kampus || "-",
      prodi2: target2?.prodi || "-",
      peluang2: analytics.peluang2,
      status2: statusLabel(analytics.peluang2),
      catatanBK: "-",
    };
    const rawData = {
      namaSiswa: nama,
      kelasSiswa: kelas,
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
    return { ringkasan, rawData };
  };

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
    <div className="min-h-screen bg-[#E7EDF4] text-[#0B1F3A] font-sans pb-12">
      {/* MODAL SEARCH SELEKTOR PRODI */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 md:p-6 space-y-4 shadow-xl max-h-[85vh] flex flex-col text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#EEF4FA] text-[#1E4E8C] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-[#0B1F3A] truncate">
                    Database SNBT &bull; Pilih Target{" "}
                    {activeSlot === 1 ? "Pilihan 1" : "Pilihan 2"}
                  </h3>
                  <p className="text-[11.5px] text-[#334155] tabular-nums">
                    Menampilkan {filteredProdi.length} program studi terhimpun
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup pencarian prodi"
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#334155] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#334155] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari kampus (UNS, UI, ITB, UGM) atau program studi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-[13px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-[#F4F7FB] p-1 rounded-lg w-fit border border-slate-200">
                {(["ALL", "S1", "D4", "D3"] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJenjangFilter(j)}
                    className={`px-3 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                      jenjangFilter === j
                        ? "bg-[#1E4E8C] text-white font-semibold"
                        : "text-[#334155] hover:text-[#1E4E8C]"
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
                  className="w-full p-3 rounded-xl border border-slate-200 hover:border-[#1E4E8C] hover:bg-[#F8FAFC] cursor-pointer transition-colors space-y-1 text-left group block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[10px] font-semibold shrink-0">
                        {item.jenjang || "S1"}
                      </span>
                      <span className="text-[13px] font-semibold text-[#0B1F3A] group-hover:text-[#1E4E8C] truncate">
                        {item.prodi}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#1E4E8C] font-semibold tabular-nums shrink-0">
                      Ambang: &ge; {item.passingGrade}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11.5px] text-[#334155] tabular-nums">
                    <span>{item.kampus}</span>
                    <span>
                      Daya: {item.dayaTampung} | Keketatan: {item.keketatan}%
                    </span>
                  </div>
                </button>
              ))}

              {filteredProdi.length === 0 && (
                <div className="text-center py-12 text-[#334155] text-[13px]">
                  Program studi tidak ditemukan. Periksa kembali kata kunci
                  pencarian Anda.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL-WIDTH NAVBAR & HERO */}
      <ModuleHeader
        activeModule="snbt"
        badge="JALUR 02 · SELEKSI BERBASIS TES"
        title="Analisis Multi-Try Out & Diagnostik SNBT"
        subtitle="Pelacakan progres tiga gelombang try out (7 subtes) terhadap estimasi ambang PTN menggunakan pembobotan 50:30:20."
        onReset={handleResetForm}
        onLoadSample={handleLoadContohData}
      />

      {/* KONTEN UTAMA MODUL SNBT */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-5 space-y-5">

        {/* KARTU 1: IDENTITAS SISWA */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
              Identitas Siswa
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                placeholder="Nama lengkap (otomatis huruf kapital)"
                value={namaSiswa}
                onChange={(e) => setNamaSiswa(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#0B1F3A] uppercase focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kelas / Rombel
              </label>
              <input
                type="text"
                placeholder="Contoh: XII-1"
                value={kelasSiswa}
                onChange={(e) => setKelasSiswa(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#0B1F3A] uppercase tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>
          </div>
        </section>

        {/* KARTU 2: TARGET PROGRAM STUDI & PTN */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                Target Program Studi &amp; Perguruan Tinggi Negeri
              </h2>
            </div>
            <span className="text-xs text-[#334155]">
              Pilih maksimal dua target program studi dari database
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Card Pilihan 1 */}
            <div
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
              style={{ borderTopWidth: "3px", borderTopColor: "#1E4E8C" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[#0B1F3A]">
                  Pilihan 1 (Prioritas)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlot(1);
                    setShowModal(true);
                  }}
                  className="text-xs font-medium text-[#1E4E8C] hover:text-[#163B6B] inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{target1 ? "Ubah Prodi" : "Pilih dari Database"}</span>
                </button>
              </div>

              {target1 ? (
                <>
                  <div className="bg-white px-3.5 py-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[10px] font-semibold shrink-0">
                        {target1.jenjang || "S1"}
                      </span>
                      <span className="text-[13px] font-semibold text-[#0B1F3A] truncate">
                        {target1.prodi}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#334155]">
                      {target1.kampus}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Daya Tampung
                      </span>
                      <strong className="text-[#0B1F3A]">
                        {target1.dayaTampung} kursi
                      </strong>
                    </div>
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Keketatan
                      </span>
                      <strong className="text-[#842029]">
                        {target1.keketatan}%
                      </strong>
                    </div>
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Ambang Est.
                      </span>
                      <strong className="text-[#1E4E8C]">
                        &ge; {target1.passingGrade}
                      </strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[12.5px]">
                    <span className="text-[#334155]">Estimasi Peluang:</span>
                    <span
                      className="font-bold tabular-nums"
                      style={{
                        color:
                          analytics.peluang1 >= 65
                            ? "#0F5132"
                            : analytics.peluang1 >= 50
                            ? "#8A4B08"
                            : analytics.peluang1 > 0
                            ? "#842029"
                            : "#475569",
                      }}
                    >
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
                  className="w-full p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:border-[#1E4E8C] hover:bg-[#EEF4FA]/50 text-center text-[13px] font-medium text-[#334155] transition-colors cursor-pointer"
                >
                  + Belum dipilih, klik untuk memilih Pilihan 1
                </button>
              )}
            </div>

            {/* Card Pilihan 2 */}
            <div
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
              style={{ borderTopWidth: "3px", borderTopColor: "#5B9BD5" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[#0B1F3A]">
                  Pilihan 2 (Cadangan)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlot(2);
                    setShowModal(true);
                  }}
                  className="text-xs font-medium text-[#1E4E8C] hover:text-[#163B6B] inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{target2 ? "Ubah Prodi" : "Pilih dari Database"}</span>
                </button>
              </div>

              {target2 ? (
                <>
                  <div className="bg-white px-3.5 py-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[10px] font-semibold shrink-0">
                        {target2.jenjang || "S1"}
                      </span>
                      <span className="text-[13px] font-semibold text-[#0B1F3A] truncate">
                        {target2.prodi}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#334155]">
                      {target2.kampus}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Daya Tampung
                      </span>
                      <strong className="text-[#0B1F3A]">
                        {target2.dayaTampung} kursi
                      </strong>
                    </div>
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Keketatan
                      </span>
                      <strong className="text-[#842029]">
                        {target2.keketatan}%
                      </strong>
                    </div>
                    <div className="bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <span className="text-[#334155] block text-[10px]">
                        Ambang Est.
                      </span>
                      <strong className="text-[#1E4E8C]">
                        &ge; {target2.passingGrade}
                      </strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[12.5px]">
                    <span className="text-[#334155]">Estimasi Peluang:</span>
                    <span
                      className="font-bold tabular-nums"
                      style={{
                        color:
                          analytics.peluang2 >= 65
                            ? "#0F5132"
                            : analytics.peluang2 >= 50
                            ? "#8A4B08"
                            : analytics.peluang2 > 0
                            ? "#842029"
                            : "#475569",
                      }}
                    >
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
                  className="w-full p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:border-[#1E4E8C] hover:bg-[#EEF4FA]/50 text-center text-[13px] font-medium text-[#334155] transition-colors cursor-pointer"
                >
                  + Belum dipilih, klik untuk memilih Pilihan 2
                </button>
              )}
            </div>
          </div>
        </section>

        {/* KARTU 3: MATRIKS NILAI 7 SUBTES UTBK */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                Matriks Nilai 7 Subtes UTBK (Skala 0–1000)
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#1E4E8C] bg-[#EEF4FA] px-3 py-1 rounded-lg tabular-nums">
              Laju Belajar:{" "}
              {analytics.velocity >= 0
                ? `+${analytics.velocity}`
                : analytics.velocity}{" "}
              Poin/TO
            </span>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[560px] text-left text-[13px] border-collapse">
              <thead>
                <tr className="border-b-2 border-[#1E4E8C] text-[#0B1F3A] text-[12px]">
                  <th className="py-2.5 pr-3 font-semibold">Subtes UTBK</th>
                  <th className="py-2.5 px-2 text-center font-semibold">
                    TO 1 (Awal)
                  </th>
                  <th className="py-2.5 px-2 text-center font-semibold">
                    TO 2 (Mid)
                  </th>
                  <th className="py-2.5 px-2 text-center font-semibold text-[#1E4E8C] bg-[#F8FAFC]">
                    TO 3 (Akhir)
                  </th>
                  <th className="py-2.5 px-2 text-center font-semibold">
                    Delta &amp; Tren
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(subtesScores).map(([k, vals]) => {
                  const deltaSub = (vals[2] || 0) - (vals[0] || 0);
                  const hasAny =
                    (vals[0] || 0) > 0 ||
                    (vals[1] || 0) > 0 ||
                    (vals[2] || 0) > 0;
                  const isUp = deltaSub >= 0;

                  return (
                    <tr key={k} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">
                        {SUBTES_LABELS[k] || k}
                      </td>
                      {[0, 1, 2].map((idx) => (
                        <td
                          key={idx}
                          className={`py-2 px-2 text-center ${
                            idx === 2 ? "bg-[#F8FAFC]" : ""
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
                            className={`w-22 text-center rounded-lg py-1.5 px-2 text-[13px] font-semibold tabular-nums border focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15 ${
                              idx === 2
                                ? "bg-white border-[#5B9BD5] text-[#1E4E8C]"
                                : "bg-white border-slate-300 text-[#0B1F3A]"
                            }`}
                          />
                        </td>
                      ))}
                      <td className="py-2 px-2 text-center tabular-nums">
                        {hasAny ? (
                          <span
                            className="inline-flex items-center gap-1 text-[12px] font-semibold"
                            style={{
                              color: isUp ? "#0F5132" : "#842029",
                            }}
                          >
                            {isUp ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5" />
                            )}
                            <span>{isUp ? `+${deltaSub}` : deltaSub}</span>
                          </span>
                        ) : (
                          <span className="text-[#334155]">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* KARTU RINGKASAN & CTA BAWAH TERPADU */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] space-y-4 text-left">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
              style={{ borderLeft: "3px solid #1E4E8C" }}
            >
              <span className="text-[12px] font-medium text-[#334155] block">
                Skor Proyeksi (50:30:20)
              </span>
              <p className="text-2xl font-bold tabular-nums text-[#0B1F3A] mt-0.5">
                {analytics.weightedScore > 0 ? analytics.weightedScore : "-"}
              </p>
              <span className="text-[11px] text-[#334155] tabular-nums">
                50% TO 3 + 30% TO 2 + 20% TO 1
              </span>
            </div>

            <div
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
              style={{ borderLeft: "3px solid #5B9BD5" }}
            >
              <span className="text-[12px] font-medium text-[#334155] block">
                Subtes Tertinggi (TO 3)
              </span>
              <p className="text-2xl font-bold tabular-nums text-[#0F5132] mt-0.5">
                {analytics.strongest.score > 0
                  ? analytics.strongest.score
                  : "-"}
              </p>
              <span className="text-[11px] text-[#334155] truncate block">
                {analytics.strongest.label}
              </span>
            </div>

            <div
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
              style={{ borderLeft: "3px solid #8A4B08" }}
            >
              <span className="text-[12px] font-medium text-[#334155] block">
                Subtes Penghambat (TO 3)
              </span>
              <p className="text-2xl font-bold tabular-nums text-[#8A4B08] mt-0.5">
                {analytics.bottleneck.score > 0
                  ? analytics.bottleneck.score
                  : "-"}
              </p>
              <span className="text-[11px] text-[#334155] truncate block">
                {analytics.bottleneck.label}
              </span>
            </div>
          </div>

          <ArchiveButton
            jalur="SNBT"
            buildPayload={buildArchivePayload}
            trailingAction={
              <button
                type="button"
                onClick={handleProceedToReport}
                className="w-full py-3 px-5 bg-[#0F294A] hover:bg-[#1E4E8C] text-white text-[13.5px] font-semibold rounded-lg transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Buka Laporan Pemetaan SNBT (2 Hal. A4)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            }
          />
        </section>

        <p className="text-[11.5px] text-[#334155] text-center">
          Estimasi pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta, bukan
          rumus resmi SNPMB/PTN maupun jaminan kelulusan.
        </p>
      </main>
    </div>
  );
}
