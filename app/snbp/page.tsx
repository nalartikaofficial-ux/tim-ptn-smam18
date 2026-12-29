"use client";

import databaseSnbtLokal from "@/data/database_snbt.json";
import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  BookOpen,
  X,
  BarChart3,
  ArrowLeft,
  ChevronRight,
  Zap,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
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

interface MapelItem {
  id: string;
  name: string;
}

interface TargetAnalysis {
  p1Id: string;
  p1Name: string;
  avgP1: number;
  p2Id: string;
  p2Name: string;
  avgP2: number;
  avgPendukung: number;
  mapelPendukungIRT: number;
  kontribusiPendukung: number;
  kontribusiTKA: number;
  modalSNBP: number;
  ambangEst: number;
  gap: number | null;
  dayaTampung: number;
  peminat: number;
  rasioPeminat: number;
  itk: number;
  klaster: string;
  peluang: number;
  isLengkap: boolean;
  trenLabel: "Naik" | "Stabil" | "Turun" | "-";
  trenDelta: number | null;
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
  id: "snbt-1073",
  kampus: "UNIVERSITAS INDONESIA",
  prodi: "FARMASI",
  jenjang: "S1",
  dayaTampung: 62,
  peminat: 1154,
  keketatan: 4.77,
  passingGrade: 730,
};

const MAPEL_SAINTEK: MapelItem[] = [
  { id: "mtk_umum", name: "Matematika Umum" },
  { id: "mtk_lanjut", name: "Matematika Tingkat Lanjut" },
  { id: "fisika", name: "Fisika" },
  { id: "kimia", name: "Kimia" },
  { id: "biologi", name: "Biologi" },
  { id: "bindo", name: "Bahasa Indonesia" },
  { id: "bing", name: "Bahasa Inggris" },
];

const MAPEL_SOSHUM: MapelItem[] = [
  { id: "mtk_umum", name: "Matematika Umum" },
  { id: "ekonomi", name: "Ekonomi" },
  { id: "sosiologi", name: "Sosiologi" },
  { id: "geografi", name: "Geografi" },
  { id: "sejarah", name: "Sejarah" },
  { id: "sejarah_lanjut", name: "Sejarah Tingkat Lanjut" },
  { id: "ppkn", name: "Pendidikan Pancasila / PKn" },
  { id: "bindo", name: "Bahasa Indonesia" },
  { id: "bing", name: "Bahasa Inggris" },
];

const clampNumber = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(val) ? val : min));

const getKlasterKeketatan = (
  target: ProdiItem | null,
  itk: number
): string => {
  if (!target) return "-";
  const daya = Number.isFinite(target.dayaTampung) ? target.dayaTampung : 0;
  const peminat = Number.isFinite(target.peminat) ? target.peminat : 0;
  if (peminat <= 0 || daya <= 0) return "-";
  if (itk <= 3) return "A1";
  if (itk <= 6) return "A2";
  if (itk <= 10) return "A3";
  if (itk <= 20) return "B";
  if (itk <= 35) return "C";
  return "D";
};

// Sumber tunggal estimasi ambang agar selaras 100% dengan calcPeluangSNBP
const calcAmbangEst = (target: ProdiItem | null): number => {
  if (!target) return 0;
  const daya = Number.isFinite(target.dayaTampung) ? target.dayaTampung : 0;
  const peminat = Number.isFinite(target.peminat) ? target.peminat : 0;
  const rasio = peminat > 0 ? daya / peminat : 0.05;
  let baseBenchmark =
    Number.isFinite(target.passingGrade) && target.passingGrade > 0
      ? target.passingGrade
      : 680;

  if (rasio < 0.03) baseBenchmark += 15;
  else if (rasio > 0.15) baseBenchmark -= 15;

  return Math.round(baseBenchmark);
};

const calcPeluangSNBP = (
  modalSNBP: number,
  target: ProdiItem | null,
  isPilihan2 = false
): number => {
  if (modalSNBP === 0 || !target) return 0;
  const ambangEst = calcAmbangEst(target);
  const delta = modalSNBP - ambangEst;
  const prob = isPilihan2
    ? Math.round(48 + delta * 0.6)
    : Math.round(62 + delta * 0.75);
  return Math.min(92, Math.max(5, prob));
};

const getPeluangBadgeStyle = (peluang: number) => {
  if (peluang <= 0) {
    return {
      label: "Belum Lengkap",
      text: "#64748B",
      bg: "#F1F5F9",
      border: "#CBD5E1",
    };
  }
  if (peluang >= 65) {
    return {
      label: "Realistis",
      text: "#166534",
      bg: "#F0FDF4",
      border: "#BBF7D0",
    };
  }
  if (peluang >= 40) {
    return {
      label: "Moderat",
      text: "#B45309",
      bg: "#FFFBEB",
      border: "#FDE68A",
    };
  }
  return {
    label: "Sangat Ketat",
    text: "#991B1B",
    bg: "#FEF2F2",
    border: "#FECACA",
  };
};

