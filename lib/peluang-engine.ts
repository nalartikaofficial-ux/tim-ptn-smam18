// Engine pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta
// Fungsi murni (tanpa efek samping) untuk normalisasi TKA 5 mapel & sigmoid peluang.

export type SkalaTKA = "100" | "800";

export interface TKAInputItem {
  mapel: string;
  nilai: number;
}

export interface TKARincianItem {
  mapel: string;
  nilaiAsli: number;
  skor800: number;
  bobot: 1 | 3;
  cocok: boolean;
}

export interface TKATerbobotResult {
  rataBiasaAsli: number;
  rataBiasa800: number;
  tkaTerbobot800: number;
  jumlahValid: number;
  jumlahCocok: 0 | 1 | 2;
  betaLinearitas: number;
  adaBottleneck: boolean;
  betaBottleneck: number;
  betaTKA: number;
  rincian: TKARincianItem[];
}

export interface SigmoidPeluangParams {
  gapDasar: number;
  betaPerforma?: number;
  betaBonus?: number;
  betaTKA?: number;
  faktorITK?: number;
  betaUrutan?: number;
  sensitivitas?: number;
  min?: number;
  max?: number;
}

// Daftar alias kanonis agar pencocokan nama mapel TKA <-> P1/P2 akurat 100%
// Matematika Wajib/Umum dipisahkan tegas dari Matematika Tingkat Lanjut.
const MAPEL_ALIAS_MAP: Record<string, string> = {
  // Matematika Umum / Wajib
  matematika: "matematika_umum",
  "matematika umum": "matematika_umum",
  "matematika wajib": "matematika_umum",
  "mtk umum": "matematika_umum",
  "mtk wajib": "matematika_umum",
  mtk: "matematika_umum",
  mtk_umum: "matematika_umum",

  // Matematika Tingkat Lanjut
  "matematika tingkat lanjut": "matematika_lanjut",
  "matematika lanjut": "matematika_lanjut",
  "matematika tl": "matematika_lanjut",
  "mat tl": "matematika_lanjut",
  "mtk lanjut": "matematika_lanjut",
  "mtk tl": "matematika_lanjut",
  "mtk tingkat lanjut": "matematika_lanjut",
  mtk_lanjut: "matematika_lanjut",

  // Bahasa Indonesia
  "bahasa indonesia": "bahasa_indonesia",
  "b. indonesia": "bahasa_indonesia",
  "b indonesia": "bahasa_indonesia",
  "b.indo": "bahasa_indonesia",
  "bahasa indo": "bahasa_indonesia",
  bindo: "bahasa_indonesia",

  // Bahasa Inggris
  "bahasa inggris": "bahasa_inggris",
  "b. inggris": "bahasa_inggris",
  "b inggris": "bahasa_inggris",
  "b.ing": "bahasa_inggris",
  "bahasa ing": "bahasa_inggris",
  bing: "bahasa_inggris",

  // Mapel IPA
  fisika: "fisika",
  kimia: "kimia",
  biologi: "biologi",

  // Mapel IPS
  ekonomi: "ekonomi",
  sosiologi: "sosiologi",
  geografi: "geografi",
  sejarah: "sejarah",
  "sejarah indonesia": "sejarah",
  "sejarah wajib": "sejarah",
  "sejarah tingkat lanjut": "sejarah_lanjut",
  "sejarah lanjut": "sejarah_lanjut",
  "sejarah tl": "sejarah_lanjut",
  sejarah_lanjut: "sejarah_lanjut",
  "pendidikan pancasila / pkn": "ppkn",
  "pendidikan pancasila": "ppkn",
  "pendidikan kewarganegaraan": "ppkn",
  ppkn: "ppkn",
  pkn: "ppkn",
};

export function canonicalizeMapel(name: string): string {
  const cleaned = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (!cleaned) return "";
  return MAPEL_ALIAS_MAP[cleaned] || cleaned;
}

export function normalisasiSkorTKA(nilai: number, skala: SkalaTKA): number {
  const num = Number(nilai);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (skala === "100") {
    return Math.min(
      800,
      Math.max(200, Math.round(200 + (Math.min(100, num) / 100) * 600))
    );
  }
  return Math.min(800, Math.max(200, Math.round(num)));
}

