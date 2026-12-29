"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Printer,
  ArrowLeft,
  Target,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Award,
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
  ambangEst?: number;
  gap?: number | null;
  dayaTampung?: number;
  peminat?: number;
  rasioPeminat?: number;
  itk?: number;
  klaster?: string;
  peluang?: number;
  isLengkap?: boolean;
  trenLabel?: "Naik" | "Stabil" | "Turun" | "-";
  trenDelta?: number | null;
}

interface NormalizedTarget {
  p1Id: string;
  p1Name: string;
  avgP1: number;
  p2Id: string;
  p2Name: string;
  avgP2: number;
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
  indeksEligiblePerSemester?: number[];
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

const NAVY = "#0E2F5A";
const GOLD = "#C59B27";
const GOLD_LIGHT = "#D4A943";
const GOLD_SOFT = "#FDF8EB";
const SLATE_LINE = "#64748B";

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

// Sumber tunggal ambang estimasi — sama persis dengan calcAmbangEst di app/snbp/page.tsx
const calcAmbangEstFallback = (target: ProdiReport | null): number => {
  if (!target) return 0;
  const daya = safeNumber(target.dayaTampung);
  const peminat = safeNumber(target.peminat);
  const rasio = peminat > 0 ? daya / peminat : 0.05;
  let baseBenchmark =
    safeNumber(target.passingGrade) > 0 ? safeNumber(target.passingGrade) : 680;
  if (rasio < 0.03) baseBenchmark += 15;
  else if (rasio > 0.15) baseBenchmark -= 15;
  return Math.round(baseBenchmark);
};

const getStatusStyle = (peluang: number) => {
  if (peluang <= 0) {
    return {
      label: "Belum Lengkap",
      color: "#64748B",
      bg: "#F1F5F9",
      border: "#CBD5E1",
      bar: "#CBD5E1",
    };
  }
  if (peluang >= 65) {
    return {
      label: "Realistis",
      color: "#1D6F5A",
      bg: "#EAF5F1",
      border: "#A7D7C5",
      bar: "#1D6F5A",
    };
  }
  if (peluang >= 40) {
    return {
      label: "Moderat",
      color: "#A16207",
      bg: "#FEF6E0",
      border: "#F3D37A",
      bar: "#C59B27",
    };
  }
  return {
    label: "Sangat Ketat",
    color: "#9F1239",
    bg: "#FDF2F4",
    border: "#F2B6C4",
    bar: "#9F1239",
  };
};

// Inline SVG: Grafik Batang Perbandingan Modal 70/30 vs Ambang Est. (Skala 200-800)
function ScoreVsThresholdSVG({
  items,
}: {
  items: {
    label: string;
    sublabel: string;
    modal: number;
    ambang: number;
    hasTarget: boolean;
  }[];
}) {
  const activeItems = items.filter((i) => i.hasTarget);
  if (activeItems.length === 0) {
    return (
      <div className="h-[115px] flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F4F7FB] text-xs text-slate-500 italic">
        Pilih target prodi untuk menampilkan perbandingan skor
      </div>
    );
  }

  const W = 680;
  const H = 148;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const minY = 200;
  const maxY = 800;
  const ticks = [200, 350, 500, 650, 800];
  const yOf = (v: number) => {
    const clamped = Math.max(minY, Math.min(maxY, v));
    return padT + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
  };
  const groupW = plotW / activeItems.length;
  const barW = Math.min(62, groupW * 0.24);
  const gapBar = 14;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik perbandingan modal siswa 70/30 terhadap estimasi ambang prodi"
    >
      {/* Horizontal grid */}
      {ticks.map((t) => {
        const y = yOf(t);
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={W - padR}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray={t === minY ? undefined : "3 3"}
            />
            <text
              x={padL - 8}
              y={y + 3.5}
              textAnchor="end"
              fontSize="9.5"
              fill="#64748B"
              fontFamily="monospace"
            >
              {t}
            </text>
          </g>
        );
      })}

      {/* Bars */}
      {activeItems.map((it, idx) => {
        const cx = padL + groupW * idx + groupW / 2;
        const xModal = cx - barW - gapBar / 2;
        const xAmbang = cx + gapBar / 2;
        const yModal = it.modal > 0 ? yOf(it.modal) : padT + plotH;
        const hModal = it.modal > 0 ? padT + plotH - yModal : 0;
        const yAmbang = it.ambang > 0 ? yOf(it.ambang) : padT + plotH;
        const hAmbang = it.ambang > 0 ? padT + plotH - yAmbang : 0;
        const shortSub =
          it.sublabel.length > 34
            ? `${it.sublabel.slice(0, 32)}…`
            : it.sublabel;

        return (
          <g key={it.label}>
            {/* Modal Bar (Navy) */}
            <rect
              x={xModal}
              y={yModal}
              width={barW}
              height={Math.max(0, hModal)}
              rx="4"
              fill={NAVY}
            />
            <text
              x={xModal + barW / 2}
              y={it.modal > 0 ? Math.max(padT + 9, yModal - 4) : padT + plotH - 4}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill={NAVY}
              fontFamily="monospace"
            >
              {it.modal > 0 ? it.modal : "-"}
            </text>

            {/* Ambang Bar (Gold) */}
            <rect
              x={xAmbang}
              y={yAmbang}
              width={barW}
              height={Math.max(0, hAmbang)}
              rx="4"
              fill={GOLD}
            />
            <text
              x={xAmbang + barW / 2}
              y={it.ambang > 0 ? Math.max(padT + 9, yAmbang - 4) : padT + plotH - 4}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#8A6914"
              fontFamily="monospace"
            >
              {it.ambang > 0 ? it.ambang : "-"}
            </text>

            {/* Label X */}
            <text
              x={cx}
              y={H - 18}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#0F172A"
            >
              {it.label}
            </text>
            <text
              x={cx}
              y={H - 6}
              textAnchor="middle"
              fontSize="8.5"
              fill="#64748B"
            >
              {shortSub}
            </text>
          </g>
        );
      })}

      {/* Base axis */}
      <line
        x1={padL}
        y1={padT + plotH}
        x2={W - padR}
        y2={padT + plotH}
        stroke="#94A3B8"
        strokeWidth="1"
      />
    </svg>
  );
}