export default function ModulSNBPPage() {
  const router = useRouter();

  // 1. DATA DATABASE RESMI (145 PTN)
  const rawDatabase: ProdiItem[] = useMemo(() => {
    return Array.isArray(databaseSnbtLokal)
      ? (databaseSnbtLokal as ProdiItem[])
      : [];
  }, []);

  // 2. STATE IDENTITAS SISWA & KELAS (BERSIH TANPA DATA DUMMY)
  const [namaSiswa, setNamaSiswa] = useState("");
  const [kelasSiswa, setKelasSiswa] = useState("");
  const [rankingParalel, setRankingParalel] = useState<number | "">("");
  const [rumpun, setRumpun] = useState<"SAINTEK" | "SOSHUM">("SAINTEK");
  const [skorTKA, setSkorTKA] = useState<number | "">("");
  const [catatanKonseling, setCatatanKonseling] = useState("");

  // 3. TARGET PRODI PILIHAN 1 & 2 (AWAL NETRAL / NULL) & 2 MAPEL PENDUKUNG
  const [target1, setTarget1] = useState<ProdiItem | null>(null);
  const [target2, setTarget2] = useState<ProdiItem | null>(null);
  const [mapelPendukungT1, setMapelPendukungT1] = useState<[string, string]>([
    "",
    "",
  ]);
  const [mapelPendukungT2, setMapelPendukungT2] = useState<[string, string]>([
    "",
    "",
  ]);

  // 4. MODAL SEARCH SELEKTOR PRODI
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

  // 5. MATA PELAJARAN MULTIRUMPUN
  const activeMapelList = rumpun === "SAINTEK" ? MAPEL_SAINTEK : MAPEL_SOSHUM;
  const [raporData, setRaporData] = useState<Record<string, number[]>>({});

  const handleRumpunChange = (nextRumpun: "SAINTEK" | "SOSHUM") => {
    setRumpun(nextRumpun);
    const nextList = nextRumpun === "SAINTEK" ? MAPEL_SAINTEK : MAPEL_SOSHUM;
    const validIds = new Set(nextList.map((m) => m.id));
    setMapelPendukungT1(([p1, p2]) => [
      validIds.has(p1) ? p1 : "",
      validIds.has(p2) ? p2 : "",
    ]);
    setMapelPendukungT2(([p1, p2]) => [
      validIds.has(p1) ? p1 : "",
      validIds.has(p2) ? p2 : "",
    ]);
  };

  const handleIsiContohRapor = () => {
    setNamaSiswa("FADHILLAH UMAR");
    setKelasSiswa("XII-1");
    setRankingParalel(1);
    const sample1 =
      rawDatabase.find((item) => item.id === "snbt-4448") ||
      rawDatabase.find(
        (item) =>
          item.kampus.includes("SEBELAS MARET") &&
          item.prodi.includes("KEDOKTERAN")
      ) ||
      SAMPLE_TARGET_1_FALLBACK;
    const sample2 =
      rawDatabase.find((item) => item.id === "snbt-1073") ||
      rawDatabase.find(
        (item) =>
          item.kampus === "UNIVERSITAS INDONESIA" && item.prodi === "FARMASI"
      ) ||
      SAMPLE_TARGET_2_FALLBACK;
    setTarget1(sample1);
    setTarget2(sample2);

    const hasBio = activeMapelList.some((m) => m.id === "biologi");
    const hasKim = activeMapelList.some((m) => m.id === "kimia");
    const hasMtkUmum = activeMapelList.some((m) => m.id === "mtk_umum");
    if (hasBio && hasKim && hasMtkUmum) {
      setMapelPendukungT1(["biologi", "kimia"]);
      setMapelPendukungT2(["kimia", "mtk_umum"]);
    } else {
      const m0 = activeMapelList[1]?.id || activeMapelList[0]?.id || "";
      const m1 = activeMapelList[2]?.id || activeMapelList[1]?.id || "";
      const m2 = activeMapelList[3]?.id || activeMapelList[0]?.id || "";
      setMapelPendukungT1([m0, m1]);
      setMapelPendukungT2([m1, m2]);
    }

    const presetSaintek: Record<string, number[]> = {
      mtk_umum: [88, 89, 89, 90, 91],
      mtk_lanjut: [85, 86, 85, 87, 88],
      fisika: [83, 84, 85, 86, 86],
      kimia: [84, 87, 88, 91, 93],
      biologi: [86, 88, 90, 92, 94],
      bindo: [87, 88, 87, 89, 90],
      bing: [89, 90, 91, 90, 92],
    };
    const presetSoshum: Record<string, number[]> = {
      mtk_umum: [84, 85, 86, 86, 88],
      ekonomi: [86, 88, 90, 92, 94],
      sosiologi: [85, 87, 89, 90, 92],
      geografi: [83, 85, 86, 87, 89],
      sejarah: [86, 87, 88, 88, 90],
      sejarah_lanjut: [84, 86, 87, 89, 91],
      ppkn: [88, 89, 90, 90, 91],
      bindo: [87, 88, 89, 90, 91],
      bing: [88, 90, 91, 91, 93],
    };

    const dummy: Record<string, number[]> = {};
    const sourcePreset = rumpun === "SAINTEK" ? presetSaintek : presetSoshum;
    activeMapelList.forEach((m, index) => {
      dummy[m.id] = sourcePreset[m.id] || [
        84 + (index % 3),
        86 + (index % 3),
        87 + (index % 2),
        88 + (index % 3),
        90 + (index % 3),
      ];
    });
    setRaporData(dummy);
    setSkorTKA(740);
    setCatatanKonseling(
      "Nilai pada mata pelajaran pendukung menunjukkan perkembangan yang baik dari semester 1 sampai semester 5. Fokuskan belajar pada kestabilan nilai semester akhir, sekaligus mulai rutin berlatih soal SNBT sebagai jalur cadangan."
    );
  };

  const handleResetRapor = () => {
    setRaporData({});
    setSkorTKA("");
    setRankingParalel("");
    setNamaSiswa("");
    setKelasSiswa("");
    setTarget1(null);
    setTarget2(null);
    setMapelPendukungT1(["", ""]);
    setMapelPendukungT2(["", ""]);
    setCatatanKonseling("");
  };

  const hitungRataRow = (mId: string): number => {
    if (!mId) return 0;
    const vals = (raporData[mId] || [])
      .filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0)
      .map((v) => clampNumber(v, 0, 100));
    if (vals.length === 0) return 0;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  // 6. INDEKS ELIGIBLE (REFERENSI SEMUA MAPEL — TERPISAH DARI PELUANG PRODI)
  const grandAvgRapor = useMemo(() => {
    let sum = 0;
    let count = 0;
    activeMapelList.forEach((m) => {
      const vals = (raporData[m.id] || [])
        .filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0)
        .map((v) => clampNumber(v, 0, 100));
      if (vals.length > 0) {
        sum += vals.reduce((a, b) => a + b, 0) / vals.length;
        count++;
      }
    });
    return count > 0 ? sum / count : 0;
  }, [activeMapelList, raporData]);

  // Rata-rata Indeks Eligible per semester (S1..S5) untuk grafik tren
  const indeksEligiblePerSemester = useMemo(() => {
    return [0, 1, 2, 3, 4].map((semIdx) => {
      const vals: number[] = [];
      activeMapelList.forEach((m) => {
        const v = raporData[m.id]?.[semIdx];
        if (typeof v === "number" && Number.isFinite(v) && v > 0) {
          vals.push(clampNumber(v, 0, 100));
        }
      });
      if (vals.length === 0) return 0;
      return Number(
        (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
      );
    });
  }, [activeMapelList, raporData]);

  const numericTKA =
    typeof skorTKA === "number" && Number.isFinite(skorTKA)
      ? clampNumber(skorTKA, 0, 800)
      : 0;

  // Konversi rapor referensi ke IRT (disimpan untuk kompatibilitas laporan lama)
  const raporIRT =
    grandAvgRapor > 0 ? Math.round(200 + (grandAvgRapor / 100) * 600) : 0;

  // 7. ENGINE PELUANG SNBP PER TARGET: 70% 2 MAPEL PENDUKUNG (IRT) + 30% TKA
  const analyzeTarget = (
    target: ProdiItem | null,
    selectedIds: [string, string],
    isPilihan2 = false
  ): TargetAnalysis => {
    const validIds = new Set(activeMapelList.map((m) => m.id));
    const p1Id = validIds.has(selectedIds[0]) ? selectedIds[0] : "";
    const p2Id = validIds.has(selectedIds[1]) ? selectedIds[1] : "";
    const p1Name = activeMapelList.find((m) => m.id === p1Id)?.name || "";
    const p2Name = activeMapelList.find((m) => m.id === p2Id)?.name || "";

    const avgP1Raw = p1Id ? hitungRataRow(p1Id) : 0;
    const avgP2Raw = p2Id ? hitungRataRow(p2Id) : 0;
    const avgP1 = Number(avgP1Raw.toFixed(1));
    const avgP2 = Number(avgP2Raw.toFixed(1));

    const validPendukung = [avgP1Raw, avgP2Raw].filter((v) => v > 0);
    const avgPendukungRaw =
      validPendukung.length > 0
        ? validPendukung.reduce((a, b) => a + b, 0) / validPendukung.length
        : 0;
    const avgPendukung = Number(avgPendukungRaw.toFixed(1));
    const mapelPendukungIRT =
      avgPendukungRaw > 0
        ? Math.round(200 + (avgPendukungRaw / 100) * 600)
        : 0;

    // Peta persaingan prodi
    const dayaTampung =
      target && Number.isFinite(target.dayaTampung) ? target.dayaTampung : 0;
    const peminat =
      target && Number.isFinite(target.peminat) ? target.peminat : 0;
    const itk =
      target && peminat > 0
        ? Number(((dayaTampung / peminat) * 100).toFixed(2))
        : 0;
    const rasioPeminat =
      dayaTampung > 0 && peminat > 0 ? Math.round(peminat / dayaTampung) : 0;
    const klaster = getKlasterKeketatan(target, itk);
    const ambangEst = calcAmbangEst(target);

    // Kelengkapan wajib untuk kalkulasi 70/30
    const isLengkap =
      Boolean(target) && mapelPendukungIRT > 0 && numericTKA > 0;
    const kontribusiPendukung = isLengkap
      ? Number((0.7 * mapelPendukungIRT).toFixed(1))
      : 0;
    const kontribusiTKA = isLengkap
      ? Number((0.3 * numericTKA).toFixed(1))
      : 0;
    const modalSNBP = isLengkap
      ? Math.round(0.7 * mapelPendukungIRT + 0.3 * numericTKA)
      : 0;
    const gap = isLengkap && ambangEst > 0 ? modalSNBP - ambangEst : null;
    const peluang = isLengkap
      ? calcPeluangSNBP(modalSNBP, target, isPilihan2)
      : 0;

    // Indikator Tren Rapor Jurusan (Sem. 5 vs Sem. 1 — informasional)
    const sem1Vals: number[] = [];
    const sem5Vals: number[] = [];
    [p1Id, p2Id].forEach((id) => {
      if (!id) return;
      const arr = raporData[id] || [];
      const s1 = arr[0];
      const s5 = arr[4];
      if (typeof s1 === "number" && Number.isFinite(s1) && s1 > 0) {
        sem1Vals.push(clampNumber(s1, 0, 100));
      }
      if (typeof s5 === "number" && Number.isFinite(s5) && s5 > 0) {
        sem5Vals.push(clampNumber(s5, 0, 100));
      }
    });

    let trenLabel: "Naik" | "Stabil" | "Turun" | "-" = "-";
    let trenDelta: number | null = null;
    if (sem1Vals.length > 0 && sem5Vals.length > 0) {
      const avgS1 = sem1Vals.reduce((a, b) => a + b, 0) / sem1Vals.length;
      const avgS5 = sem5Vals.reduce((a, b) => a + b, 0) / sem5Vals.length;
      trenDelta = Number((avgS5 - avgS1).toFixed(1));
      if (trenDelta > 0.5) trenLabel = "Naik";
      else if (trenDelta < -0.5) trenLabel = "Turun";
      else trenLabel = "Stabil";
    }

    return {
      p1Id,
      p1Name,
      avgP1,
      p2Id,
      p2Name,
      avgP2,
      avgPendukung,
      mapelPendukungIRT,
      kontribusiPendukung,
      kontribusiTKA,
      modalSNBP,
      ambangEst,
      gap,
      dayaTampung,
      peminat,
      rasioPeminat,
      itk,
      klaster,
      peluang,
      isLengkap,
      trenLabel,
      trenDelta,
    };
  };

  const analisisT1 = useMemo(
    () => analyzeTarget(target1, mapelPendukungT1, false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target1, mapelPendukungT1, raporData, activeMapelList, numericTKA]
  );

  const analisisT2 = useMemo(
    () => analyzeTarget(target2, mapelPendukungT2, true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target2, mapelPendukungT2, raporData, activeMapelList, numericTKA]
  );

  // Peringatan strategis bila ITK Target 2 lebih ketat (lebih kecil) dari Target 1
  const showUrutanWarning =
    Boolean(target1) &&
    Boolean(target2) &&
    analisisT1.itk > 0 &&
    analisisT2.itk > 0 &&
    analisisT2.itk < analisisT1.itk;

  // 8. TERUSKAN KE LEMBAR RAPOR RESMI SNBP (BACKWARD-COMPATIBLE)
  const handleProceedToReport = () => {
    const payload = {
      namaSiswa: namaSiswa.trim().toUpperCase(),
      kelasSiswa: kelasSiswa.trim().toUpperCase(),
      rankingParalel:
        typeof rankingParalel === "number" && rankingParalel > 0
          ? rankingParalel
          : null,
      rumpun,
      tanggal: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      target1,
      target2,
      // Field existing dipertahankan untuk kompatibilitas mundur
      grandAvgRapor: Number(grandAvgRapor.toFixed(1)),
      indeksEligible: Number(grandAvgRapor.toFixed(1)),
      indeksEligiblePerSemester,
      raporIRT,
      skorTKA: numericTKA,
      modalAkademikSNBP: analisisT1.modalSNBP,
      peluangP1: analisisT1.peluang,
      peluangP2: analisisT2.peluang,
      // Field baru model 70/30 per target lengkap dengan ambangEst & gap
      mapelPendukungT1,
      mapelPendukungT2,
      analisisT1,
      analisisT2,
      catatanKonseling: catatanKonseling.trim(),
      raporData,
      activeMapelList,
    };
    localStorage.setItem("m18_snbp_report_data", JSON.stringify(payload));
    router.push("/snbp/report");
  };

  const renderTrendBadge = (analisis: TargetAnalysis) => {
    if (analisis.trenLabel === "-" || analisis.trenDelta === null) {
      return (
        <span className="font-mono text-[10px] text-slate-700 font-semibold">
          -
        </span>
      );
    }
    if (analisis.trenLabel === "Naik") {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold"
          style={{ backgroundColor: "#F0FDF4", color: "#166534" }}
        >
          <TrendingUp className="w-3 h-3" />
          Naik (+{analisis.trenDelta.toFixed(1)})
        </span>
      );
    }
    if (analisis.trenLabel === "Turun") {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold"
          style={{ backgroundColor: "#FEF2F2", color: "#991B1B" }}
        >
          <TrendingDown className="w-3 h-3" />
          Turun ({analisis.trenDelta.toFixed(1)})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono text-[10px] font-bold">
        <Minus className="w-3 h-3" />
        Stabil ({analisis.trenDelta >= 0 ? "+" : ""}
        {analisis.trenDelta.toFixed(1)})
      </span>
    );
  };

  const renderTargetCard = (
    slot: 1 | 2,
    target: ProdiItem | null,
    selectedPair: [string, string],
    setSelectedPair: React.Dispatch<React.SetStateAction<[string, string]>>,
    analisis: TargetAnalysis
  ) => {
    const isPrimary = slot === 1;
    const badge = getPeluangBadgeStyle(analisis.peluang);

    return (
      <div
        className="p-4 rounded-2xl border space-y-3"
        style={{
          backgroundColor: isPrimary ? "#F8FAFC" : "#F8FAFC",
          borderColor: isPrimary ? "#CBD5E1" : "#E2E8F0",
          borderTopWidth: "3px",
          borderTopColor: isPrimary ? "#1B365D" : "#3B74A8",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-black uppercase tracking-wide"
            style={{ color: isPrimary ? "#1B365D" : "#475569" }}
          >
            {isPrimary ? "PILIHAN 1 (PRIORITAS)" : "PILIHAN 2 (CADANGAN)"}
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveSlot(slot);
              setShowModal(true);
            }}
            className="text-[10.5px] font-bold text-[#1B365D] hover:text-[#3B74A8] flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
          >
            <Search className="w-3 h-3" />
            <span>
              {target ? "Ubah dari Database" : "Pilih dari Database"}
            </span>
          </button>
        </div>

        {target ? (
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span
                className="px-1.5 py-0.5 rounded font-mono text-[9px] font-bold shrink-0"
                style={{
                  backgroundColor: isPrimary ? "#1B365D" : "#F1F5F9",
                  color: isPrimary ? "#FFFFFF" : "#1B365D",
                }}
              >
                {target.jenjang || "S1"}
              </span>
              <span className="text-xs font-black text-[#0F172A]">
                {target.prodi}
              </span>
            </div>
            <p className="text-[11px] text-[#475569] font-medium">
              {target.kampus}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setActiveSlot(slot);
              setShowModal(true);
            }}
            className={`w-full p-4 rounded-xl border-2 border-dashed bg-white/90 hover:bg-white text-center text-xs font-bold transition cursor-pointer ${
              isPrimary
                ? "border-[#1B365D]/40 text-[#1B365D]"
                : "border-[#3B74A8]/60 text-[#1B365D]"
            }`}
          >
            + Belum dipilih &mdash; Klik untuk memilih Pilihan {slot} dari
            Database
          </button>
        )}

        {/* Dropdown 2 Mapel Pendukung Jurusan (P1 & P2) */}
        <div className="space-y-2 pt-1">
          <span className="text-[10.5px] font-bold text-[#0F172A] uppercase block">
            2 Mapel Pendukung Jurusan (Bobot 70%)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-[#475569] mb-1">
                Mapel Pendukung 1 (P1)
              </label>
              <select
                value={selectedPair[0]}
                onChange={(e) =>
                  setSelectedPair([e.target.value, selectedPair[1]])
                }
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 focus:border-[#1B365D] outline-none"
              >
                <option value="">-- Pilih P1 --</option>
                {activeMapelList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#475569] mb-1">
                Mapel Pendukung 2 (P2)
              </label>
              <select
                value={selectedPair[1]}
                onChange={(e) =>
                  setSelectedPair([selectedPair[0], e.target.value])
                }
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 focus:border-[#1B365D] outline-none"
              >
                <option value="">-- Pilih P2 --</option>
                {activeMapelList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Rincian Peta Persaingan & Komponen 70/30 */}
        <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px]">
            <div className="flex justify-between gap-1">
              <span className="text-slate-700 truncate">
                P1{analisis.p1Name ? ` (${analisis.p1Name})` : ""}:
              </span>
              <span className="font-mono font-bold text-[#0F172A] shrink-0">
                {analisis.avgP1 > 0 ? analisis.avgP1.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-700 truncate">
                P2{analisis.p2Name ? ` (${analisis.p2Name})` : ""}:
              </span>
              <span className="font-mono font-bold text-[#0F172A] shrink-0">
                {analisis.avgP2 > 0 ? analisis.avgP2.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-700">70% Pendukung:</span>
              <span className="font-mono font-bold text-[#1B365D]">
                {analisis.isLengkap
                  ? `${analisis.kontribusiPendukung.toFixed(1)} (${analisis.mapelPendukungIRT})`
                  : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-slate-700">30% TKA:</span>
              <span className="font-mono font-bold text-[#1B365D]">
                {analisis.isLengkap ? analisis.kontribusiTKA.toFixed(1) : "-"}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-4 gap-1.5 text-center font-mono text-[10px]">
            <div className="bg-[#F8FAFC] rounded-lg py-1 px-1">
              <span className="text-slate-700 block text-[8.5px]">
                Modal 70/30
              </span>
              <strong className="text-[#1B365D] text-xs">
                {analisis.modalSNBP > 0 ? analisis.modalSNBP : "-"}
              </strong>
            </div>
            <div className="bg-[#F1F5F9] rounded-lg py-1 px-1">
              <span className="text-slate-800 block text-[8.5px]">
                Ambang Est.
              </span>
              <strong className="text-[#1B365D] text-xs">
                {analisis.ambangEst > 0 ? analisis.ambangEst : "-"}
              </strong>
            </div>
            <div className="bg-[#F8FAFC] rounded-lg py-1 px-1">
              <span className="text-slate-700 block text-[8.5px]">Klaster</span>
              <strong className="text-[#0F172A] text-xs">
                {analisis.klaster}
              </strong>
            </div>
            <div
              className="rounded-lg py-1 px-1 border"
              style={{
                backgroundColor: badge.bg,
                borderColor: badge.border,
              }}
            >
              <span className="text-slate-800 block text-[8.5px]">Peluang</span>
              <strong className="text-xs" style={{ color: badge.text }}>
                {analisis.peluang > 0 ? `${analisis.peluang}%` : "-"}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] pt-0.5 text-slate-800 font-mono">
            <span>
              Keketatan:{" "}
              <strong className="text-[#0F172A]">
                {analisis.itk > 0 ? `${analisis.itk.toFixed(2)}%` : "-"}
              </strong>
              {analisis.rasioPeminat > 0 ? ` (1:${analisis.rasioPeminat})` : ""}
            </span>
            <span>
              Gap:{" "}
              <strong
                style={{
                  color:
                    analisis.gap === null
                      ? "#64748B"
                      : analisis.gap >= 0
                      ? "#166534"
                      : "#991B1B",
                }}
              >
                {analisis.gap === null
                  ? "-"
                  : `${analisis.gap >= 0 ? "+" : ""}${analisis.gap}`}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <span className="text-[10px] text-slate-800 font-medium">
              Tren Rapor Jurusan (S5 vs S1):
            </span>
            {renderTrendBadge(analisis)}
          </div>

          {!analisis.isLengkap && (
            <p className="text-[10.5px] text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium">
              Pilih target, isi 2 mapel pendukung &amp; skor TKA
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans pb-16">
      {/* MODAL SEARCH DATABASE PRODI */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col text-left">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#1B365D]/10 text-[#1B365D] flex items-center justify-center font-bold shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm text-[#0F172A] truncate">
                    Database SNBP &bull; Pilih Target{" "}
                    {activeSlot === 1 ? "Pilihan 1" : "Pilihan 2"}
                  </h3>
                  <p className="text-[11px] text-slate-700">
                    Menampilkan data daya tampung &amp; peminat terhimpun (
                    {filteredProdi.length} prodi)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup pencarian prodi"
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-800 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari kampus (UNS, UI, UGM) atau program studi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-[#1B365D]"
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
                        ? "bg-[#1B365D] text-white shadow-2xs"
                        : "text-slate-800 hover:text-slate-900"
                    }`}
                  >
                    {j === "ALL" ? "Semua Jenjang" : j}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[260px]">
              {filteredProdi.slice(0, 50).map((item) => {
                const itemITK =
                  item.peminat > 0
                    ? ((item.dayaTampung / item.peminat) * 100).toFixed(2)
                    : "-";
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => handleSelectProdi(item)}
                    className="w-full p-3 rounded-2xl border border-slate-200 hover:border-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer transition-all space-y-1 text-left group block"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-[#1B365D]/10 text-[#1B365D] font-mono text-[9px] font-bold shrink-0">
                          {item.jenjang || "S1"}
                        </span>
                        <span className="text-xs font-black text-[#0F172A] group-hover:text-[#1B365D] truncate">
                          {item.prodi}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#1B365D] bg-[#F1F5F9] px-2 py-0.5 rounded font-bold shrink-0">
                        Ambang: &ge; {calcAmbangEst(item)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-700 font-mono pt-1">
                      <span>{item.kampus}</span>
                      <span>
                        Daya: {item.dayaTampung} | Peminat: {item.peminat} |
                        ITK: {itemITK}%
                      </span>
                    </div>
                  </button>
                );
              })}

              {filteredProdi.length === 0 && (
                <div className="text-center py-12 text-slate-800 text-xs font-medium">
                  Program studi tidak ditemukan. Periksa kata kunci pencarian
                  Anda.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HEADER NAVIGASI DENGAN LOGO TIM PTN */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/"
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-800 transition flex items-center justify-center shrink-0"
              title="Kembali ke Portal Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-10 h-10 p-0.5 rounded-full bg-white border border-[#3B74A8]/60 shadow-2xs flex items-center justify-center shrink-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="text-left min-w-0">
              <span className="text-xs sm:text-sm font-black tracking-tight text-[#1B365D] uppercase block truncate">
                SMA Muhammadiyah 18 Jakarta
              </span>
              <span className="text-[10px] text-[#1B365D] font-mono font-bold block truncate">
                MODUL ANALISIS &amp; RASIONALISASI SNBP 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-full bg-[#F1F5F9] border border-[#3B74A8]/50">
            <span className="w-2 h-2 rounded-full bg-[#3B74A8]" />
            <span className="font-mono text-[11px] font-bold text-[#1B365D] hidden sm:inline">
              Database Terhimpun
            </span>
          </div>
        </div>
      </header>

      {/* KONTEN UTAMA MODUL SNBP */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* BANNER MODUL NAVY & EMAS */}
        <div
          className="rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left border-b-4 border-[#3B74A8]"
          style={{
            background: "linear-gradient(125deg, #1B365D 0%, #244675 100%)",
          }}
        >
          <div className="space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/30 text-white text-[10px] font-black uppercase tracking-wider">
              Jalur Prestasi Nasional
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Modul Analisis Mapel Pendukung &amp; Rasionalisasi SNBP
            </h1>
            <p className="text-xs text-slate-200 max-w-2xl">
              Estimasi peluang fokus pada{" "}
              <b className="text-[#BFDBFE]">
                70% Nilai 2 Mapel Pendukung Jurusan (P1 &amp; P2, skala 200–800)
                + 30% Skor TKA
              </b>
              . Rata-rata seluruh mapel dipisahkan sebagai Indeks Eligible.
            </p>
          </div>
          <button
            type="button"
            onClick={handleIsiContohRapor}
            className="px-4 py-2.5 bg-white hover:bg-slate-100 text-[#1B365D] rounded-xl text-xs font-black transition shadow-sm cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <Zap className="w-4 h-4" />
            <span>Simulasi Nilai Rapor</span>
          </button>
        </div>

        {/* FORM GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
          {/* Kolom Kiri: Identitas & Pilihan Prodi */}
          <div className="lg:col-span-5 space-y-6">
            {/* Card Identitas */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-[#1B365D] uppercase tracking-wider flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1B365D] text-white text-[10px] font-black">
                  1
                </span>
                Identitas Siswa &amp; Kelompok Belajar
              </h3>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Nama Lengkap Siswa (Otomatis Kapital)
                </label>
                <input
                  type="text"
                  placeholder="MASUKKAN NAMA LENGKAP SISWA..."
                  value={namaSiswa}
                  onChange={(e) => setNamaSiswa(e.target.value.toUpperCase())}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#0F172A] focus:bg-white focus:border-[#1B365D] outline-none uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Kelas / Rombel
                  </label>
                  <input
                    type="text"
                    placeholder="CONTOH: XII-1"
                    value={kelasSiswa}
                    onChange={(e) =>
                      setKelasSiswa(e.target.value.toUpperCase())
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0F172A] focus:bg-white focus:border-[#1B365D] outline-none uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Ranking Paralel
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Contoh: 1"
                    value={rankingParalel}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setRankingParalel("");
                      } else {
                        const parsed = Math.floor(Number(raw));
                        setRankingParalel(
                          Number.isFinite(parsed) && parsed > 0 ? parsed : 1
                        );
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-[#1B365D] focus:bg-white focus:border-[#1B365D] outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Kelompok Rumpun Jurusan
                </label>
                <select
                  value={rumpun}
                  onChange={(e) =>
                    handleRumpunChange(e.target.value as "SAINTEK" | "SOSHUM")
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#0F172A] focus:bg-white focus:border-[#1B365D] outline-none"
                >
                  <option value="SAINTEK">
                    SAINTEK (Matematika &amp; Ilmu Alam)
                  </option>
                  <option value="SOSHUM">
                    SOSHUM (Ilmu Sosial &amp; Humaniora)
                  </option>
                </select>
              </div>
            </div>

            {/* Card Target Prodi & Peta Persaingan 70/30 */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-[#1B365D] uppercase tracking-wider flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1B365D] text-white text-[10px] font-black">
                  2
                </span>
                Target Prodi &amp; 2 Mapel Pendukung (70/30)
              </h3>

              {renderTargetCard(
                1,
                target1,
                mapelPendukungT1,
                setMapelPendukungT1,
                analisisT1
              )}

              {renderTargetCard(
                2,
                target2,
                mapelPendukungT2,
                setMapelPendukungT2,
                analisisT2
              )}

              {showUrutanWarning && (
                <div className="p-3 rounded-xl bg-[#F1F5F9] border border-[#3B74A8] text-[#0F172A] text-[11px] flex items-start gap-2 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                  <span>
                    <b>Peringatan Strategis Urutan Pilihan:</b> Keketatan{" "}
                    <b>Pilihan 2 ({analisisT2.itk.toFixed(2)}%)</b> lebih ketat
                    daripada <b>Pilihan 1 ({analisisT1.itk.toFixed(2)}%)</b>.
                    Pertimbangkan memprioritaskan target paling realistis atau
                    menyesuaikan urutan sesuai strategi pemilihan SNBP.
                  </span>
                </div>
              )}

              <p className="text-[10.5px] text-slate-700 italic leading-snug">
                Estimasi pemetaan internal TIM PTN &mdash; bukan rumus resmi
                SNPMB/PTN maupun jaminan kelulusan.
              </p>
            </div>
          </div>

          {/* Kolom Kanan: Rapor 5 Smt & Skor TKA */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 gap-2">
                <h3 className="text-xs font-black text-[#1B365D] uppercase tracking-wider flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1B365D] text-white text-[10px] font-black">
                    3
                  </span>
                  Nilai Rapor Semester 1 s/d 5 (Kurikulum Merdeka)
                </h3>
                <button
                  type="button"
                  onClick={handleResetRapor}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
                >
                  Reset Form
                </button>
              </div>

              {/* Tabel Nilai Rapor */}
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-[#1B365D] text-[#1B365D] font-mono text-[10px]">
                      <th className="py-2.5 pr-2 font-bold uppercase w-44">
                        Mata Pelajaran
                      </th>
                      <th className="py-2.5 px-1 text-center font-bold">
                        Smt 1
                      </th>
                      <th className="py-2.5 px-1 text-center font-bold">
                        Smt 2
                      </th>
                      <th className="py-2.5 px-1 text-center font-bold">
                        Smt 3
                      </th>
                      <th className="py-2.5 px-1 text-center font-bold">
                        Smt 4
                      </th>
                      <th className="py-2.5 px-1 text-center font-bold text-[#1B365D] bg-[#F1F5F9] rounded-t">
                        Smt 5
                      </th>
                      <th className="py-2.5 px-2 text-center font-bold text-[#1B365D] bg-[#F8FAFC] rounded-t">
                        Rata-rata
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeMapelList.map((m) => {
                      const avg = hitungRataRow(m.id);
                      const isPicked =
                        mapelPendukungT1.includes(m.id) ||
                        mapelPendukungT2.includes(m.id);
                      return (
                        <tr
                          key={m.id}
                          className={
                            isPicked
                              ? "bg-[#F8FAFC] hover:bg-[#EBF0F7]"
                              : "hover:bg-slate-50/70"
                          }
                        >
                          <td className="py-2 pr-2 font-semibold text-[#0F172A] text-xs">
                            <span className="flex items-center gap-1.5 flex-wrap">
                              <span>{m.name}</span>
                              {isPicked && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1B365D] text-white font-mono text-[8.5px] font-bold">
                                  Pendukung
                                </span>
                              )}
                            </span>
                          </td>
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <td
                              key={idx}
                              className={`py-1.5 px-1 text-center ${
                                idx === 4 ? "bg-[#F1F5F9]/70" : ""
                              }`}
                            >
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.1"
                                placeholder="0"
                                className={`w-12 text-center rounded-lg py-1 text-xs font-mono font-bold border outline-none focus:border-[#1B365D] ${
                                  idx === 4
                                    ? "bg-white border-[#3B74A8] text-[#1B365D] shadow-2xs"
                                    : "bg-slate-50 border-slate-200 text-[#0F172A]"
                                }`}
                                value={
                                  raporData[m.id]?.[idx] !== undefined &&
                                  raporData[m.id]?.[idx] !== 0
                                    ? raporData[m.id][idx]
                                    : ""
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const parsed =
                                    raw === ""
                                      ? 0
                                      : clampNumber(
                                          parseFloat(raw) || 0,
                                          0,
                                          100
                                        );
                                  const updated = [
                                    ...(raporData[m.id] || [0, 0, 0, 0, 0]),
                                  ];
                                  updated[idx] = parsed;
                                  setRaporData({
                                    ...raporData,
                                    [m.id]: updated,
                                  });
                                }}
                              />
                            </td>
                          ))}
                          <td className="py-1.5 px-2 text-center font-bold text-[#1B365D] bg-[#F8FAFC] rounded text-xs font-mono">
                            {avg > 0 ? avg.toFixed(1) : "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Input Skor TKA IRT */}
              <div className="p-4 rounded-2xl bg-[#F1F5F9] border border-[#3B74A8]/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#1B365D] uppercase tracking-wide">
                    Skor TKA Terstandarisasi Siswa (Skala 0–800)
                  </span>
                  <span className="px-2 py-0.5 bg-[#1B365D] text-white text-[10px] font-black rounded font-mono">
                    Bobot 30%
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  Estimasi peluang per prodi dihitung dari:{" "}
                  <b className="text-[#0F172A]">
                    70% Rata-rata 2 Mapel Pendukung Jurusan (skala 200–800) +
                    30% Skor TKA
                  </b>
                  .
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <input
                    type="number"
                    min={0}
                    max={800}
                    placeholder="Contoh: 740"
                    value={skorTKA}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setSkorTKA("");
                      } else {
                        const parsed = Number(raw);
                        setSkorTKA(
                          Number.isFinite(parsed)
                            ? clampNumber(parsed, 0, 800)
                            : 0
                        );
                      }
                    }}
                    className="w-36 text-center bg-white border-2 border-[#3B74A8] rounded-xl py-2 text-sm font-black text-[#1B365D] focus:border-[#1B365D] outline-none shadow-xs font-mono"
                  />
                  <span className="text-xs text-[#1B365D] font-bold">
                    Skor Baku IRT Asesmen Terstandarisasi
                  </span>
                </div>
              </div>

              {/* Catatan Konseling */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#1B365D] uppercase">
                  Catatan Pembimbing / Konselor BK:
                </label>
                <textarea
                  rows={2}
                  value={catatanKonseling}
                  onChange={(e) => setCatatanKonseling(e.target.value)}
                  placeholder="Tuliskan catatan linearitas mapel, tren nilai semester 1–5, atau strategi urutan pilihan prodi..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:border-[#1B365D] outline-none text-[#0F172A]"
                />
              </div>

              {/* Ringkasan Indeks Eligible & Tombol Lanjut ke Laporan 2 Lembar A4 */}
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0F172A]">
                    Indeks Eligible (Referensi Semua Mapel):{" "}
                    <span className="text-[#1B365D] font-black font-mono">
                      {grandAvgRapor > 0 ? grandAvgRapor.toFixed(1) : "-"}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Estimasi Peluang T1 / T2 (70/30):{" "}
                    <span
                      className="font-black font-mono"
                      style={{ color: getPeluangBadgeStyle(analisisT1.peluang).text }}
                    >
                      {analisisT1.peluang > 0 ? `${analisisT1.peluang}%` : "-"}
                    </span>{" "}
                    /{" "}
                    <span
                      className="font-black font-mono"
                      style={{ color: getPeluangBadgeStyle(analisisT2.peluang).text }}
                    >
                      {analisisT2.peluang > 0 ? `${analisisT2.peluang}%` : "-"}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleProceedToReport}
                  className="px-6 py-3 bg-[#1B365D] hover:bg-[#244675] text-white text-xs font-bold rounded-2xl transition shadow cursor-pointer flex items-center justify-center gap-2 shrink-0 border-b-2 border-[#3B74A8]"
                >
                  <BarChart3 className="w-4 h-4 text-white" />
                  <span>Buka Laporan Eksekutif 2 Halaman A4</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