export function hitungTKATerbobot(params: {
  items: TKAInputItem[];
  skala: SkalaTKA;
  targetP1: string;
  targetP2: string;
}): TKATerbobotResult {
  const { items, skala, targetP1, targetP2 } = params;
  const keyP1 = canonicalizeMapel(targetP1);
  const keyP2 = canonicalizeMapel(targetP2);

  const validItems = items
    .map((it) => ({
      mapel: String(it.mapel || "").trim(),
      nilai: Number(it.nilai),
    }))
    .filter((it) => it.mapel.length > 0 && Number.isFinite(it.nilai) && it.nilai > 0);

  if (validItems.length === 0) {
    return {
      rataBiasaAsli: 0,
      rataBiasa800: 0,
      tkaTerbobot800: 0,
      jumlahValid: 0,
      jumlahCocok: 0,
      betaLinearitas: 0,
      adaBottleneck: false,
      betaBottleneck: 0,
      betaTKA: 0,
      rincian: [],
    };
  }

  let sumAsli = 0;
  let sum800 = 0;
  let sumWeighted = 0;
  let sumWeight = 0;
  let p1Matched = false;
  let p2Matched = false;
  let adaBottleneck = false;
  const matchedScores800: number[] = [];

  const rincian: TKARincianItem[] = validItems.map((it) => {
    const key = canonicalizeMapel(it.mapel);
    const skor800 = normalisasiSkorTKA(it.nilai, skala);
    const matchP1 = Boolean(keyP1) && key === keyP1;
    const matchP2 = Boolean(keyP2) && key === keyP2;
    const cocok = matchP1 || matchP2;
    const bobot: 1 | 3 = cocok ? 3 : 1;

    if (matchP1) p1Matched = true;
    if (matchP2) p2Matched = true;
    if (cocok) matchedScores800.push(skor800);
    if (skor800 < 500) adaBottleneck = true;

    sumAsli += it.nilai;
    sum800 += skor800;
    sumWeighted += bobot * skor800;
    sumWeight += bobot;

    return {
      mapel: it.mapel,
      nilaiAsli: it.nilai,
      skor800,
      bobot,
      cocok,
    };
  });

  // Hitung unik dari target P1/P2 yang terwakili
  const uniqueTargets = new Set<string>();
  if (p1Matched && keyP1) uniqueTargets.add(keyP1);
  if (p2Matched && keyP2) uniqueTargets.add(keyP2);
  const jumlahCocok = Math.min(2, uniqueTargets.size) as 0 | 1 | 2;

  const rataBiasaAsli = Number((sumAsli / validItems.length).toFixed(2));
  const rataBiasa800 = Math.round(sum800 / validItems.length);
  const tkaTerbobot800 =
    sumWeight > 0 ? Math.round(sumWeighted / sumWeight) : 0;

  let betaLinearitas = 0;
  if (jumlahCocok === 2 && matchedScores800.every((s) => s >= 650)) {
    betaLinearitas = 4;
  } else if (jumlahCocok === 0 && validItems.length >= 4) {
    betaLinearitas = -4;
  }

  const betaBottleneck = adaBottleneck ? -6 : 0;
  const betaTKA = Math.max(-10, Math.min(4, betaLinearitas + betaBottleneck));

  return {
    rataBiasaAsli,
    rataBiasa800,
    tkaTerbobot800,
    jumlahValid: validItems.length,
    jumlahCocok,
    betaLinearitas,
    adaBottleneck,
    betaBottleneck,
    betaTKA,
    rincian,
  };
}

export function getFaktorITKFromKlaster(klaster: string): number {
  switch (klaster) {
    case "A1":
      return -12;
    case "A2":
      return -7;
    case "A3":
      return -3;
    case "B":
      return 0;
    case "C":
      return 4;
    case "D":
      return 7;
    default:
      return 0;
  }
}

export function getBetaRankingParalel(ranking: number | "" | null | undefined): number {
  const r = Number(ranking);
  if (!Number.isFinite(r) || r <= 0) return 0;
  if (r <= 5) return 3;
  if (r <= 15) return 2;
  if (r <= 30) return 1;
  return 0;
}

export function hitungPeluangSigmoid(params: SigmoidPeluangParams): number {
  const {
    gapDasar,
    betaPerforma = 0,
    betaBonus = 0,
    betaTKA = 0,
    faktorITK = 0,
    betaUrutan = 0,
    sensitivitas = 32,
    min = 5,
    max = 92,
  } = params;

  if (!Number.isFinite(gapDasar)) return 0;
  const gapEfektif = Math.round(
    gapDasar + betaPerforma + betaBonus + betaTKA + faktorITK + betaUrutan
  );
  const raw = 100 / (1 + Math.exp(-gapEfektif / (sensitivitas || 32)));
  return Math.min(max, Math.max(min, Math.round(raw)));
}