// Inline SVG: Grafik Garis Tren Nilai Rapor S1-S5
function TrendLineChartSVG({
  title,
  p1Label,
  p1Values,
  p2Label,
  p2Values,
  eligibleValues,
  compact,
}: {
  title: string;
  p1Label: string;
  p1Values: number[];
  p2Label: string;
  p2Values: number[];
  eligibleValues: number[];
  compact?: boolean;
}) {
  const allValid = [...p1Values, ...p2Values, ...eligibleValues].filter(
    (v) => Number.isFinite(v) && v > 0
  );

  if (allValid.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-[#F4F7FB] p-4 text-center text-[11px] text-slate-500 italic">
        Belum ada data nilai semester untuk {title}.
      </div>
    );
  }

  const rawMin = Math.min(...allValid);
  const rawMax = Math.max(...allValid);
  const minY = Math.max(0, Math.floor(rawMin - 4));
  const maxY = Math.min(100, Math.max(minY + 6, Math.ceil(rawMax + 3)));

  const W = compact ? 350 : 680;
  const H = compact ? 165 : 158;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (idx: number) => padL + (idx / 4) * plotW;
  const yOf = (val: number) =>
    padT + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Number((minY + ((maxY - minY) * i) / tickCount).toFixed(0))
  );

  const buildSegments = (vals: number[]) => {
    const pts = vals
      .map((v, i) => ({ x: xOf(i), y: yOf(v), v, i }))
      .filter((p) => Number.isFinite(p.v) && p.v > 0);
    return pts;
  };

  const p1Pts = buildSegments(p1Values);
  const p2Pts = buildSegments(p2Values);
  const elPts = buildSegments(eligibleValues);

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const calcDelta = (vals: number[]) => {
    const s1 = vals[0];
    const s5 = vals[4];
    if (s1 > 0 && s5 > 0) return Number((s5 - s1).toFixed(1));
    return null;
  };

  const dP1 = calcDelta(p1Values);
  const dP2 = calcDelta(p2Values);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1 px-1">
        <span className="text-[10.5px] font-black text-[#0E2F5A] uppercase tracking-wide">
          {title}
        </span>
        <div className="flex items-center gap-2 font-mono text-[9px] font-bold">
          {dP1 !== null && (
            <span style={{ color: NAVY }}>
              ΔP1: {dP1 >= 0 ? `+${dP1.toFixed(1)}` : dP1.toFixed(1)}
            </span>
          )}
          {dP2 !== null && (
            <span style={{ color: "#8A6914" }}>
              ΔP2: {dP2 >= 0 ? `+${dP2.toFixed(1)}` : dP2.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block"
        role="img"
        aria-label={`Grafik tren nilai rapor semester 1 sampai 5 untuk ${title}`}
      >
        {/* Horizontal grid */}
        {yTicks.map((t, i) => {
          const y = yOf(t);
          return (
            <g key={`${t}-${i}`}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
                strokeDasharray={i === 0 ? undefined : "3 3"}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="8.5"
                fill="#64748B"
                fontFamily="monospace"
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* X labels */}
        {["SMT 1", "SMT 2", "SMT 3", "SMT 4", "SMT 5"].map((lbl, i) => (
          <text
            key={lbl}
            x={xOf(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill={i === 4 ? "#8A6914" : "#475569"}
            fontFamily="monospace"
          >
            {lbl}
          </text>
        ))}

        {/* Eligible Dashed Line */}
        {elPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={SLATE_LINE}
            strokeWidth="1.5"
            strokeDasharray="4 3"
            points={toPolyline(elPts)}
          />
        )}

        {/* P2 Gold Line */}
        {p2Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={GOLD}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p2Pts)}
          />
        )}

        {/* P1 Navy Line */}
        {p1Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={NAVY}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p1Pts)}
          />
        )}

        {/* Dots & Labels (avoid overlap when P1 & P2 close) */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const v1 = p1Values[idx] > 0 ? p1Values[idx] : 0;
          const v2 = p2Values[idx] > 0 ? p2Values[idx] : 0;
          const vEl = eligibleValues[idx] > 0 ? eligibleValues[idx] : 0;
          const close = v1 > 0 && v2 > 0 && Math.abs(v1 - v2) <= 2.2;
          const p1Above = !close || v1 >= v2;

          return (
            <g key={idx}>
              {vEl > 0 && (
                <circle
                  cx={xOf(idx)}
                  cy={yOf(vEl)}
                  r="2.2"
                  fill="#FFFFFF"
                  stroke={SLATE_LINE}
                  strokeWidth="1.2"
                />
              )}
              {v2 > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(v2)}
                    r="3.4"
                    fill={GOLD}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx)}
                    y={
                      p1Above && close
                        ? Math.min(padT + plotH - 2, yOf(v2) + 12)
                        : Math.max(padT + 8, yOf(v2) - 6)
                    }
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="700"
                    fill="#8A6914"
                    fontFamily="monospace"
                  >
                    {v2}
                  </text>
                </>
              )}
              {v1 > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(v1)}
                    r="3.4"
                    fill={NAVY}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx)}
                    y={
                      !p1Above && close
                        ? Math.min(padT + plotH - 2, yOf(v1) + 12)
                        : Math.max(padT + 8, yOf(v1) - 6)
                    }
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="700"
                    fill={NAVY}
                    fontFamily="monospace"
                  >
                    {v1}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-slate-600 px-1 pt-0.5 border-t border-slate-100">
        <span className="inline-flex items-center gap-1">
          <span
            className="w-3 h-0.5 inline-block rounded"
            style={{ backgroundColor: NAVY }}
          />
          <strong className="text-[#0E2F5A]">P1:</strong> {p1Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="w-3 h-0.5 inline-block rounded"
            style={{ backgroundColor: GOLD }}
          />
          <strong className="text-[#8A6914]">P2:</strong> {p2Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="w-3 border-t border-dashed inline-block"
            style={{ borderColor: SLATE_LINE }}
          />
          Indeks Eligible / Smt
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Grafik Batang Horizontal Profil Kekuatan per Mata Pelajaran
function SubjectStrengthBarSVG({
  rows,
  eligibleAvg,
}: {
  rows: { id: string; name: string; avg: number; isPendukung: boolean }[];
  eligibleAvg: number;
}) {
  const validRows = [...rows]
    .filter((r) => r.avg > 0)
    .sort((a, b) => b.avg - a.avg);

  if (validRows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-[#F4F7FB] p-3 text-center text-[11px] text-slate-500 italic">
        Belum ada rata-rata mata pelajaran untuk ditampilkan.
      </div>
    );
  }

  const rowH = 18;
  const W = 680;
  const padL = 165;
  const padR = 46;
  const padT = 18;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = validRows.length * rowH;
  const H = padT + plotH + padB;

  const minX = Math.max(0, Math.min(70, Math.floor(Math.min(...validRows.map((r) => r.avg)) - 6)));
  const maxX = 100;
  const xOf = (val: number) =>
    padL + ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX || 1)) * plotW;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik batang horizontal profil kekuatan per mata pelajaran"
    >
      {/* Background guide */}
      {[minX, Math.round((minX + maxX) / 2), maxX].map((t) => (
        <g key={t}>
          <line
            x1={xOf(t)}
            y1={padT - 2}
            x2={xOf(t)}
            y2={padT + plotH}
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <text
            x={xOf(t)}
            y={H - 4}
            textAnchor="middle"
            fontSize="8.5"
            fill="#64748B"
            fontFamily="monospace"
          >
            {t}
          </text>
        </g>
      ))}

      {/* Bars */}
      {validRows.map((r, i) => {
        const y = padT + i * rowH + 3;
        const bh = rowH - 6;
        const bw = Math.max(2, xOf(r.avg) - padL);
        const shortName =
          r.name.length > 26 ? `${r.name.slice(0, 24)}…` : r.name;

        return (
          <g key={r.id}>
            <text
              x={padL - 8}
              y={y + bh - 2}
              textAnchor="end"
              fontSize="9"
              fontWeight={r.isPendukung ? "700" : "500"}
              fill={r.isPendukung ? NAVY : "#475569"}
            >
              {shortName}
            </text>
            <rect
              x={padL}
              y={y}
              width={bw}
              height={bh}
              rx="3"
              fill={r.isPendukung ? NAVY : SLATE_LINE}
              opacity={r.isPendukung ? 1 : 0.72}
            />
            <text
              x={padL + bw + 5}
              y={y + bh - 2}
              fontSize="8.5"
              fontWeight="700"
              fill={r.isPendukung ? NAVY : "#334155"}
              fontFamily="monospace"
            >
              {r.avg.toFixed(1)}
            </text>
          </g>
        );
      })}

      {/* Indeks Eligible vertical dashed reference line */}
      {eligibleAvg > 0 && (
        <g>
          <line
            x1={xOf(eligibleAvg)}
            y1={padT - 5}
            x2={xOf(eligibleAvg)}
            y2={padT + plotH + 2}
            stroke={GOLD}
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <text
            x={xOf(eligibleAvg)}
            y={padT - 8}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="#8A6914"
            fontFamily="monospace"
          >
            Eligible: {eligibleAvg.toFixed(1)}
          </text>
        </g>
      )}
    </svg>
  );
}

