"use client";

import databaseSnbtLokal from "@/data/database_snbt.json";
import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import ModuleHeader from "@/components/ModuleHeader";
import {
  hitungTKATerbobot,
  hitungPeluangSigmoid,
  normalisasiSkorTKA,
  getFaktorITKFromKlaster,
  getBetaRankingParalel,
  type SkalaTKA,
} from "@/lib/peluang-engine";
import {
  Search,
  BookOpen,
  X,
  ArrowRight,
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
  tkaTerbobot: number;
  jumlahCocokTKA: 0 | 1 | 2;
  betaTKA: number;
  adaBottleneckTKA: boolean;
  tkaSource: "5mapel" | "legacy" | "none";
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

const MAPEL_IPA: MapelItem[] = [
  { id: "mtk_umum", name: "Matematika Umum" },
  { id: "mtk_lanjut", name: "Matematika Tingkat Lanjut" },
  { id: "fisika", name: "Fisika" },
  { id: "kimia", name: "Kimia" },
  { id: "biologi", name: "Biologi" },
  { id: "bindo", name: "Bahasa Indonesia" },
  { id: "bing", name: "Bahasa Inggris" },
];

const MAPEL_IPS: MapelItem[] = [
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

const TKA_WAJIB_MAPEL = [
  "Bahasa Indonesia",
  "Matematika",
  "Bahasa Inggris",
] as const;

const TKA_PILIHAN_OPTIONS = Array.from(
  new Set(
    [...MAPEL_IPA, ...MAPEL_IPS]
      .map((m) => m.name)
      .filter(
        (name) =>
          name !== "Bahasa Indonesia" &&
          name !== "Matematika Umum" &&
          name !== "Bahasa Inggris"
      )
  )
);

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

// Sumber tunggal estimasi ambang agar selaras 100% dengan analisis SNBP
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

const getPeluangBadgeStyle = (peluang: number) => {
  if (peluang <= 0) {
    return {
      label: "Belum Lengkap",
      text: "#475569",
      bg: "#F8FAFC",
      border: "#CBD5E1",
    };
  }
  if (peluang >= 65) {
    return {
      label: "Realistis",
      text: "#0F5132",
      bg: "#F8FAFC",
      border: "#CBD5E1",
    };
  }
  if (peluang >= 40) {
    return {
      label: "Moderat",
      text: "#8A4B08",
      bg: "#F8FAFC",
      border: "#CBD5E1",
    };
  }
  return {
    label: "Sangat Ketat",
    text: "#842029",
    bg: "#F8FAFC",
    border: "#CBD5E1",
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
  const [rumpun, setRumpun] = useState<"IPA" | "IPS">("IPA");
  const [skorTKA, setSkorTKA] = useState<number | "">(""); // Fallback legacy
  const [tkaSkala, setTkaSkala] = useState<SkalaTKA>("100");
  const [tkaWajib, setTkaWajib] = useState<Record<string, number | "">>({
    "Bahasa Indonesia": "",
    Matematika: "",
    "Bahasa Inggris": "",
  });
  const [tkaPilihan, setTkaPilihan] = useState<
    [
      { mapel: string; nilai: number | "" },
      { mapel: string; nilai: number | "" }
    ]
  >([
    { mapel: "", nilai: "" },
    { mapel: "", nilai: "" },
  ]);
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
  const activeMapelList = rumpun === "IPA" ? MAPEL_IPA : MAPEL_IPS;
  const [raporData, setRaporData] = useState<Record<string, number[]>>({});

  const handleRumpunChange = (nextRumpun: "IPA" | "IPS") => {
    setRumpun(nextRumpun);
    const nextList = nextRumpun === "IPA" ? MAPEL_IPA : MAPEL_IPS;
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

    const presetIPA: Record<string, number[]> = {
      mtk_umum: [88, 89, 89, 90, 91],
      mtk_lanjut: [85, 86, 85, 87, 88],
      fisika: [83, 84, 85, 86, 86],
      kimia: [84, 87, 88, 91, 93],
      biologi: [86, 88, 90, 92, 94],
      bindo: [87, 88, 87, 89, 90],
      bing: [89, 90, 91, 90, 92],
    };
    const presetIPS: Record<string, number[]> = {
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
    const sourcePreset = rumpun === "IPA" ? presetIPA : presetIPS;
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
    setTkaSkala("100");
    if (hasBio && hasKim) {
      setTkaWajib({
        "Bahasa Indonesia": 84,
        Matematika: 88,
        "Bahasa Inggris": 86,
      });
      setTkaPilihan([
        { mapel: "Biologi", nilai: 91 },
        { mapel: "Kimia", nilai: 89 },
      ]);
    } else {
      const p1Opt =
        activeMapelList.find((m) => m.id === "ekonomi")?.name ||
        TKA_PILIHAN_OPTIONS[0];
      const p2Opt =
        activeMapelList.find((m) => m.id === "sosiologi")?.name ||
        TKA_PILIHAN_OPTIONS[1];
      setTkaWajib({
        "Bahasa Indonesia": 85,
        Matematika: 82,
        "Bahasa Inggris": 87,
      });
      setTkaPilihan([
        { mapel: p1Opt, nilai: 90 },
        { mapel: p2Opt, nilai: 88 },
      ]);
    }
    setSkorTKA("");
    setCatatanKonseling(
      "Nilai pada mata pelajaran pendukung menunjukkan perkembangan yang baik dari semester 1 sampai semester 5. Fokuskan belajar pada kestabilan nilai semester akhir, sekaligus mulai rutin berlatih soal SNBT sebagai jalur cadangan."
    );
  };

  const handleResetRapor = () => {
    setRaporData({});
    setSkorTKA("");
    setTkaSkala("100");
    setTkaWajib({
      "Bahasa Indonesia": "",
      Matematika: "",
      "Bahasa Inggris": "",
    });
    setTkaPilihan([
      { mapel: "", nilai: "" },
      { mapel: "", nilai: "" },
    ]);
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

  const numericTKALegacy =
    typeof skorTKA === "number" && Number.isFinite(skorTKA)
      ? clampNumber(skorTKA, 0, 800)
      : 0;

  const tkaItems = useMemo(() => {
    const list: { mapel: string; nilai: number }[] = [];
    TKA_WAJIB_MAPEL.forEach((mapel) => {
      const raw = tkaWajib[mapel];
      if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
        list.push({ mapel, nilai: raw });
      }
    });
    tkaPilihan.forEach((p) => {
      if (
        p.mapel.trim() &&
        typeof p.nilai === "number" &&
        Number.isFinite(p.nilai) &&
        p.nilai > 0
      ) {
        list.push({ mapel: p.mapel.trim(), nilai: p.nilai });
      }
    });
    return list;
  }, [tkaWajib, tkaPilihan]);

  const tkaSummary = useMemo(
    () =>
      hitungTKATerbobot({
        items: tkaItems,
        skala: tkaSkala,
        targetP1: "",
        targetP2: "",
      }),
    [tkaItems, tkaSkala]
  );

  // Konversi rapor referensi ke IRT (disimpan untuk kompatibilitas laporan lama)
  const raporIRT =
    grandAvgRapor > 0 ? Math.round(200 + (grandAvgRapor / 100) * 600) : 0;

  // 7. ENGINE PELUANG SNBP PER TARGET: 70% 2 MAPEL PENDUKUNG (IRT) + 30% TKA TERBOBOT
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

    // Hitung TKA terbobot 5 mapel terhadap P1 & P2 target (fallback ke legacy skorTKA)
    const tkaCalc = hitungTKATerbobot({
      items: tkaItems,
      skala: tkaSkala,
      targetP1: p1Name,
      targetP2: p2Name,
    });
    let tkaTerbobot = 0;
    let jumlahCocokTKA: 0 | 1 | 2 = 0;
    let betaTKA = 0;
    let adaBottleneckTKA = false;
    let tkaSource: "5mapel" | "legacy" | "none" = "none";

    if (tkaCalc.jumlahValid > 0) {
      tkaTerbobot = tkaCalc.tkaTerbobot800;
      jumlahCocokTKA = tkaCalc.jumlahCocok;
      betaTKA = tkaCalc.betaTKA;
      adaBottleneckTKA = tkaCalc.adaBottleneck;
      tkaSource = "5mapel";
    } else if (numericTKALegacy > 0) {
      tkaTerbobot = normalisasiSkorTKA(numericTKALegacy, "800");
      tkaSource = "legacy";
    }

    // Indikator Tren Rapor Jurusan (Sem. 5 vs Sem. 1)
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

    // Kelengkapan wajib untuk kalkulasi 70/30
    const isLengkap =
      Boolean(target) && mapelPendukungIRT > 0 && tkaTerbobot > 0;
    const kontribusiPendukung = isLengkap
      ? Number((0.7 * mapelPendukungIRT).toFixed(1))
      : 0;
    const kontribusiTKA = isLengkap
      ? Number((0.3 * tkaTerbobot).toFixed(1))
      : 0;
    const modalSNBP = isLengkap
      ? Math.round(0.7 * mapelPendukungIRT + 0.3 * tkaTerbobot)
      : 0;
    const gap = isLengkap && ambangEst > 0 ? modalSNBP - ambangEst : null;
    const peluang =
      isLengkap && gap !== null
        ? hitungPeluangSigmoid({
            gapDasar: gap,
            betaPerforma:
              trenDelta !== null
                ? Math.max(-10, Math.min(10, Math.round(trenDelta)))
                : 0,
            betaBonus: getBetaRankingParalel(rankingParalel),
            betaTKA,
            faktorITK: getFaktorITKFromKlaster(klaster),
            betaUrutan: isPilihan2 ? -10 : 0,
            sensitivitas: 32,
            min: 5,
            max: 92,
          })
        : 0;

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
      tkaTerbobot,
      jumlahCocokTKA,
      betaTKA,
      adaBottleneckTKA,
      tkaSource,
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
    [
      target1,
      mapelPendukungT1,
      raporData,
      activeMapelList,
      tkaItems,
      tkaSkala,
      numericTKALegacy,
      rankingParalel,
    ]
  );

  const analisisT2 = useMemo(
    () => analyzeTarget(target2, mapelPendukungT2, true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      target2,
      mapelPendukungT2,
      raporData,
      activeMapelList,
      tkaItems,
      tkaSkala,
      numericTKALegacy,
      rankingParalel,
    ]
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
      skorTKA:
        analisisT1.tkaTerbobot > 0
          ? analisisT1.tkaTerbobot
          : tkaSummary.rataBiasa800 || numericTKALegacy,
      tkaDetail:
        tkaSummary.jumlahValid > 0
          ? {
              skala: tkaSkala,
              wajib: TKA_WAJIB_MAPEL.map((mapel) => ({
                mapel,
                nilai: typeof tkaWajib[mapel] === "number" ? tkaWajib[mapel] : 0,
              })),
              pilihan: tkaPilihan.map((p) => ({
                mapel: p.mapel,
                nilai: typeof p.nilai === "number" ? p.nilai : 0,
              })),
              rataBiasaAsli: tkaSummary.rataBiasaAsli,
              rataBiasa800: tkaSummary.rataBiasa800,
            }
          : null,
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
        <span className="text-[11.5px] text-[#334155] font-medium tabular-nums">
          -
        </span>
      );
    }
    if (analisis.trenLabel === "Naik") {
      return (
        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold tabular-nums text-[#0F5132]">
          <TrendingUp className="w-3.5 h-3.5" />
          Naik (+{analisis.trenDelta.toFixed(1)})
        </span>
      );
    }
    if (analisis.trenLabel === "Turun") {
      return (
        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold tabular-nums text-[#842029]">
          <TrendingDown className="w-3.5 h-3.5" />
          Turun ({analisis.trenDelta.toFixed(1)})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold tabular-nums text-[#334155]">
        <Minus className="w-3.5 h-3.5" />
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
        className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3.5 flex flex-col justify-between"
        style={{
          borderTopWidth: "3px",
          borderTopColor: isPrimary ? "#1E4E8C" : "#5B9BD5",
        }}
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#0B1F3A]">
              {isPrimary ? "Pilihan 1 (Prioritas)" : "Pilihan 2 (Cadangan)"}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveSlot(slot);
                setShowModal(true);
              }}
              className="text-xs font-medium text-[#1E4E8C] hover:text-[#163B6B] inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{target ? "Ubah Prodi" : "Pilih dari Database"}</span>
            </button>
          </div>

          {target ? (
            <div className="bg-white px-3.5 py-2.5 rounded-lg border border-slate-200 space-y-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[10px] font-semibold shrink-0">
                  {target.jenjang || "S1"}
                </span>
                <span className="text-[13px] font-semibold text-[#0B1F3A] truncate">
                  {target.prodi}
                </span>
              </div>
              <p className="text-[11.5px] text-[#334155]">{target.kampus}</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveSlot(slot);
                setShowModal(true);
              }}
              className="w-full p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:border-[#1E4E8C] hover:bg-[#EEF4FA]/50 text-center text-[13px] font-medium text-[#334155] transition-colors cursor-pointer"
            >
              + Belum dipilih, klik untuk memilih Pilihan {slot}
            </button>
          )}

          {/* Dropdown 2 Mapel Pendukung Jurusan (P1 & P2) */}
          <div className="space-y-2">
            <span className="text-[12px] font-medium text-[#334155] block">
              Dua Mapel Pendukung Jurusan (Bobot 70%)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] text-[#334155] mb-1">
                  Mapel Pendukung 1 (P1)
                </label>
                <select
                  value={selectedPair[0]}
                  onChange={(e) =>
                    setSelectedPair([e.target.value, selectedPair[1]])
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                >
                  <option value="">Pilih P1</option>
                  {activeMapelList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] text-[#334155] mb-1">
                  Mapel Pendukung 2 (P2)
                </label>
                <select
                  value={selectedPair[1]}
                  onChange={(e) =>
                    setSelectedPair([selectedPair[0], e.target.value])
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                >
                  <option value="">Pilih P2</option>
                  {activeMapelList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Rincian Peta Persaingan & Komponen 70/30 */}
        <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px]">
            <div className="flex justify-between gap-1">
              <span className="text-[#334155] truncate">
                P1{analisis.p1Name ? ` (${analisis.p1Name})` : ""}:
              </span>
              <span className="font-semibold text-[#0B1F3A] tabular-nums shrink-0">
                {analisis.avgP1 > 0 ? analisis.avgP1.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#334155] truncate">
                P2{analisis.p2Name ? ` (${analisis.p2Name})` : ""}:
              </span>
              <span className="font-semibold text-[#0B1F3A] tabular-nums shrink-0">
                {analisis.avgP2 > 0 ? analisis.avgP2.toFixed(1) : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#334155]">70% Pendukung:</span>
              <span className="font-semibold text-[#1E4E8C] tabular-nums">
                {analisis.isLengkap
                  ? `${analisis.kontribusiPendukung.toFixed(1)} (${analisis.mapelPendukungIRT})`
                  : "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#334155]">30% TKA:</span>
              <span className="font-semibold text-[#1E4E8C] tabular-nums">
                {analisis.isLengkap ? analisis.kontribusiTKA.toFixed(1) : "-"}
              </span>
            </div>
            {analisis.tkaSource === "5mapel" && (
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1 mt-0.5 border-t border-slate-100 text-[11px] tabular-nums">
                <span className="text-[#334155]">
                  TKA Terbobot:{" "}
                  <strong className="text-[#0B1F3A]">
                    {analisis.tkaTerbobot}
                  </strong>{" "}
                  ({analisis.jumlahCocokTKA}/2 linear)
                </span>
                <span
                  className="font-semibold"
                  style={{
                    color:
                      analisis.betaTKA > 0
                        ? "#0F5132"
                        : analisis.betaTKA < 0
                        ? "#842029"
                        : "#334155",
                  }}
                >
                  &beta;_TKA:{" "}
                  {analisis.betaTKA > 0
                    ? `+${analisis.betaTKA}`
                    : analisis.betaTKA}
                  {analisis.adaBottleneckTKA ? " (ada nilai rendah)" : ""}
                </span>
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
            <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-lg py-1.5 px-1">
              <span className="text-[#334155] block text-[10px]">
                Modal 70/30
              </span>
              <strong className="text-[#0B1F3A] text-[13px] tabular-nums">
                {analisis.modalSNBP > 0 ? analisis.modalSNBP : "-"}
              </strong>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-lg py-1.5 px-1">
              <span className="text-[#334155] block text-[10px]">
                Ambang Est.
              </span>
              <strong className="text-[#1E4E8C] text-[13px] tabular-nums">
                {analisis.ambangEst > 0 ? analisis.ambangEst : "-"}
              </strong>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-lg py-1.5 px-1">
              <span className="text-[#334155] block text-[10px]">Klaster</span>
              <strong className="text-[#0B1F3A] text-[13px] tabular-nums">
                {analisis.klaster}
              </strong>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-lg py-1.5 px-1">
              <span className="text-[#334155] block text-[10px]">Peluang</span>
              <strong
                className="text-[13px] tabular-nums"
                style={{ color: badge.text }}
              >
                {analisis.peluang > 0 ? `${analisis.peluang}%` : "-"}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#334155] tabular-nums">
            <span>
              Keketatan:{" "}
              <strong className="text-[#0B1F3A]">
                {analisis.itk > 0 ? `${analisis.itk.toFixed(2)}%` : "-"}
              </strong>
              {analisis.rasioPeminat > 0 ? ` (1:${analisis.rasioPeminat})` : ""}
            </span>
            <span>
              Selisih:{" "}
              <strong
                style={{
                  color:
                    analisis.gap === null
                      ? "#475569"
                      : analisis.gap >= 0
                      ? "#0F5132"
                      : "#842029",
                }}
              >
                {analisis.gap === null
                  ? "-"
                  : `${analisis.gap >= 0 ? "+" : ""}${analisis.gap}`}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="text-[11.5px] text-[#334155]">
              Tren Rapor (S5 vs S1):
            </span>
            {renderTrendBadge(analisis)}
          </div>

          {!analisis.isLengkap && (
            <p className="text-[11px] text-[#334155] pt-0.5">
              Pilih target, lengkapi dua mapel pendukung, dan isi skor TKA.
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#E7EDF4] text-[#0B1F3A] font-sans pb-12">
      {/* MODAL SEARCH DATABASE PRODI */}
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
                    Database SNBP &bull; Pilih Target{" "}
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
                  placeholder="Cari kampus (UNS, UI, UGM) atau program studi..."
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
                        Ambang: &ge; {calcAmbangEst(item)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11.5px] text-[#334155] tabular-nums">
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
                <div className="text-center py-12 text-[#334155] text-[13px]">
                  Program studi tidak ditemukan. Periksa kata kunci pencarian
                  Anda.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL-WIDTH NAVBAR & HERO */}
      <ModuleHeader
        activeModule="snbp"
        badge="JALUR 01 · SELEKSI PRESTASI NASIONAL"
        title="Analisis Mapel Pendukung & Rasionalisasi SNBP"
        subtitle="Pemetaan peluang berbasis 70% dua mapel pendukung jurusan (P1 & P2, skala 200–800) dan 30% skor TKA. Rata-rata seluruh mapel dipisah sebagai Indeks Eligible."
        onReset={handleResetRapor}
        onLoadSample={handleIsiContohRapor}
      />

      {/* KONTEN UTAMA MODUL SNBP */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-5 space-y-5">

        {/* KARTU 1: IDENTITAS SISWA & KELOMPOK BELAJAR */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
              Identitas Siswa &amp; Kelompok Belajar
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5">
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

            <div className="md:col-span-2">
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

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#1E4E8C] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kelompok Rumpun
              </label>
              <select
                value={rumpun}
                onChange={(e) =>
                  handleRumpunChange(e.target.value as "IPA" | "IPS")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              >
                <option value="IPA">IPA (Ilmu Pengetahuan Alam)</option>
                <option value="IPS">IPS (Ilmu Pengetahuan Sosial)</option>
              </select>
            </div>
          </div>
        </section>

        {/* KARTU 2: TARGET PRODI & 2 MAPEL PENDUKUNG (2 KOLOM SEJAJAR) */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                Target Prodi &amp; 2 Mapel Pendukung (70/30)
              </h2>
            </div>
            <span className="text-xs text-[#334155]">
              Pilih program studi dan dua mapel pendukung untuk masing-masing
              pilihan
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
          </div>

          {showUrutanWarning && (
            <div
              className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[#0B1F3A] text-[12.5px] flex items-start gap-2.5 leading-relaxed"
              style={{ borderLeft: "3px solid #8A4B08" }}
            >
              <AlertTriangle className="w-4 h-4 text-[#8A4B08] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#8A4B08]">
                  Catatan Urutan Pilihan:
                </strong>{" "}
                Keketatan Pilihan 2 ({analisisT2.itk.toFixed(2)}%) lebih ketat
                dibanding Pilihan 1 ({analisisT1.itk.toFixed(2)}%).
                Pertimbangkan menyesuaikan urutan kedua pilihan sebelum
                pendaftaran.
              </span>
            </div>
          )}
        </section>

        {/* KARTU 3: NILAI RAPOR SEMESTER 1-5 & SKOR TKA */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                Nilai Rapor Semester 1–5 &amp; Skor TKA
              </h2>
            </div>
            <span className="text-xs text-[#334155]">
              Kurikulum Merdeka ({rumpun}) &bull; Skala nilai 0–100
            </span>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[600px] text-left text-[13px] border-collapse">
              <thead>
                <tr className="border-b-2 border-[#1E4E8C] text-[#0B1F3A] text-[12px]">
                  <th className="py-2.5 pr-3 font-semibold w-52">
                    Mata Pelajaran
                  </th>
                  <th className="py-2.5 px-1.5 text-center font-semibold">
                    Smt 1
                  </th>
                  <th className="py-2.5 px-1.5 text-center font-semibold">
                    Smt 2
                  </th>
                  <th className="py-2.5 px-1.5 text-center font-semibold">
                    Smt 3
                  </th>
                  <th className="py-2.5 px-1.5 text-center font-semibold">
                    Smt 4
                  </th>
                  <th className="py-2.5 px-1.5 text-center font-semibold text-[#1E4E8C] bg-[#F8FAFC]">
                    Smt 5
                  </th>
                  <th className="py-2.5 px-2.5 text-center font-semibold text-[#1E4E8C] bg-[#F8FAFC]">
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
                        isPicked ? "bg-[#EEF4FA]/35" : "hover:bg-slate-50/70"
                      }
                    >
                      <td className="py-2 pr-3 font-medium text-[#0B1F3A]">
                        <span className="flex items-center gap-2 flex-wrap">
                          <span>{m.name}</span>
                          {isPicked && (
                            <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[10px] font-semibold">
                              Pendukung
                            </span>
                          )}
                        </span>
                      </td>
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <td
                          key={idx}
                          className={`py-1.5 px-1.5 text-center ${
                            idx === 4 ? "bg-[#F8FAFC]" : ""
                          }`}
                        >
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.1"
                            placeholder="0"
                            className={`w-16 text-center rounded-lg py-1.5 px-1 text-[13px] font-semibold tabular-nums border focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15 ${
                              idx === 4
                                ? "bg-white border-[#5B9BD5] text-[#1E4E8C]"
                                : "bg-white border-slate-300 text-[#0B1F3A]"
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
                                  : clampNumber(parseFloat(raw) || 0, 0, 100);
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
                      <td className="py-1.5 px-2.5 text-center font-bold text-[#1E4E8C] bg-[#F8FAFC] tabular-nums">
                        {avg > 0 ? avg.toFixed(1) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 pt-1">
            {/* Panel Nilai 5 Mapel TKA (3 Wajib + 2 Pilihan) */}
            <div className="relative overflow-hidden p-4 rounded-xl bg-[#F8FAFC] border border-[#C2CEDD] space-y-3.5 pl-5">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1 bg-[#0F294A]"
              />
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 w-1 h-[30%] bg-[#C59B27]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13.5px] font-bold text-[#0B1F3A]">
                    Nilai 5 Mata Pelajaran TKA
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#EEF4FA] border border-[#CBD5E1] text-[#0F294A] text-[11px] font-semibold">
                    Bobot 30%
                  </span>
                </div>

                {/* Toggle Skala */}
                <div className="inline-flex items-center bg-white border border-[#C2CEDD] p-0.5 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setTkaSkala("100")}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      tkaSkala === "100"
                        ? "bg-[#0F294A] text-white"
                        : "text-[#334155] hover:text-[#0F294A]"
                    }`}
                  >
                    Skala 0–100
                  </button>
                  <button
                    type="button"
                    onClick={() => setTkaSkala("800")}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      tkaSkala === "800"
                        ? "bg-[#0F294A] text-white"
                        : "text-[#334155] hover:text-[#0F294A]"
                    }`}
                  >
                    Skala 200–800
                  </button>
                </div>
              </div>

              {/* 3 Mapel Wajib */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-semibold text-[#334155] block">
                  3 Mata Pelajaran Wajib
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {TKA_WAJIB_MAPEL.map((mapel) => (
                    <div key={mapel}>
                      <label className="block text-[11.5px] text-[#1E293B] font-medium mb-1">
                        {mapel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={tkaSkala === "100" ? 100 : 800}
                        step={tkaSkala === "100" ? "0.01" : "1"}
                        placeholder={tkaSkala === "100" ? "Contoh: 85" : "Contoh: 680"}
                        value={tkaWajib[mapel] !== "" ? tkaWajib[mapel] : ""}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const maxVal = tkaSkala === "100" ? 100 : 800;
                          setTkaWajib((prev) => ({
                            ...prev,
                            [mapel]:
                              raw === ""
                                ? ""
                                : clampNumber(parseFloat(raw) || 0, 0, maxVal),
                          }));
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* 2 Mapel Pilihan TKA */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-semibold text-[#334155] block">
                  2 Mata Pelajaran Pilihan (dipilih seragam dengan P1/P2)
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-end"
                    >
                      <div className="col-span-8">
                        <label className="block text-[11.5px] text-[#1E293B] font-medium mb-1">
                          Mapel Pilihan {idx + 1}
                        </label>
                        <select
                          value={tkaPilihan[idx].mapel}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setTkaPilihan((prev) => {
                              const copy: [
                                { mapel: string; nilai: number | "" },
                                { mapel: string; nilai: number | "" }
                              ] = [{ ...prev[0] }, { ...prev[1] }];
                              copy[idx].mapel = nextVal;
                              return copy;
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                        >
                          <option value="">Pilih mapel TKA {idx + 1}</option>
                          {TKA_PILIHAN_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-4">
                        <label className="block text-[11.5px] text-[#1E293B] font-medium mb-1">
                          Skor
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={tkaSkala === "100" ? 100 : 800}
                          step={tkaSkala === "100" ? "0.01" : "1"}
                          placeholder="0"
                          value={
                            tkaPilihan[idx].nilai !== ""
                              ? tkaPilihan[idx].nilai
                              : ""
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            const maxVal = tkaSkala === "100" ? 100 : 800;
                            setTkaPilihan((prev) => {
                              const copy: [
                                { mapel: string; nilai: number | "" },
                                { mapel: string; nilai: number | "" }
                              ] = [{ ...prev[0] }, { ...prev[1] }];
                              copy[idx].nilai =
                                raw === ""
                                  ? ""
                                  : clampNumber(
                                      parseFloat(raw) || 0,
                                      0,
                                      maxVal
                                    );
                              return copy;
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13.5px] font-semibold text-[#0B1F3A] text-center tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ringkasan Rata-rata Biasa & Penjelasan Bobot 3x */}
              <div className="pt-2.5 border-t border-[#CFD9E6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
                <span className="text-[#0B1F3A] font-semibold tabular-nums">
                  Rata-rata Biasa:{" "}
                  {tkaSummary.jumlahValid > 0
                    ? tkaSkala === "100"
                      ? `${tkaSummary.rataBiasaAsli} (konversi 200–800: ${tkaSummary.rataBiasa800})`
                      : `${tkaSummary.rataBiasa800}`
                    : "-"}
                </span>
                <span className="text-[11.5px] text-[#334155]">
                  Bobot tiap mapel menyesuaikan otomatis pada masing-masing
                  Pilihan 1 dan Pilihan 2 (bobot 3× untuk mapel yang sama dengan
                  P1/P2 target).
                </span>
              </div>
            </div>

            {/* Catatan Pembimbing BK tanpa ikon resize */}
            <div className="flex flex-col">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Catatan Pembimbing / Konselor BK
              </label>
              <textarea
                rows={3}
                value={catatanKonseling}
                onChange={(e) => setCatatanKonseling(e.target.value)}
                placeholder="Tuliskan catatan kesesuaian mapel, perkembangan nilai semester 1–5, atau saran urutan pilihan prodi..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13px] text-[#0B1F3A] resize-none focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>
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
                Indeks Eligible (Semua Mapel)
              </span>
              <p className="text-2xl font-bold tabular-nums text-[#0B1F3A] mt-0.5">
                {grandAvgRapor > 0 ? grandAvgRapor.toFixed(1) : "-"}
              </p>
              <span className="text-[11px] text-[#334155]">
                Referensi pemeringkatan sekolah
              </span>
            </div>

            <div
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
              style={{ borderLeft: "3px solid #5B9BD5" }}
            >
              <span className="text-[12px] font-medium text-[#334155] block">
                Estimasi Peluang Pilihan 1
              </span>
              <p
                className="text-2xl font-bold tabular-nums mt-0.5"
                style={{
                  color:
                    analisisT1.peluang > 0
                      ? getPeluangBadgeStyle(analisisT1.peluang).text
                      : "#0F172A",
                }}
              >
                {analisisT1.peluang > 0 ? `${analisisT1.peluang}%` : "-"}
              </p>
              <span className="text-[11px] text-[#334155] tabular-nums">
                Modal 70/30:{" "}
                {analisisT1.modalSNBP > 0 ? analisisT1.modalSNBP : "-"}
              </span>
            </div>

            <div
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
              style={{ borderLeft: "3px solid #1E4E8C" }}
            >
              <span className="text-[12px] font-medium text-[#334155] block">
                Estimasi Peluang Pilihan 2
              </span>
              <p
                className="text-2xl font-bold tabular-nums mt-0.5"
                style={{
                  color:
                    analisisT2.peluang > 0
                      ? getPeluangBadgeStyle(analisisT2.peluang).text
                      : "#0F172A",
                }}
              >
                {analisisT2.peluang > 0 ? `${analisisT2.peluang}%` : "-"}
              </p>
              <span className="text-[11px] text-[#334155] tabular-nums">
                Modal 70/30:{" "}
                {analisisT2.modalSNBP > 0 ? analisisT2.modalSNBP : "-"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleProceedToReport}
            className="w-full py-3 px-5 bg-[#0F294A] hover:bg-[#1E4E8C] text-white text-[13.5px] font-semibold rounded-lg transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Buka Laporan Pemetaan SNBP (2 Hal. A4)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        <p className="text-[11.5px] text-[#334155] text-center">
          Estimasi pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta, bukan
          rumus resmi SNPMB/PTN maupun jaminan kelulusan.
        </p>
      </main>
    </div>
  );
}