export default function LaporanResmiSNBPPage() {
  const router = useRouter();
  const [data, setData] = useState<SNBPReportData | null>(null);

  // State editable sebelum cetak PDF
  const [namaSiswaEdit, setNamaSiswaEdit] = useState("");
  const [kelasSiswaEdit, setKelasSiswaEdit] = useState("");
  const [catatanEdit, setCatatanEdit] = useState("");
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
        setCatatanEdit((parsed.catatanKonseling || "").trim());
      } catch {
        setData(null);
      }
    }
  }, []);

  const raporData = data?.raporData || {};
  const activeMapelList = useMemo(
    () => (Array.isArray(data?.activeMapelList) ? data.activeMapelList : []),
    [data]
  );

  const mapelNameById = useMemo(() => {
    const map: Record<string, string> = {};
    activeMapelList.forEach((m) => {
      map[m.id] = m.name;
    });
    return map;
  }, [activeMapelList]);

  const eligiblePerSem = useMemo(() => {
    if (
      Array.isArray(data?.indeksEligiblePerSemester) &&
      data.indeksEligiblePerSemester.length === 5
    ) {
      return data.indeksEligiblePerSemester.map((v) => safeNumber(v));
    }
    return [0, 1, 2, 3, 4].map((semIdx) => {
      const vals: number[] = [];
      activeMapelList.forEach((m) => {
        const v = raporData[m.id]?.[semIdx];
        if (typeof v === "number" && Number.isFinite(v) && v > 0) {
          vals.push(Math.max(0, Math.min(100, v)));
        }
      });
      if (vals.length === 0) return 0;
      return Number(
        (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
      );
    });
  }, [data, activeMapelList, raporData]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-4 font-sans text-slate-700">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-3 max-w-sm w-full border-t-4 border-t-[#0E2F5A]">
          <p className="text-xs font-bold text-slate-600">
            Data laporan eksekutif SNBP belum tersedia. Silakan lengkapi input
            terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbp")}
            className="px-4 py-2 bg-[#0E2F5A] hover:bg-[#163F75] text-white rounded-xl text-xs font-bold cursor-pointer"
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

  // Normalisasi & fallback aman (sinkron 100% dengan app/snbp/page.tsx)
  const normalizeAnalisis = (
    analisis: TargetAnalysis | null | undefined,
    target: ProdiReport | null,
    legacyPeluang: number,
    legacyPair?: [string, string]
  ): NormalizedTarget => {
    const dayaTampung = target
      ? safeNumber(analisis?.dayaTampung ?? target.dayaTampung)
      : 0;
    const peminat = target ? safeNumber(analisis?.peminat ?? target.peminat) : 0;
    const fallbackITK =
      target && peminat > 0
        ? Number(((dayaTampung / peminat) * 100).toFixed(2))
        : 0;
    const itk = analisis ? safeNumber(analisis.itk) : fallbackITK;
    const rasioPeminat =
      analisis && safeNumber(analisis.rasioPeminat) > 0
        ? safeNumber(analisis.rasioPeminat)
        : dayaTampung > 0 && peminat > 0
        ? Math.round(peminat / dayaTampung)
        : 0;
    const klaster = analisis?.klaster || getKlasterFromTarget(target, itk);
    const p1Id = analisis?.p1Id || legacyPair?.[0] || "";
    const p2Id = analisis?.p2Id || legacyPair?.[1] || "";
    const p1Name = analisis?.p1Name || mapelNameById[p1Id] || "";
    const p2Name = analisis?.p2Name || mapelNameById[p2Id] || "";
    const avgP1 = safeNumber(analisis?.avgP1);
    const avgP2 = safeNumber(analisis?.avgP2);
    const mapelPendukungIRT = safeNumber(analisis?.mapelPendukungIRT);
    const kontribusiPendukung = safeNumber(analisis?.kontribusiPendukung);
    const kontribusiTKA = safeNumber(analisis?.kontribusiTKA);
    const modalSNBP = safeNumber(analisis?.modalSNBP);
    const ambangEst =
      analisis && safeNumber(analisis.ambangEst) > 0
        ? safeNumber(analisis.ambangEst)
        : calcAmbangEstFallback(target);
    const isLengkap = Boolean(
      analisis?.isLengkap ??
        (target && modalSNBP > 0 && skorTKA > 0 && mapelPendukungIRT > 0)
    );
    const gap =
      analisis && typeof analisis.gap === "number" && Number.isFinite(analisis.gap)
        ? analisis.gap
        : isLengkap && ambangEst > 0 && modalSNBP > 0
        ? modalSNBP - ambangEst
        : null;
    const peluang =
      analisis && analisis.peluang !== undefined
        ? safeNumber(analisis.peluang)
        : safeNumber(legacyPeluang);

    return {
      p1Id,
      p1Name,
      avgP1,
      p2Id,
      p2Name,
      avgP2,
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
      trenLabel: analisis?.trenLabel || "-",
      trenDelta:
        typeof analisis?.trenDelta === "number" &&
        Number.isFinite(analisis.trenDelta)
          ? analisis.trenDelta
          : null,
    };
  };

  const a1 = normalizeAnalisis(
    data.analisisT1,
    target1,
    safeNumber(data.peluangP1),
    data.mapelPendukungT1
  );
  const a2 = normalizeAnalisis(
    data.analisisT2,
    target2,
    safeNumber(data.peluangP2),
    data.mapelPendukungT2
  );

  const isDataLengkap =
    skorTKA > 0 &&
    ((Boolean(target1) && a1.isLengkap) || (Boolean(target2) && a2.isLengkap));

  const showUrutanWarning =
    Boolean(target1) &&
    Boolean(target2) &&
    a1.itk > 0 &&
    a2.itk > 0 &&
    a2.itk < a1.itk;

  // Baris tabel & profil mapel
  const subjectRows = activeMapelList.map((m) => {
    const rawVals = Array.isArray(raporData[m.id]) ? raporData[m.id] : [];
    const safeVals = [0, 1, 2, 3, 4].map((idx) => {
      const v = rawVals[idx];
      return typeof v === "number" && Number.isFinite(v) && v > 0
        ? Math.max(0, Math.min(100, v))
        : 0;
    });
    const valid = safeVals.filter((v) => v > 0);
    const avg =
      valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
    const delta =
      safeVals[0] > 0 && safeVals[4] > 0
        ? Number((safeVals[4] - safeVals[0]).toFixed(1))
        : null;
    const roles: string[] = [];
    if (a1.p1Id === m.id) roles.push("P1 T1");
    if (a1.p2Id === m.id) roles.push("P2 T1");
    if (a2.p1Id === m.id) roles.push("P1 T2");
    if (a2.p2Id === m.id) roles.push("P2 T2");

    return {
      id: m.id,
      name: m.name,
      vals: safeVals,
      avg,
      delta,
      roles,
      isPendukung: roles.length > 0,
    };
  });

  // Ringkasan kekuatan mapel otomatis
  const sortedValidSubjects = subjectRows
    .filter((r) => r.avg > 0)
    .sort((a, b) => b.avg - a.avg);
  const strongestSubj = sortedValidSubjects[0];
  const weakestSubj = sortedValidSubjects[sortedValidSubjects.length - 1];

  // Cek apakah grafik tren P1 dan P2 perlu split 2 grafik
  const t1HasPair = Boolean(a1.p1Id || a1.p2Id);
  const t2HasPair = Boolean(a2.p1Id || a2.p2Id);
  const pairsAreDifferent =
    t1HasPair &&
    t2HasPair &&
    (a1.p1Id !== a2.p1Id || a1.p2Id !== a2.p2Id);

  const getSeriesVals = (mId: string) =>
    mId
      ? [0, 1, 2, 3, 4].map((idx) => {
          const v = raporData[mId]?.[idx];
          return typeof v === "number" && Number.isFinite(v) && v > 0
            ? Math.max(0, Math.min(100, v))
            : 0;
        })
      : [0, 0, 0, 0, 0];

  // Strategi 3 baris otomatis
  const getStrategiLines = () => {
    const line1 = target1
      ? a1.isLengkap
        ? `Pilihan 1 (${target1.prodi}): Modal ${a1.modalSNBP} vs Ambang Est. ${a1.ambangEst} (${
            a1.gap !== null && a1.gap >= 0 ? "+" : ""
          }${a1.gap ?? 0} poin) — kategori ${
            getStatusStyle(a1.peluang).label
          } (${a1.peluang}%). ${
            a1.peluang >= 65
              ? "Pertahankan konsistensi nilai dan finalkan linearitas."
              : "Pastikan mapel pendukung tetap kuat dan evaluasi risiko keketatan."
          }`
        : `Pilihan 1 (${target1.prodi}): Lengkapi 2 mapel pendukung dan skor TKA untuk mengaktifkan estimasi peluang.`
      : "Pilihan 1 belum dipilih — tentukan target prioritas utama dari database SNBP.";

    const line2 = target2
      ? a2.isLengkap
        ? `Pilihan 2 (${target2.prodi}): Klaster ${a2.klaster} (ITK ${
            a2.itk > 0 ? `${a2.itk.toFixed(2)}%` : "-"
          }) dengan estimasi peluang ${a2.peluang}%. ${
            showUrutanWarning
              ? "Disarankan meninjau ulang urutan karena Pilihan 2 lebih ketat daripada Pilihan 1."
              : "Posisi cadangan proporsional terhadap Pilihan 1."
          }`
        : `Pilihan 2 (${target2.prodi}): Lengkapi 2 mapel pendukung dan skor TKA untuk mengaktifkan estimasi peluang.`
      : "Pilihan 2 belum dipilih — disarankan menambahkan prodi cadangan dengan keketatan lebih longgar.";

    const isHighRisk =
      ["A1", "A2"].includes(a1.klaster) ||
      ["A1", "A2"].includes(a2.klaster) ||
      (a1.gap !== null && a1.gap < 0) ||
      (a2.gap !== null && a2.gap < 0);

    const line3 = isHighRisk
      ? "Jalur Cadangan: Karena terdapat target berklaster sangat ketat (A1/A2) atau selisih skor negatif, wajib siapkan persiapan paralel SNBT & Seleksi Mandiri sejak dini."
      : "Jalur Cadangan: Tetap ikuti Try Out SNBT berkala sebagai mitigasi strategis hingga pengumuman resmi SNBP.";

    return [line1, line2, line3];
  };

  const strategiLines = getStrategiLines();

  const renderTrendIcon = (label: "Naik" | "Stabil" | "Turun" | "-") => {
    if (label === "Naik")
      return <TrendingUp className="w-3 h-3 text-[#1D6F5A]" />;
    if (label === "Turun")
      return <TrendingDown className="w-3 h-3 text-[#9F1239]" />;
    return <Minus className="w-3 h-3 text-slate-500" />;
  };

  const renderProbabilityCard = (
    slot: 1 | 2,
    target: ProdiReport | null,
    a: NormalizedTarget
  ) => {
    const status = getStatusStyle(a.peluang);
    const barWidth = Math.max(0, Math.min(100, a.peluang));

    return (
      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col justify-between">
        {/* Header Navy Tipis */}
        <div
          className="px-3.5 py-2 flex items-center justify-between gap-2 text-white"
          style={{ backgroundColor: NAVY }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="px-2 py-0.5 rounded text-[9px] font-black font-mono uppercase shrink-0"
              style={{ backgroundColor: GOLD_LIGHT, color: NAVY }}
            >
              PILIHAN {slot}
            </span>
            <span className="text-[10px] font-semibold text-slate-200 uppercase truncate">
              {slot === 1 ? "Prioritas Utama" : "Cadangan Strategis"}
            </span>
          </div>
          <span className="font-mono text-[9.5px] font-bold text-[#F5DC8E] shrink-0">
            Klaster {a.klaster}
          </span>
        </div>

        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
          {target ? (
            <>
              {/* Nama Prodi & Kampus */}
              <div>
                <div className="text-[13px] font-black text-[#0F172A] leading-tight">
                  [{target.jenjang || "S1"}] {target.prodi || "-"}
                </div>
                <div className="text-[10.5px] font-semibold text-[#475569]">
                  {target.kampus || "-"}
                </div>
              </div>

              {/* BLOK UTAMA: ESTIMASI PELUANG MENONJOL */}
              <div
                className="rounded-xl p-2.5 border space-y-1.5"
                style={{
                  backgroundColor: status.bg,
                  borderColor: status.border,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-600 block">
                      ESTIMASI PELUANG
                    </span>
                    <div className="flex items-baseline gap-1.5 leading-none mt-0.5">
                      <span
                        className="text-3xl font-black font-mono tracking-tight"
                        style={{ color: status.color }}
                      >
                        {a.peluang > 0 ? `${a.peluang}%` : "-"}
                      </span>
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wide border shrink-0 bg-white/80"
                    style={{
                      color: status.color,
                      borderColor: status.border,
                    }}
                  >
                    {status.label}
                  </span>
                </div>

                {/* Progress Bar 0-100% */}
                <div className="w-full h-2.5 bg-white/90 rounded-full overflow-hidden border border-slate-200/80">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: status.bar,
                    }}
                  />
                </div>
              </div>

              {/* Mini-grid Metrik Lengkap */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[9.5px] pt-0.5">
                <div className="flex justify-between gap-1">
                  <span className="text-slate-500 truncate">
                    P1{a.p1Name ? ` (${a.p1Name})` : ""}:
                  </span>
                  <span className="font-mono font-bold text-[#0F172A] shrink-0">
                    {a.avgP1 > 0 ? a.avgP1.toFixed(1) : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-500 truncate">
                    P2{a.p2Name ? ` (${a.p2Name})` : ""}:
                  </span>
                  <span className="font-mono font-bold text-[#0F172A] shrink-0">
                    {a.avgP2 > 0 ? a.avgP2.toFixed(1) : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-500">70% Pendukung (IRT):</span>
                  <span className="font-mono font-bold text-[#0E2F5A] shrink-0">
                    {a.kontribusiPendukung > 0
                      ? `${a.kontribusiPendukung.toFixed(1)}`
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-500">30% Skor TKA:</span>
                  <span className="font-mono font-bold text-[#8A6914] shrink-0">
                    {a.kontribusiTKA > 0 ? a.kontribusiTKA.toFixed(1) : "-"}
                  </span>
                </div>
              </div>

              {/* Modal vs Ambang vs Gap */}
              <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[9.5px] pt-1 border-t border-slate-100">
                <div className="rounded-lg bg-[#F4F7FB] py-1 px-1">
                  <span className="text-slate-500 block text-[8px] uppercase">
                    Modal 70/30
                  </span>
                  <strong className="text-[#0E2F5A] text-xs">
                    {a.modalSNBP > 0 ? a.modalSNBP : "-"}
                  </strong>
                </div>
                <div className="rounded-lg bg-[#FDF8EB] py-1 px-1">
                  <span className="text-slate-600 block text-[8px] uppercase">
                    Ambang Est.
                  </span>
                  <strong className="text-[#8A6914] text-xs">
                    {a.ambangEst > 0 ? a.ambangEst : "-"}
                  </strong>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 py-1 px-1">
                  <span className="text-slate-500 block text-[8px] uppercase">
                    Selisih (Gap)
                  </span>
                  <strong
                    className="text-xs"
                    style={{
                      color:
                        a.gap === null
                          ? "#64748B"
                          : a.gap >= 0
                          ? "#1D6F5A"
                          : "#9F1239",
                    }}
                  >
                    {a.gap === null
                      ? "-"
                      : `${a.gap >= 0 ? "+" : ""}${a.gap}`}
                  </strong>
                </div>
              </div>

              {/* Keketatan, Daya Tampung, Peminat & Tren */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[9.5px] pt-1 border-t border-slate-100 text-slate-600 font-mono">
                <span>
                  Keketatan:{" "}
                  <strong className="text-[#0F172A]">
                    {a.itk > 0 ? `${a.itk.toFixed(2)}%` : "-"}
                  </strong>
                  {a.rasioPeminat > 0 ? ` (1:${a.rasioPeminat})` : ""}
                </span>
                <span className="text-right">
                  Kuota:{" "}
                  <strong className="text-[#0F172A]">
                    {a.dayaTampung > 0 ? a.dayaTampung : "-"}
                  </strong>{" "}
                  | Minat:{" "}
                  <strong className="text-[#0F172A]">
                    {a.peminat > 0 ? a.peminat : "-"}
                  </strong>
                </span>
              </div>

              <div className="flex items-center justify-between text-[9.5px] pt-1 border-t border-slate-100">
                <span className="text-slate-500 font-medium">
                  Tren Mapel Pendukung (S5 vs S1):
                </span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-[#0F172A]">
                  {renderTrendIcon(a.trenLabel)}
                  <span>
                    {a.trenLabel === "-" || a.trenDelta === null
                      ? "-"
                      : `${a.trenLabel} (${a.trenDelta >= 0 ? "+" : ""}${a.trenDelta.toFixed(1)})`}
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 italic">
              Program studi pilihan {slot} belum dipilih.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#E8EEF5] py-6 px-3 sm:px-6 font-sans text-slate-800 print:bg-white print:p-0">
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
              .report-page {
                box-shadow: none !important;
                border: none !important;
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
                min-height: calc(297mm - 16mm) !important;
                break-after: page;
                page-break-after: always;
              }
              .report-page:last-of-type {
                break-after: auto !important;
                page-break-after: auto !important;
              }
              .signature-block { break-inside: avoid !important; page-break-inside: avoid !important; }
              @page { size: A4 portrait; margin: 8mm; }
              input, textarea { border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; padding: 0 !important; }
            }
          `,
        }}
      />

      {/* ACTION BAR ATAS (NO PRINT) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/snbp")}
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-[#F4F7FB] text-[#0E2F5A] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Rapor</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            2 Lembar A4 &bull; Nama, Catatan, NBM &amp; TTD dapat diedit sebelum
            cetak
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#0E2F5A] hover:bg-[#163F75] text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs border-b-2 border-[#C59B27]"
          >
            <Printer className="w-3.5 h-3.5 text-[#D4A943]" />
            <span>Cetak Laporan PDF (2 Hal. A4)</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* LEMBAR 1 — RINGKASAN EKSEKUTIF & ESTIMASI PELUANG PTN        */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto mb-6 bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-[10mm] flex flex-col justify-between gap-4 text-left">
        <div className="space-y-4">
          {/* 1. KOP SURAT RESMI DUAL-LOGO (GARIS GANDA NAVY & EMAS) */}
          <div className="pb-2.5 border-b-[3px] border-[#0E2F5A] relative">
            <div className="flex items-center justify-between gap-3 text-center">
              <img
                src="/logo.png"
                alt="Logo SMA Muhammadiyah 18 Jakarta"
                className="w-16 h-16 sm:w-[70px] sm:h-[70px] object-contain shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="text-[9px] sm:text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  MAJELIS PENDIDIKAN DASAR DAN MENENGAH DAN PENDIDIKAN NONFORMAL
                </div>
                <div className="text-[9px] sm:text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  PIMPINAN CABANG MUHAMMADIYAH KEBAYORAN LAMA
                </div>
                <h1 className="text-base sm:text-[21px] font-black text-[#0E2F5A] tracking-tight uppercase leading-tight">
                  SMA MUHAMMADIYAH 18 JAKARTA
                </h1>
                <div className="text-[9.5px] sm:text-[10px] font-bold font-mono text-[#8A6914] uppercase tracking-wider">
                  TIM PTN &mdash; SCHOOL OF CHAMPION
                </div>
                <p className="text-[9px] sm:text-[9.5px] text-slate-600">
                  Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan
                </p>
              </div>
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-16 h-16 sm:w-[70px] sm:h-[70px] object-contain rounded-full shrink-0"
              />
            </div>
            <div
              className="absolute left-0 right-0 -bottom-[6px] h-[2px]"
              style={{ backgroundColor: GOLD }}
            />
          </div>

          {/* 2. BANNER IDENTITAS SISWA (NAVY + STRIP EMAS KIRI) */}
          <div
            className="mt-1 rounded-xl text-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-l-[5px]"
            style={{ backgroundColor: NAVY, borderLeftColor: GOLD_LIGHT }}
          >
            <div className="space-y-1 flex-1 min-w-0">
              <div className="font-mono text-[9.5px] text-[#F5DC8E] font-bold uppercase tracking-wider">
                Laporan Eksekutif Pemetaan SNBP 2026
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[10.5px] text-slate-300 uppercase shrink-0">
                  NAMA:
                </span>
                <input
                  type="text"
                  value={namaSiswaEdit}
                  onChange={(e) =>
                    setNamaSiswaEdit(e.target.value.toUpperCase())
                  }
                  placeholder="NAMA LENGKAP SISWA"
                  className="font-black text-base uppercase tracking-wide bg-transparent text-white placeholder:text-slate-300/60 border-b border-[#D4A943]/60 focus:outline-none focus:border-[#D4A943] w-full sm:w-80"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-100 font-mono">
                <span className="text-slate-300">KELAS:</span>
                <input
                  type="text"
                  value={kelasSiswaEdit}
                  onChange={(e) =>
                    setKelasSiswaEdit(e.target.value.toUpperCase())
                  }
                  placeholder="XII-1"
                  className="font-bold uppercase tracking-wide bg-transparent text-white placeholder:text-slate-300/60 border-b border-[#D4A943]/60 focus:outline-none w-20"
                />
                <span>&bull; RUMPUN: {rumpun}</span>
                <span>
                  &bull; PERINGKAT: {rankingParalel ? `#${rankingParalel}` : "-"}
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-white/15 pt-2 sm:pt-0 sm:pl-4">
              <span className="text-[9px] text-[#F5DC8E] font-mono block uppercase tracking-wider">
                Tanggal Konsultasi
              </span>
              <span className="font-mono font-bold text-xs">{tanggal}</span>
            </div>
          </div>

          {/* 3. GRID 4 KARTU KPI RINGKAS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 border-t-[3px] border-t-[#0E2F5A] p-2.5">
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                Indeks Eligible
              </span>
              <span className="text-xl font-black font-mono text-[#0E2F5A] block leading-tight mt-0.5">
                {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
              </span>
              <span className="text-[8.5px] text-slate-500 italic block">
                Referensi sekolah
              </span>
            </div>

            <div className="rounded-xl bg-[#FDF8EB] border border-[#E7D39A] border-t-[3px] border-t-[#C59B27] p-2.5">
              <span className="text-[9px] font-mono font-bold text-[#8A6914] uppercase block">
                Skor TKA
              </span>
              <span className="text-xl font-black font-mono text-[#0E2F5A] block leading-tight mt-0.5">
                {skorTKA > 0 ? skorTKA : "-"}
              </span>
              <span className="text-[8.5px] text-slate-600 block">
                Skala 200–800 (30%)
              </span>
            </div>

            <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 border-t-[3px] border-t-[#0E2F5A] p-2.5">
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                Peringkat Paralel
              </span>
              <span className="text-xl font-black font-mono text-[#0E2F5A] block leading-tight mt-0.5">
                {rankingParalel ? `#${rankingParalel}` : "-"}
              </span>
              <span className="text-[8.5px] text-slate-500 block">
                Rumpun {rumpun}
              </span>
            </div>

            <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 border-t-[3px] border-t-[#C59B27] p-2.5">
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                Kelengkapan Data
              </span>
              <span
                className="text-sm font-black block leading-tight mt-1.5"
                style={{ color: isDataLengkap ? "#1D6F5A" : "#A16207" }}
              >
                {isDataLengkap ? "Lengkap" : "Perlu Dilengkapi"}
              </span>
              <span className="text-[8.5px] text-slate-500 block">
                Formula 70% + 30%
              </span>
            </div>
          </div>

          {/* 4. PANEL ANALISIS & ESTIMASI PELUANG MASUK PTN */}
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1">
              <h2 className="text-[11px] font-black text-[#0E2F5A] font-mono uppercase flex items-center gap-1.5 tracking-wide">
                <Target className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>
                  Analisis &amp; Estimasi Peluang Masuk PTN (70% Mapel Pendukung
                  + 30% TKA)
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderProbabilityCard(1, target1, a1)}
              {renderProbabilityCard(2, target2, a2)}
            </div>
          </div>

          {/* 5. GRAFIK BATANG SVG: MODAL SISWA (70/30) VS AMBANG EST. */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10.5px] font-black text-[#0E2F5A] font-mono uppercase flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Perbandingan Modal Siswa (70/30) vs Ambang Estimasi</span>
              </span>
              <div className="flex items-center gap-3 text-[9.5px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: NAVY }}
                  />
                  Modal 70/30
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: GOLD }}
                  />
                  Ambang Est.
                </span>
              </div>
            </div>

            <ScoreVsThresholdSVG
              items={[
                {
                  label: "Pilihan 1",
                  sublabel: target1 ? `${target1.prodi} (${target1.kampus})` : "",
                  modal: a1.modalSNBP,
                  ambang: a1.ambangEst,
                  hasTarget: Boolean(target1),
                },
                {
                  label: "Pilihan 2",
                  sublabel: target2 ? `${target2.prodi} (${target2.kampus})` : "",
                  modal: a2.modalSNBP,
                  ambang: a2.ambangEst,
                  hasTarget: Boolean(target2),
                },
              ]}
            />
          </div>

          {/* 6. KOTAK STRATEGI PILIHAN & PERINGATAN URUTAN */}
          <div
            className="rounded-xl p-3 border space-y-1.5 text-[10.5px]"
            style={{
              backgroundColor: showUrutanWarning ? GOLD_SOFT : "#F4F7FB",
              borderColor: showUrutanWarning ? GOLD_LIGHT : "#CBD5E1",
              borderLeftWidth: "4px",
              borderLeftColor: showUrutanWarning ? GOLD : NAVY,
            }}
          >
            <div className="flex items-center gap-1.5 font-mono font-bold uppercase text-[10px] text-[#0E2F5A]">
              {showUrutanWarning ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#A16207] shrink-0" />
              ) : (
                <Award className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
              )}
              <span>
                {showUrutanWarning
                  ? "Peringatan Strategis Urutan Pilihan & Rekomendasi"
                  : "Strategi Pilihan & Rekomendasi Jalur"}
              </span>
            </div>
            <ul className="space-y-1 text-[#0F172A] leading-snug list-disc pl-4">
              {strategiLines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 7. FOOTER LEMBAR 1 */}
        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] font-mono text-slate-500">
          <span>
            TIM PTN SMA Muhammadiyah 18 Jakarta &bull; Dokumen Pemetaan Internal
          </span>
          <span className="font-bold text-[#0E2F5A]">Halaman 1 dari 2</span>
        </div>
      </section>

      {/* ============================================================ */}
      {/* LEMBAR 2 — GRAFIK TREN, PROFIL MAPEL & PENGESAHAN            */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-[10mm] flex flex-col justify-between gap-3.5 text-left">
        <div className="space-y-3.5">
          {/* 1. HEADER LANJUTAN MINIMALIS */}
          <div
            className="rounded-xl px-3.5 py-2.5 text-white flex items-center justify-between gap-3 border-b-[3px]"
            style={{ backgroundColor: NAVY, borderBottomColor: GOLD }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-8 h-8 object-contain rounded-full bg-white p-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-black uppercase tracking-wide truncate">
                  Lampiran Analisis Akademik &amp; Tren Rapor
                </div>
                <div className="text-[9px] font-mono text-[#F5DC8E] truncate">
                  SMA MUHAMMADIYAH 18 JAKARTA &bull; SCHOOL OF CHAMPION
                </div>
              </div>
            </div>
            <div className="text-right font-mono text-[9.5px] shrink-0">
              <div className="font-bold text-white uppercase">
                {namaSiswaEdit || "SISWA PESERTA"}
              </div>
              <div className="text-slate-300">
                Kelas: {kelasSiswaEdit || "-"} &bull;{" "}
                <span className="text-[#F5DC8E] font-bold">Hal. 2 / 2</span>
              </div>
            </div>
          </div>

          {/* 2. GRAFIK GARIS TREN NILAI RAPOR S1-S5 (PURE SVG) */}
          <div className="space-y-1.5">
            <h2 className="text-[10.5px] font-black text-[#0E2F5A] font-mono uppercase tracking-wide border-b border-slate-200 pb-1">
              1. Tren Nilai Rapor Semester 1–5 (Mapel Pendukung vs Indeks
              Eligible)
            </h2>

            {pairsAreDifferent ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <TrendLineChartSVG
                  title="Tren Pilihan 1"
                  p1Label={a1.p1Name}
                  p1Values={getSeriesVals(a1.p1Id)}
                  p2Label={a1.p2Name}
                  p2Values={getSeriesVals(a1.p2Id)}
                  eligibleValues={eligiblePerSem}
                  compact
                />
                <TrendLineChartSVG
                  title="Tren Pilihan 2"
                  p1Label={a2.p1Name}
                  p1Values={getSeriesVals(a2.p1Id)}
                  p2Label={a2.p2Name}
                  p2Values={getSeriesVals(a2.p2Id)}
                  eligibleValues={eligiblePerSem}
                  compact
                />
              </div>
            ) : (
              <TrendLineChartSVG
                title={
                  t1HasPair
                    ? "Tren Mapel Pendukung (Pilihan 1 & 2)"
                    : t2HasPair
                    ? "Tren Mapel Pendukung (Pilihan 2)"
                    : "Tren Indeks Eligible per Semester"
                }
                p1Label={t1HasPair ? a1.p1Name : a2.p1Name}
                p1Values={getSeriesVals(t1HasPair ? a1.p1Id : a2.p1Id)}
                p2Label={t1HasPair ? a1.p2Name : a2.p2Name}
                p2Values={getSeriesVals(t1HasPair ? a1.p2Id : a2.p2Id)}
                eligibleValues={eligiblePerSem}
              />
            )}
          </div>

          {/* 3. GRAFIK BATANG HORIZONTAL: PROFIL KEKUATAN PER MAPEL */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1">
              <h2 className="text-[10.5px] font-black text-[#0E2F5A] font-mono uppercase tracking-wide">
                2. Profil Kekuatan per Mata Pelajaran
              </h2>
              <div className="flex items-center gap-3 text-[9px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2 rounded-xs inline-block"
                    style={{ backgroundColor: NAVY }}
                  />
                  Mapel Pendukung
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2 rounded-xs inline-block"
                    style={{ backgroundColor: SLATE_LINE }}
                  />
                  Mapel Lainnya
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-3 border-t-2 border-dashed inline-block"
                    style={{ borderColor: GOLD }}
                  />
                  Indeks Eligible
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-2 py-1.5">
              <SubjectStrengthBarSVG
                rows={subjectRows.map((r) => ({
                  id: r.id,
                  name: r.name,
                  avg: r.avg,
                  isPendukung: r.isPendukung,
                }))}
                eligibleAvg={indeksEligible}
              />
            </div>
          </div>

          {/* 4. TABEL REKAPITULASI NILAI RAPOR S1-S5 */}
          <div className="space-y-1">
            <div
              className="px-3 py-1.5 rounded-t-xl text-white flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold font-mono"
              style={{ backgroundColor: NAVY }}
            >
              <span>3. REKAPITULASI NILAI RAPOR SEMESTER 1–5</span>
              <span className="text-[#F5DC8E]">
                Indeks Eligible:{" "}
                {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
              </span>
            </div>

            <div className="border border-slate-200 rounded-b-xl overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[10px]">
                <thead className="bg-[#F4F7FB] text-[9px] font-mono font-bold text-[#0E2F5A] border-b border-slate-200">
                  <tr>
                    <th className="px-2 py-1.5">MATA PELAJARAN</th>
                    <th className="px-1.5 py-1.5 text-center">SMT 1</th>
                    <th className="px-1.5 py-1.5 text-center">SMT 2</th>
                    <th className="px-1.5 py-1.5 text-center">SMT 3</th>
                    <th className="px-1.5 py-1.5 text-center">SMT 4</th>
                    <th
                      className="px-1.5 py-1.5 text-center font-bold text-[#8A6914]"
                      style={{ backgroundColor: GOLD_SOFT }}
                    >
                      SMT 5
                    </th>
                    <th className="px-1.5 py-1.5 text-center bg-[#EBF0F7] text-[#0E2F5A]">
                      RERATA
                    </th>
                    <th className="px-1.5 py-1.5 text-center">Δ (S5–S1)</th>
                    <th className="px-2 py-1.5 text-center">PERAN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {subjectRows.length > 0 ? (
                    subjectRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-2 py-1 font-bold text-[#0F172A]">
                          {row.name}
                        </td>
                        {[0, 1, 2, 3].map((idx) => (
                          <td
                            key={idx}
                            className="px-1.5 py-1 text-center font-mono"
                          >
                            {row.vals[idx] > 0 ? row.vals[idx] : "-"}
                          </td>
                        ))}
                        <td
                          className="px-1.5 py-1 text-center font-mono font-bold text-[#8A6914]"
                          style={{ backgroundColor: "#FDF8EB88" }}
                        >
                          {row.vals[4] > 0 ? row.vals[4] : "-"}
                        </td>
                        <td className="px-1.5 py-1 text-center font-mono font-bold text-[#0E2F5A] bg-[#F4F7FB]">
                          {row.avg > 0 ? row.avg.toFixed(1) : "-"}
                        </td>
                        <td className="px-1.5 py-1 text-center font-mono font-bold">
                          {row.delta === null ? (
                            <span className="text-slate-400">-</span>
                          ) : (
                            <span
                              style={{
                                color:
                                  row.delta > 0
                                    ? "#1D6F5A"
                                    : row.delta < 0
                                    ? "#9F1239"
                                    : "#64748B",
                              }}
                            >
                              {row.delta > 0 ? `+${row.delta.toFixed(1)}` : row.delta.toFixed(1)}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1 text-center">
                          {row.roles.length > 0 ? (
                            <span className="inline-flex flex-wrap justify-center gap-0.5">
                              {row.roles.map((r) => (
                                <span
                                  key={r}
                                  className="px-1 py-0.2 rounded bg-[#0E2F5A] text-[#F5DC8E] font-mono text-[8px] font-bold"
                                >
                                  {r}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-3 text-center text-slate-500 italic"
                      >
                        Belum ada data mata pelajaran rapor yang dimasukkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. ANALISIS KEKUATAN MAPEL & CATATAN PEMBIMBING BK */}
          <div
            className="rounded-xl bg-[#F4F7FB] border border-slate-200 border-l-[4px] p-3 space-y-1.5 text-[10.5px]"
            style={{ borderLeftColor: NAVY }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono font-bold text-[#0E2F5A] uppercase text-[9.5px]">
              <span>Analisis Kekuatan Mapel &amp; Catatan Pembimbing BK</span>
              {strongestSubj && weakestSubj && (
                <span className="text-slate-600 normal-case font-semibold">
                  Tertinggi:{" "}
                  <strong className="text-[#0E2F5A]">
                    {strongestSubj.name} ({strongestSubj.avg.toFixed(1)})
                  </strong>{" "}
                  &bull; Perlu Penguatan:{" "}
                  <strong className="text-[#8A6914]">
                    {weakestSubj.name} ({weakestSubj.avg.toFixed(1)})
                  </strong>
                </span>
              )}
            </div>

            <textarea
              rows={2}
              value={catatanEdit}
              onChange={(e) => setCatatanEdit(e.target.value)}
              placeholder="Tuliskan catatan konseling dan rekomendasi pendampingan..."
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[10.5px] italic text-[#0F172A] focus:border-[#0E2F5A] outline-none print:hidden"
            />
            <p className="hidden print:block text-[10px] italic text-[#0F172A] leading-relaxed">
              &quot;
              {catatanEdit ||
                "Belum ada catatan konseling khusus. Lengkapi evaluasi linearitas mata pelajaran pendukung bersama pembimbing BK."}
              &quot;
            </p>
          </div>
        </div>

        {/* BOTTOM GROUP: DISCLAIMER + TTD 3 KOLOM + FOOTER */}
        <div className="space-y-3 pt-1">
          {/* 6. CATATAN RESMI / DISCLAIMER */}
          <p className="text-[8.5px] leading-snug text-slate-500 italic border-t border-slate-200 pt-2">
            Catatan: Model 70% mapel pendukung + 30% TKA, estimasi ambang prodi,
            klaster keketatan, dan persentase estimasi peluang merupakan
            pemetaan internal TIM PTN SMA Muhammadiyah 18 Jakarta untuk
            pendampingan konseling &mdash; bukan rumus resmi SNPMB/PTN maupun
            jaminan kelulusan.
          </p>

          {/* 7. BLOK TANDA TANGAN 3 KOLOM EDITABLE */}
          <div className="signature-block break-inside-avoid pt-2 pb-1 grid grid-cols-3 gap-4 text-center text-xs font-serif text-[#0F172A]">
            {/* Kolom 1: Siswa */}
            <div className="flex flex-col justify-between h-32">
              <div>
                <p className="text-[10.5px]">Jakarta, {tanggal}</p>
                <p className="font-bold text-[11px]">Siswa Peserta Asesmen</p>
              </div>
              <div className="space-y-0.5">
                <input
                  type="text"
                  value={namaSiswaEdit}
                  onChange={(e) =>
                    setNamaSiswaEdit(e.target.value.toUpperCase())
                  }
                  placeholder="NAMA SISWA"
                  className="font-bold underline text-center w-full uppercase bg-transparent border-b border-dashed border-slate-300 focus:outline-none text-[11px]"
                />
                <p className="text-[9.5px] font-mono text-slate-600">
                  Kelas: {kelasSiswaEdit || "-"}
                </p>
              </div>
            </div>

            {/* Kolom 2: TIM PTN */}
            <div className="flex flex-col justify-between h-32">
              <div>
                <p className="text-[10.5px]">Konselor Pendamping,</p>
                <p className="font-bold text-[11px] uppercase">
                  TIM PTN SMAM 18 Jakarta
                </p>
              </div>
              <div className="space-y-0.5">
                <input
                  type="text"
                  value={namaKonselorEdit}
                  onChange={(e) => setNamaKonselorEdit(e.target.value)}
                  className="font-bold underline text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none text-[11px]"
                />
                <p className="text-[9.5px] font-mono text-slate-600">
                  Koordinator Bimbingan PTN
                </p>
              </div>
            </div>

            {/* Kolom 3: Kepala Sekolah */}
            <div className="flex flex-col justify-between h-32">
              <div>
                <p className="text-[10.5px]">Mengetahui,</p>
                <p className="font-bold text-[11px] uppercase">
                  Kepala SMA Muhammadiyah 18 Jakarta
                </p>
              </div>
              <div className="space-y-0.5">
                <input
                  type="text"
                  value={namaKepsekEdit}
                  onChange={(e) => setNamaKepsekEdit(e.target.value)}
                  className="font-bold underline text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none text-[11px]"
                />
                <input
                  type="text"
                  value={nbmKepsekEdit}
                  onChange={(e) => setNbmKepsekEdit(e.target.value)}
                  aria-label="NBM atau Keterangan Kepala Sekolah"
                  className="text-[9.5px] font-mono text-slate-600 text-center w-full bg-transparent border-b border-dashed border-slate-300 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 8. FOOTER LEMBAR 2 */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] font-mono text-slate-500">
            <span>
              School of Champion &bull; Jl. Panjang No. 19, Cipulir, Kebayoran
              Lama, Jakarta Selatan
            </span>
            <span className="font-bold text-[#0E2F5A]">Halaman 2 dari 2</span>
          </div>
        </div>
      </section>
    </div>
  );
}
