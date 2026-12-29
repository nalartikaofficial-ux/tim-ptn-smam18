"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Printer,
  ArrowLeft,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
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

// Palet Academic Midnight, Antique Brass & Warm Ivory
const MIDNIGHT = "#14213D";
const BRASS = "#A67C2E";
const BRASS_DARK = "#8A6520";
const BRASS_TINT = "#F7F1E3";
const BRASS_LINE = "#DFCFA8";
const IVORY = "#F9F7F3";
const STONE = "#E5E2DB";
const GRID_FINE = "#EFECE6";
const ELIGIBLE_LINE = "#94A3B8";
const SANS_STACK =
  'var(--font-jakarta), "Segoe UI", system-ui, -apple-system, sans-serif';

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

// Warna semantik terkendali (Deep Pine / Warm Bronze / Muted Burgundy / Pewter)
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
      color: "#1F5E4B",
      bg: "#EDF5F2",
      border: "#C6DDD4",
      bar: "#1F5E4B",
    };
  }
  if (peluang >= 40) {
    return {
      label: "Moderat",
      color: "#935E11",
      bg: "#FAF3E6",
      border: "#E7D4AF",
      bar: "#935E11",
    };
  }
  return {
    label: "Ketat",
    color: "#842537",
    bg: "#F9EEF0",
    border: "#E3C5CB",
    bar: "#842537",
  };
};

// Inline SVG: Perbandingan Modal Siswa (70/30) vs Ambang Estimasi Prodi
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
      <div className="h-[110px] flex items-center justify-center rounded-sm border border-dashed border-[#D6D0C4] bg-[#F9F7F3] text-[11px] text-[#6B7280] italic">
        Pilih target prodi untuk menampilkan perbandingan skor
      </div>
    );
  }

  const W = 680;
  const H = 148;
  const padL = 42;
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
  const barW = Math.min(54, groupW * 0.22);
  const gapBar = 14;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik perbandingan modal siswa 70/30 terhadap estimasi ambang prodi"
    >
      {ticks.map((t) => {
        const y = yOf(t);
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={W - padR}
              y2={y}
              stroke={t === minY ? "#D6D0C4" : GRID_FINE}
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={y + 3}
              textAnchor="end"
              fontSize="9"
              fill="#6B7280"
              fontFamily={SANS_STACK}
            >
              {t}
            </text>
          </g>
        );
      })}

      {activeItems.map((it, idx) => {
        const cx = padL + groupW * idx + groupW / 2;
        const xModal = cx - barW - gapBar / 2;
        const xAmbang = cx + gapBar / 2;
        const yModal = it.modal > 0 ? yOf(it.modal) : padT + plotH;
        const hModal = it.modal > 0 ? padT + plotH - yModal : 0;
        const yAmbang = it.ambang > 0 ? yOf(it.ambang) : padT + plotH;
        const hAmbang = it.ambang > 0 ? padT + plotH - yAmbang : 0;
        const shortSub =
          it.sublabel.length > 38
            ? `${it.sublabel.slice(0, 36)}…`
            : it.sublabel;

        return (
          <g key={it.label}>
            <rect
              x={xModal}
              y={yModal}
              width={barW}
              height={Math.max(0, hModal)}
              rx="2"
              fill={MIDNIGHT}
            />
            <text
              x={xModal + barW / 2}
              y={
                it.modal > 0 ? Math.max(padT + 9, yModal - 5) : padT + plotH - 4
              }
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill={MIDNIGHT}
              fontFamily={SANS_STACK}
            >
              {it.modal > 0 ? it.modal : "-"}
            </text>

            <rect
              x={xAmbang}
              y={yAmbang}
              width={barW}
              height={Math.max(0, hAmbang)}
              rx="2"
              fill={BRASS}
            />
            <text
              x={xAmbang + barW / 2}
              y={
                it.ambang > 0
                  ? Math.max(padT + 9, yAmbang - 5)
                  : padT + plotH - 4
              }
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill={BRASS_DARK}
              fontFamily={SANS_STACK}
            >
              {it.ambang > 0 ? it.ambang : "-"}
            </text>

            <text
              x={cx}
              y={H - 18}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill="#111827"
              fontFamily={SANS_STACK}
            >
              {it.label}
            </text>
            <text
              x={cx}
              y={H - 6}
              textAnchor="middle"
              fontSize="8.2"
              fill="#6B7280"
              fontFamily={SANS_STACK}
            >
              {shortSub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Inline SVG: Grafik Garis Tren Nilai Rapor S1–S5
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
      <div className="rounded-sm border border-dashed border-[#D6D0C4] bg-[#F9F7F3] p-4 text-center text-[10.5px] text-[#6B7280] italic">
        Belum ada data nilai semester untuk {title}.
      </div>
    );
  }

  const rawMin = Math.min(...allValid);
  const rawMax = Math.max(...allValid);
  const minY = Math.max(0, Math.floor(rawMin - 4));
  const maxY = Math.min(100, Math.max(minY + 6, Math.ceil(rawMax + 3)));

  const W = compact ? 350 : 680;
  const H = compact ? 158 : 148;
  const padL = 32;
  const padR = 16;
  const padT = 16;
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

  const buildSegments = (vals: number[]) =>
    vals
      .map((v, i) => ({ x: xOf(i), y: yOf(v), v, i }))
      .filter((p) => Number.isFinite(p.v) && p.v > 0);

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
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-[#14213D] uppercase tracking-[0.06em]">
          {title}
        </span>
        <div className="flex items-center gap-2.5 text-[8.8px] font-semibold tabular-nums">
          {dP1 !== null && (
            <span style={{ color: MIDNIGHT }}>
              ΔP1: {dP1 >= 0 ? `+${dP1.toFixed(1)}` : dP1.toFixed(1)}
            </span>
          )}
          {dP2 !== null && (
            <span style={{ color: BRASS_DARK }}>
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
        {yTicks.map((t, i) => {
          const y = yOf(t);
          return (
            <g key={`${t}-${i}`}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={i === 0 ? "#D6D0C4" : GRID_FINE}
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="8.3"
                fill="#6B7280"
                fontFamily={SANS_STACK}
              >
                {t}
              </text>
            </g>
          );
        })}

        {["SMT 1", "SMT 2", "SMT 3", "SMT 4", "SMT 5"].map((lbl, i) => (
          <text
            key={lbl}
            x={xOf(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="8.3"
            fontWeight={i === 4 ? "700" : "600"}
            fill={i === 4 ? BRASS_DARK : "#4B5563"}
            fontFamily={SANS_STACK}
          >
            {lbl}
          </text>
        ))}

        {elPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={ELIGIBLE_LINE}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            points={toPolyline(elPts)}
          />
        )}

        {p2Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={BRASS}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p2Pts)}
          />
        )}

        {p1Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={MIDNIGHT}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p1Pts)}
          />
        )}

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
                  r="2.1"
                  fill="#FFFFFF"
                  stroke={ELIGIBLE_LINE}
                  strokeWidth="1.1"
                />
              )}
              {v2 > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(v2)}
                    r="3.2"
                    fill={BRASS}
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
                    fontWeight="600"
                    fill={BRASS_DARK}
                    fontFamily={SANS_STACK}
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
                    r="3.2"
                    fill={MIDNIGHT}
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
                    fill={MIDNIGHT}
                    fontFamily={SANS_STACK}
                  >
                    {v1}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[8.5px] text-[#4B5563] pt-1 border-t border-[#EFECE6]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2px] inline-block"
            style={{ backgroundColor: MIDNIGHT }}
          />
          <strong className="text-[#14213D]">P1:</strong> {p1Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2px] inline-block"
            style={{ backgroundColor: BRASS }}
          />
          <strong className="text-[#8A6520]">P2:</strong> {p2Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 border-t border-dashed inline-block"
            style={{ borderColor: ELIGIBLE_LINE }}
          />
          Indeks Eligible / Smt
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Profil Kekuatan per Mata Pelajaran (Horizontal Bars)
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
      <div className="rounded-sm border border-dashed border-[#D6D0C4] bg-[#F9F7F3] p-3 text-center text-[10.5px] text-[#6B7280] italic">
        Belum ada rata-rata mata pelajaran untuk ditampilkan.
      </div>
    );
  }

  const rowH = 17;
  const W = 680;
  const padL = 165;
  const padR = 46;
  const padT = 18;
  const padB = 16;
  const plotW = W - padL - padR;
  const plotH = validRows.length * rowH;
  const H = padT + plotH + padB;

  const minX = Math.max(
    0,
    Math.min(70, Math.floor(Math.min(...validRows.map((r) => r.avg)) - 6))
  );
  const maxX = 100;
  const xOf = (val: number) =>
    padL +
    ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX || 1)) * plotW;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik batang horizontal profil kekuatan per mata pelajaran"
    >
      {[minX, Math.round((minX + maxX) / 2), maxX].map((t) => (
        <g key={t}>
          <line
            x1={xOf(t)}
            y1={padT - 2}
            x2={xOf(t)}
            y2={padT + plotH}
            stroke={GRID_FINE}
            strokeWidth="1"
          />
          <text
            x={xOf(t)}
            y={H - 3}
            textAnchor="middle"
            fontSize="8.2"
            fill="#6B7280"
            fontFamily={SANS_STACK}
          >
            {t}
          </text>
        </g>
      ))}

      {validRows.map((r, i) => {
        const y = padT + i * rowH + 3;
        const bh = rowH - 6.5;
        const bw = Math.max(2, xOf(r.avg) - padL);
        const shortName =
          r.name.length > 26 ? `${r.name.slice(0, 24)}…` : r.name;

        return (
          <g key={r.id}>
            <text
              x={padL - 8}
              y={y + bh - 1.5}
              textAnchor="end"
              fontSize="8.7"
              fontWeight={r.isPendukung ? "700" : "500"}
              fill={r.isPendukung ? MIDNIGHT : "#4B5563"}
              fontFamily={SANS_STACK}
            >
              {shortName}
            </text>
            <rect
              x={padL}
              y={y}
              width={bw}
              height={bh}
              rx="2"
              fill={r.isPendukung ? MIDNIGHT : "#8B95A5"}
              opacity={r.isPendukung ? 1 : 0.72}
            />
            <text
              x={padL + bw + 5}
              y={y + bh - 1.5}
              fontSize="8.4"
              fontWeight="700"
              fill={r.isPendukung ? MIDNIGHT : "#374151"}
              fontFamily={SANS_STACK}
            >
              {r.avg.toFixed(1)}
            </text>
          </g>
        );
      })}

      {eligibleAvg > 0 && (
        <g>
          <line
            x1={xOf(eligibleAvg)}
            y1={padT - 5}
            x2={xOf(eligibleAvg)}
            y2={padT + plotH + 2}
            stroke={BRASS}
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          <text
            x={xOf(eligibleAvg)}
            y={padT - 8}
            textAnchor="middle"
            fontSize="8.2"
            fontWeight="700"
            fill={BRASS_DARK}
            fontFamily={SANS_STACK}
          >
            Indeks Eligible: {eligibleAvg.toFixed(1)}
          </text>
        </g>
      )}
    </svg>
  );
}

// Footer Identik untuk Halaman 1 & Halaman 2 (hanya nomor halaman berbeda)
function ReportFooter({ pageNumber }: { pageNumber: 1 | 2 }) {
  return (
    <footer className="pt-2.5 border-t border-[#E5E2DB] flex items-center justify-between gap-3 text-[8.5px] text-[#6B7280] font-sans leading-none">
      <span className="truncate">
        TIM-PTN SMA Muhammadiyah 18 Jakarta &bull; Terakreditasi &quot;A&quot;
        &bull; School of Champion
      </span>
      <span className="shrink-0 text-[#4B5563]">smamuh18jakarta.sch.id</span>
      <span className="shrink-0 font-semibold text-[#14213D] tabular-nums">
        Halaman {pageNumber} dari 2
      </span>
    </footer>
  );
}

export default function LaporanResmiSNBPPage() {
  const router = useRouter();
  const [data, setData] = useState<SNBPReportData | null>(null);

  // State editable sebelum cetak PDF
  const [namaSiswaEdit, setNamaSiswaEdit] = useState("");
  const [kelasSiswaEdit, setKelasSiswaEdit] = useState("");
  const [tanggalEdit, setTanggalEdit] = useState("");
  const [catatanEdit, setCatatanEdit] = useState("");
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
        setTanggalEdit(
          parsed.tanggal ||
            new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
        );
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
      <div className="min-h-screen bg-[#F3F0EA] flex items-center justify-center p-4 font-sans text-[#374151]">
        <div className="bg-white p-7 rounded-md border border-[#E5E2DB] border-t-[3px] border-t-[#14213D] shadow-sm text-center space-y-3 max-w-sm w-full">
          <h2 className="font-serif text-lg font-bold text-[#14213D]">
            Data Laporan Belum Tersedia
          </h2>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            Silakan lengkapi input rapor dan target program studi pada modul
            SNBP terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbp")}
            className="px-4 py-2 bg-[#14213D] hover:bg-[#1E3158] text-white rounded-sm text-xs font-semibold cursor-pointer transition-colors"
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
  const tanggalDisplay =
    tanggalEdit ||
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
      analisis &&
      typeof analisis.gap === "number" &&
      Number.isFinite(analisis.gap)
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

  const sortedValidSubjects = subjectRows
    .filter((r) => r.avg > 0)
    .sort((a, b) => b.avg - a.avg);
  const strongestSubj = sortedValidSubjects[0];
  const weakestSubj = sortedValidSubjects[sortedValidSubjects.length - 1];

  const t1HasPair = Boolean(a1.p1Id || a1.p2Id);
  const t2HasPair = Boolean(a2.p1Id || a2.p2Id);
  const pairsAreDifferent =
    t1HasPair && t2HasPair && (a1.p1Id !== a2.p1Id || a1.p2Id !== a2.p2Id);

  const getSeriesVals = (mId: string) =>
    mId
      ? [0, 1, 2, 3, 4].map((idx) => {
          const v = raporData[mId]?.[idx];
          return typeof v === "number" && Number.isFinite(v) && v > 0
            ? Math.max(0, Math.min(100, v))
            : 0;
        })
      : [0, 0, 0, 0, 0];

  const getStrategiLines = () => {
    const line1 = target1
      ? a1.isLengkap
        ? `Pilihan 1 (${target1.prodi}): Modal ${a1.modalSNBP} vs Ambang Est. ${a1.ambangEst} (${
            a1.gap !== null && a1.gap >= 0 ? "+" : ""
          }${a1.gap ?? 0} poin) — kategori ${
            getStatusStyle(a1.peluang).label
          } (${a1.peluang}%). ${
            a1.peluang >= 65
              ? "Pertahankan konsistensi nilai dan finalkan linearitas mapel pendukung."
              : "Perkuat mapel pendukung dan pertimbangkan tingkat keketatan jurusan."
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
      ? "Jalur Cadangan: Terdapat target klaster sangat ketat (A1/A2) atau selisih skor negatif; siapkan persiapan paralel SNBT & Seleksi Mandiri sejak dini."
      : "Jalur Cadangan: Tetap ikuti Try Out SNBT berkala sebagai mitigasi strategis hingga pengumuman resmi SNBP.";

    return [line1, line2, line3];
  };

  const strategiLines = getStrategiLines();

  const renderTrendIcon = (label: "Naik" | "Stabil" | "Turun" | "-") => {
    if (label === "Naik")
      return <TrendingUp className="w-3 h-3 text-[#1F5E4B]" />;
    if (label === "Turun")
      return <TrendingDown className="w-3 h-3 text-[#842537]" />;
    return <Minus className="w-3 h-3 text-[#6B7280]" />;
  };

  const renderProbabilityCard = (
    slot: 1 | 2,
    target: ProdiReport | null,
    a: NormalizedTarget
  ) => {
    const status = getStatusStyle(a.peluang);
    const barWidth = Math.max(0, Math.min(100, a.peluang));
    const accentColor = slot === 1 ? MIDNIGHT : BRASS;

    return (
      <div
        className="rounded-md border border-[#E5E2DB] bg-white flex flex-col justify-between overflow-hidden"
        style={{ borderTopWidth: "2.5px", borderTopColor: accentColor }}
      >
        {/* Header Kartu Terang Elegan */}
        <div className="px-3.5 py-2 border-b border-[#EFECE6] flex items-center justify-between gap-2 bg-[#FCFBFA]">
          <span
            className="text-[9px] font-bold uppercase tracking-[0.1em]"
            style={{ color: slot === 1 ? MIDNIGHT : BRASS_DARK }}
          >
            Pilihan {slot} &bull;{" "}
            {slot === 1 ? "Prioritas Utama" : "Cadangan Strategis"}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[8.5px] font-semibold border border-[#E5E2DB] bg-white text-[#374151] tabular-nums shrink-0">
            Klaster {a.klaster}
          </span>
        </div>

        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
          {target ? (
            <>
              <div>
                <div className="text-[13px] font-bold text-[#111827] leading-snug">
                  [{target.jenjang || "S1"}] {target.prodi || "-"}
                </div>
                <div className="text-[10.5px] font-medium text-[#6B7280]">
                  {target.kampus || "-"}
                </div>
              </div>

              {/* Blok Utama Estimasi Peluang (Latar Putih/Ivory Sangat Tipis) */}
              <div className="rounded-sm p-2.5 bg-[#FCFBFA] border border-[#E5E2DB] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] block">
                      Estimasi Peluang
                    </span>
                    <span
                      className="text-[28px] font-bold leading-none tabular-nums tracking-tight block mt-0.5"
                      style={{ color: status.color }}
                    >
                      {a.peluang > 0 ? `${a.peluang}%` : "-"}
                    </span>
                  </div>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[9px] font-semibold border shrink-0"
                    style={{
                      color: status.color,
                      backgroundColor: status.bg,
                      borderColor: status.border,
                    }}
                  >
                    {status.label}
                  </span>
                </div>

                {/* Progress Bar Tipis 5px */}
                <div className="w-full h-[5px] bg-[#ECE9E2] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: status.bar,
                    }}
                  />
                </div>
              </div>

              {/* Rincian Mapel & Bobot 70/30 */}
              <div className="space-y-1 text-[9.5px] divide-y divide-[#F0EDE6]">
                <div className="flex justify-between gap-2 pb-1">
                  <span className="text-[#6B7280] truncate">
                    P1{a.p1Name ? ` (${a.p1Name})` : ""}
                  </span>
                  <span className="font-semibold text-[#111827] tabular-nums shrink-0">
                    {a.avgP1 > 0 ? a.avgP1.toFixed(1) : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2 py-1">
                  <span className="text-[#6B7280] truncate">
                    P2{a.p2Name ? ` (${a.p2Name})` : ""}
                  </span>
                  <span className="font-semibold text-[#111827] tabular-nums shrink-0">
                    {a.avgP2 > 0 ? a.avgP2.toFixed(1) : "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2 py-1">
                  <span className="text-[#6B7280]">
                    70% Pendukung (IRT) / 30% TKA
                  </span>
                  <span className="font-semibold text-[#14213D] tabular-nums shrink-0">
                    {a.kontribusiPendukung > 0
                      ? a.kontribusiPendukung.toFixed(1)
                      : "-"}{" "}
                    <span className="text-[#9CA3AF]">/</span>{" "}
                    <span className="text-[#8A6520]">
                      {a.kontribusiTKA > 0 ? a.kontribusiTKA.toFixed(1) : "-"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Modal vs Ambang vs Gap */}
              <div className="grid grid-cols-3 divide-x divide-[#E5E2DB] border-y border-[#E5E2DB] py-1.5 text-center tabular-nums">
                <div className="px-1">
                  <span className="text-[7.8px] uppercase tracking-[0.06em] text-[#6B7280] block">
                    Modal 70/30
                  </span>
                  <strong className="text-[12px] font-bold text-[#14213D]">
                    {a.modalSNBP > 0 ? a.modalSNBP : "-"}
                  </strong>
                </div>
                <div className="px-1">
                  <span className="text-[7.8px] uppercase tracking-[0.06em] text-[#6B7280] block">
                    Ambang Est.
                  </span>
                  <strong className="text-[12px] font-bold text-[#8A6520]">
                    {a.ambangEst > 0 ? a.ambangEst : "-"}
                  </strong>
                </div>
                <div className="px-1">
                  <span className="text-[7.8px] uppercase tracking-[0.06em] text-[#6B7280] block">
                    Selisih (Gap)
                  </span>
                  <strong
                    className="text-[12px] font-bold"
                    style={{
                      color:
                        a.gap === null
                          ? "#64748B"
                          : a.gap >= 0
                          ? "#1F5E4B"
                          : "#842537",
                    }}
                  >
                    {a.gap === null
                      ? "-"
                      : `${a.gap >= 0 ? "+" : ""}${a.gap}`}
                  </strong>
                </div>
              </div>

              {/* Keketatan, Daya Tampung, Peminat & Tren */}
              <div className="space-y-1 text-[9.2px] text-[#4B5563]">
                <div className="flex justify-between gap-2 tabular-nums">
                  <span>
                    Keketatan:{" "}
                    <strong className="text-[#111827]">
                      {a.itk > 0 ? `${a.itk.toFixed(2)}%` : "-"}
                    </strong>
                    {a.rasioPeminat > 0 ? ` (1 : ${a.rasioPeminat})` : ""}
                  </span>
                  <span>
                    Kuota{" "}
                    <strong className="text-[#111827]">
                      {a.dayaTampung > 0 ? a.dayaTampung : "-"}
                    </strong>{" "}
                    &bull; Peminat{" "}
                    <strong className="text-[#111827]">
                      {a.peminat > 0 ? a.peminat : "-"}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B7280]">
                    Tren Mapel Pendukung (S5 vs S1)
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#111827] tabular-nums">
                    {renderTrendIcon(a.trenLabel)}
                    <span>
                      {a.trenLabel === "-" || a.trenDelta === null
                        ? "-"
                        : `${a.trenLabel} (${a.trenDelta >= 0 ? "+" : ""}${a.trenDelta.toFixed(1)})`}
                    </span>
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-[#6B7280] italic">
              Program studi pilihan {slot} belum dipilih.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#ECE8E0] py-6 px-3 sm:px-6 font-sans text-[#374151] print:bg-white print:p-0">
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
      <div className="max-w-[210mm] mx-auto mb-5 bg-white rounded-md border border-[#E5E2DB] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/snbp")}
          className="px-3.5 py-1.5 rounded-sm border border-[#D6D0C4] hover:bg-[#F9F7F3] text-[#14213D] font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Rapor</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#6B7280] font-medium hidden sm:inline">
            2 Lembar A4 &bull; Nama, Tanggal, Catatan &amp; Pengesahan dapat
            diedit sebelum cetak
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-sm bg-[#14213D] hover:bg-[#1E3158] text-white font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#DFCFA8]" />
            <span>Cetak Laporan PDF (2 Hal. A4)</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* LEMBAR 1 — RINGKASAN EKSEKUTIF & ESTIMASI PELUANG PTN        */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto mb-6 bg-white rounded-sm border border-[#E5E2DB] shadow-xl p-6 sm:p-[10mm] flex flex-col justify-between gap-4 text-left">
        <div className="space-y-4">
          {/* 1. KOP SURAT RESMI DUAL-LOGO (EDITORIAL SERIF + SUB-BAR TIM-PTN) */}
          <header>
            <div className="flex items-center justify-between gap-3 text-center pb-2.5">
              <img
                src="/logo.png"
                alt="Logo SMA Muhammadiyah 18 Jakarta"
                className="w-[66px] h-[66px] sm:w-[72px] sm:h-[72px] object-contain shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="font-serif text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] text-[#14213D] leading-tight">
                  MAJLIS PENDIDIKAN DASAR DAN MENENGAH
                </div>
                <div className="font-serif text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] text-[#14213D] leading-tight mt-0.5">
                  PIMPINAN DAERAH MUHAMMADIYAH JAKARTA SELATAN
                </div>
                <h1 className="font-serif text-[15px] sm:text-[19px] font-bold uppercase tracking-[0.02em] text-[#14213D] leading-tight mt-1">
                  SMA MUHAMMADIYAH 18 TERAKREDITASI &quot;A&quot;
                </h1>
                <p className="font-sans text-[8.8px] sm:text-[9.2px] text-[#374151] leading-snug mt-1">
                  Alamat : Jalan Panjang Cipulir Kebayoran Lama Jakarta Selatan
                  12230 &bull; Telp/Fax. 7229192
                </p>
                <p className="font-sans text-[8.4px] sm:text-[8.8px] text-[#4B5563] leading-snug">
                  Website : https://smamuh18jakarta.sch.id/ &bull; E-mail :
                  smumuh18@gmail.com
                </p>
              </div>
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-[66px] h-[66px] sm:w-[72px] sm:h-[72px] object-contain rounded-full shrink-0"
              />
            </div>

            {/* Sub-bar TIM-PTN dengan hairline emas kiri & kanan */}
            <div className="flex items-center gap-3 pb-2">
              <div
                className="h-[1px] flex-1"
                style={{ backgroundColor: BRASS_LINE }}
              />
              <span
                className="font-sans text-[9px] font-bold uppercase tracking-[0.18em] shrink-0"
                style={{ color: BRASS_DARK }}
              >
                TIM-PTN &nbsp;&bull;&nbsp; SCHOOL OF CHAMPION
              </span>
              <div
                className="h-[1px] flex-1"
                style={{ backgroundColor: BRASS_LINE }}
              />
            </div>

            {/* Garis Ganda Klasik Resmi (2.5px Midnight + 2px putih + 1px Brass) */}
            <div
              className="w-full"
              style={{
                borderTop: `2.5px solid ${MIDNIGHT}`,
                height: "2px",
                backgroundColor: "#FFFFFF",
                borderBottom: `1px solid ${BRASS}`,
                boxSizing: "content-box",
              }}
            />
          </header>

          {/* 2. MASTHEAD IDENTITAS SISWA (EDITORIAL TERANG, WARM IVORY) */}
          <div
            className="rounded-sm px-4 py-3 space-y-2"
            style={{
              backgroundColor: IVORY,
              borderTop: `2px solid ${MIDNIGHT}`,
              borderBottom: `1px solid ${STONE}`,
            }}
          >
            <div
              className="text-[8.5px] font-bold uppercase tracking-[0.18em]"
              style={{ color: BRASS }}
            >
              Laporan Eksekutif Pemetaan SNBP 2026
            </div>

            <input
              type="text"
              value={namaSiswaEdit}
              onChange={(e) => setNamaSiswaEdit(e.target.value.toUpperCase())}
              placeholder="NAMA LENGKAP SISWA"
              aria-label="Nama Lengkap Siswa"
              className="font-serif text-[20px] sm:text-[22px] font-bold uppercase tracking-[0.02em] text-[#14213D] placeholder:text-[#9CA3AF] bg-transparent border-b border-dashed border-[#D6D0C4] focus:border-[#14213D] focus:outline-none w-full leading-tight"
            />

            <div className="flex flex-wrap items-center gap-y-1 text-[10px] text-[#374151] pt-0.5">
              <div className="flex items-center gap-1.5 pr-3">
                <span className="text-[#6B7280] uppercase text-[8.5px] font-semibold tracking-[0.08em]">
                  Kelas
                </span>
                <input
                  type="text"
                  value={kelasSiswaEdit}
                  onChange={(e) =>
                    setKelasSiswaEdit(e.target.value.toUpperCase())
                  }
                  placeholder="XII-1"
                  aria-label="Kelas Siswa"
                  className="font-semibold text-[#111827] uppercase bg-transparent border-b border-dashed border-[#D6D0C4] focus:border-[#14213D] focus:outline-none w-16 tabular-nums"
                />
              </div>
              <div className="border-l border-[#D6D0C4] px-3 flex items-center gap-1.5">
                <span className="text-[#6B7280] uppercase text-[8.5px] font-semibold tracking-[0.08em]">
                  Rumpun
                </span>
                <span className="font-semibold text-[#111827]">{rumpun}</span>
              </div>
              <div className="border-l border-[#D6D0C4] px-3 flex items-center gap-1.5">
                <span className="text-[#6B7280] uppercase text-[8.5px] font-semibold tracking-[0.08em]">
                  Peringkat
                </span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {rankingParalel ? `#${rankingParalel}` : "-"}
                </span>
              </div>
              <div className="border-l border-[#D6D0C4] pl-3 flex items-center gap-1.5">
                <span className="text-[#6B7280] uppercase text-[8.5px] font-semibold tracking-[0.08em]">
                  Tanggal Konsultasi
                </span>
                <span className="font-semibold text-[#111827] tabular-nums">
                  {tanggalDisplay}
                </span>
              </div>
            </div>
          </div>

          {/* 3. PITA 4 KPI EDITORIAL MENYATU */}
          <div className="border-y border-[#E5E2DB] bg-white grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E2DB]">
            <div className="py-2.5 px-3 text-center">
              <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] block">
                Indeks Eligible
              </span>
              <span className="text-[20px] font-bold text-[#14213D] tabular-nums leading-tight block mt-0.5">
                {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
              </span>
              <span className="text-[8px] text-[#6B7280] block">
                Referensi sekolah
              </span>
            </div>

            <div className="py-2.5 px-3 text-center">
              <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] block">
                Skor TKA
              </span>
              <span className="text-[20px] font-bold text-[#14213D] tabular-nums leading-tight block mt-0.5">
                {skorTKA > 0 ? skorTKA : "-"}
              </span>
              <span className="text-[8px] text-[#6B7280] block">
                Skala 200–800 (30%)
              </span>
            </div>

            <div className="py-2.5 px-3 text-center">
              <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] block">
                Peringkat Paralel
              </span>
              <span className="text-[20px] font-bold text-[#14213D] tabular-nums leading-tight block mt-0.5">
                {rankingParalel ? `#${rankingParalel}` : "-"}
              </span>
              <span className="text-[8px] text-[#6B7280] block">
                Rumpun {rumpun}
              </span>
            </div>

            <div className="py-2.5 px-3 text-center">
              <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] block">
                Kelengkapan Data
              </span>
              <span
                className="text-[13.5px] font-bold leading-tight block mt-2"
                style={{ color: isDataLengkap ? "#1F5E4B" : "#935E11" }}
              >
                {isDataLengkap ? "Lengkap" : "Perlu Dilengkapi"}
              </span>
              <span className="text-[8px] text-[#6B7280] block mt-0.5">
                Formula 70% + 30%
              </span>
            </div>
          </div>

          {/* 4. PANEL ANALISIS & ESTIMASI PELUANG MASUK PTN */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between border-b border-[#E5E2DB] pb-1">
              <h2 className="text-[10.5px] font-bold text-[#14213D] uppercase tracking-[0.08em]">
                Analisis &amp; Estimasi Peluang Masuk PTN
              </h2>
              <span className="text-[8.5px] text-[#6B7280]">
                Bobot internal: 70% 2 mapel pendukung + 30% skor TKA
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {renderProbabilityCard(1, target1, a1)}
              {renderProbabilityCard(2, target2, a2)}
            </div>
          </div>

          {/* 5. GRAFIK BATANG SVG: MODAL SISWA VS AMBANG ESTIMASI */}
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DB] pb-1">
              <span className="text-[10px] font-bold text-[#14213D] uppercase tracking-[0.08em]">
                Perbandingan Modal Siswa (70/30) vs Ambang Estimasi
              </span>
              <div className="flex items-center gap-4 text-[8.8px] font-medium text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] inline-block"
                    style={{ backgroundColor: MIDNIGHT }}
                  />
                  Modal 70/30
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] inline-block"
                    style={{ backgroundColor: BRASS }}
                  />
                  Ambang Est.
                </span>
              </div>
            </div>

            <div className="pt-1">
              <ScoreVsThresholdSVG
                items={[
                  {
                    label: "Pilihan 1",
                    sublabel: target1
                      ? `${target1.prodi} (${target1.kampus})`
                      : "",
                    modal: a1.modalSNBP,
                    ambang: a1.ambangEst,
                    hasTarget: Boolean(target1),
                  },
                  {
                    label: "Pilihan 2",
                    sublabel: target2
                      ? `${target2.prodi} (${target2.kampus})`
                      : "",
                    modal: a2.modalSNBP,
                    ambang: a2.ambangEst,
                    hasTarget: Boolean(target2),
                  },
                ]}
              />
            </div>
          </div>

          {/* 6. KOTAK STRATEGI PILIHAN & PERINGATAN URUTAN */}
          <div
            className="rounded-sm px-4 py-3 space-y-1.5 text-[9.5px]"
            style={{
              backgroundColor: showUrutanWarning ? "#FBF9F4" : IVORY,
              border: `1px solid ${showUrutanWarning ? "#E5DEC8" : STONE}`,
              borderLeft: `3px solid ${showUrutanWarning ? BRASS : MIDNIGHT}`,
            }}
          >
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-[0.1em] text-[8.5px] text-[#14213D]">
              {showUrutanWarning && (
                <AlertTriangle className="w-3 h-3 text-[#935E11] shrink-0" />
              )}
              <span>
                {showUrutanWarning
                  ? "Peringatan Strategis Urutan Pilihan & Rekomendasi"
                  : "Strategi Pilihan & Rekomendasi Jalur"}
              </span>
            </div>
            <ul className="space-y-1 text-[#374151] leading-[1.45] list-disc pl-4">
              {strategiLines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 7. FOOTER HALAMAN 1 (IDENTIK DENGAN HALAMAN 2) */}
        <ReportFooter pageNumber={1} />
      </section>

      {/* ============================================================ */}
      {/* LEMBAR 2 — GRAFIK TREN, PROFIL MAPEL & PENGESAHAN            */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto bg-white rounded-sm border border-[#E5E2DB] shadow-xl p-6 sm:p-[10mm] flex flex-col justify-between gap-3.5 text-left">
        <div className="space-y-4">
          {/* 1. EDITORIAL RUNNING HEADER PUTIH BERSIH */}
          <header>
            <div className="flex items-center justify-between gap-3 pb-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/logo-tim-ptn.png"
                  alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                  className="w-9 h-9 object-contain rounded-full shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-serif text-[14px] sm:text-[15.5px] font-bold text-[#14213D] leading-tight truncate">
                    Lampiran Analisis Akademik &amp; Tren Rapor
                  </div>
                  <div className="text-[8.5px] font-medium uppercase tracking-[0.12em] text-[#8A6520] truncate">
                    TIM-PTN &bull; SMA Muhammadiyah 18 Jakarta
                  </div>
                </div>
              </div>
              <div className="text-right text-[9.5px] shrink-0 leading-snug">
                <div className="font-serif font-bold text-[#14213D] uppercase">
                  {namaSiswaEdit || "SISWA PESERTA"}
                </div>
                <div className="text-[#6B7280] tabular-nums">
                  Kelas {kelasSiswaEdit || "-"} &bull;{" "}
                  <span className="font-semibold text-[#14213D]">
                    Hal. 2 / 2
                  </span>
                </div>
              </div>
            </div>
            {/* Garis Ganda Tipis (1.5px Midnight + 2px putih + 1px Brass) */}
            <div
              className="w-full"
              style={{
                borderTop: `1.5px solid ${MIDNIGHT}`,
                height: "2px",
                backgroundColor: "#FFFFFF",
                borderBottom: `1px solid ${BRASS}`,
                boxSizing: "content-box",
              }}
            />
          </header>

          {/* 2. GRAFIK GARIS TREN NILAI RAPOR S1–S5 */}
          <div className="space-y-2">
            <h2 className="text-[10px] font-bold text-[#14213D] uppercase tracking-[0.08em] border-b border-[#E5E2DB] pb-1">
              1. Tren Nilai Rapor Semester 1–5 (Mapel Pendukung vs Indeks
              Eligible)
            </h2>

            {pairsAreDifferent ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DB] pb-1">
              <h2 className="text-[10px] font-bold text-[#14213D] uppercase tracking-[0.08em]">
                2. Profil Kekuatan per Mata Pelajaran
              </h2>
              <div className="flex items-center gap-3.5 text-[8.5px] text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 rounded-[1.5px] inline-block"
                    style={{ backgroundColor: MIDNIGHT }}
                  />
                  Mapel Pendukung
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 rounded-[1.5px] inline-block bg-[#8B95A5]"
                    style={{ opacity: 0.72 }}
                  />
                  Mapel Lainnya
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 border-t-2 border-dashed inline-block"
                    style={{ borderColor: BRASS }}
                  />
                  Indeks Eligible
                </span>
              </div>
            </div>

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

          {/* 4. TABEL REKAPITULASI NILAI RAPOR S1–S5 (GARIS HORIZONTAL SAJA) */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10px] font-bold text-[#14213D] uppercase tracking-[0.08em]">
                3. Rekapitulasi Nilai Rapor Semester 1–5
              </h2>
              <span className="text-[8.8px] text-[#4B5563] tabular-nums">
                Indeks Eligible:{" "}
                <strong className="text-[#14213D]">
                  {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
                </strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-[9.5px] border-collapse">
                <thead>
                  <tr
                    className="text-white text-[8.2px] uppercase tracking-[0.08em]"
                    style={{ backgroundColor: MIDNIGHT }}
                  >
                    <th className="px-2.5 py-2 font-semibold">
                      Mata Pelajaran
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      SMT 1
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      SMT 2
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      SMT 3
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      SMT 4
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold text-[#F2DFB3]">
                      SMT 5
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Rerata
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Δ (S5–S1)
                    </th>
                    <th className="px-2 py-2 text-center font-semibold">
                      Peran
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE6DE] border-b border-[#D6D0C4] text-[#374151]">
                  {subjectRows.length > 0 ? (
                    subjectRows.map((row, rIdx) => (
                      <tr
                        key={row.id}
                        style={{
                          backgroundColor:
                            rIdx % 2 === 1 ? "#FCFBF8" : "#FFFFFF",
                        }}
                      >
                        <td className="px-2.5 py-1.5 font-semibold text-[#111827]">
                          {row.name}
                        </td>
                        {[0, 1, 2, 3].map((idx) => (
                          <td
                            key={idx}
                            className="px-1.5 py-1.5 text-center tabular-nums"
                          >
                            {row.vals[idx] > 0 ? row.vals[idx] : "-"}
                          </td>
                        ))}
                        <td
                          className="px-1.5 py-1.5 text-center font-semibold text-[#8A6520] tabular-nums"
                          style={{ backgroundColor: BRASS_TINT }}
                        >
                          {row.vals[4] > 0 ? row.vals[4] : "-"}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-bold text-[#14213D] tabular-nums">
                          {row.avg > 0 ? row.avg.toFixed(1) : "-"}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-semibold tabular-nums">
                          {row.delta === null ? (
                            <span className="text-[#9CA3AF]">-</span>
                          ) : (
                            <span
                              style={{
                                color:
                                  row.delta > 0
                                    ? "#1F5E4B"
                                    : row.delta < 0
                                    ? "#842537"
                                    : "#6B7280",
                              }}
                            >
                              {row.delta > 0
                                ? `+${row.delta.toFixed(1)}`
                                : row.delta.toFixed(1)}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          {row.roles.length > 0 ? (
                            <span className="inline-flex flex-wrap justify-center gap-1">
                              {row.roles.map((r) => (
                                <span
                                  key={r}
                                  className="px-1.5 py-0.5 rounded-full text-[7.5px] font-semibold tabular-nums border"
                                  style={{
                                    backgroundColor: "#F4F5F8",
                                    borderColor: "#CBD5E1",
                                    color: MIDNIGHT,
                                  }}
                                >
                                  {r}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="text-[#9CA3AF]">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-3 text-center text-[#6B7280] italic"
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
            className="rounded-sm px-4 py-2.5 space-y-1 text-[9.5px]"
            style={{
              backgroundColor: "#FCFBF8",
              borderLeft: `2.5px solid ${MIDNIGHT}`,
              borderTop: `1px solid ${STONE}`,
              borderRight: `1px solid ${STONE}`,
              borderBottom: `1px solid ${STONE}`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[8.5px]">
              <span className="font-bold uppercase tracking-[0.1em] text-[#14213D]">
                Catatan Pembimbing BK &amp; Analisis Kekuatan Mapel
              </span>
              {strongestSubj && weakestSubj && (
                <span className="text-[#6B7280] tabular-nums">
                  Tertinggi:{" "}
                  <strong className="text-[#14213D]">
                    {strongestSubj.name} ({strongestSubj.avg.toFixed(1)})
                  </strong>{" "}
                  &bull; Penguatan:{" "}
                  <strong className="text-[#8A6520]">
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
              className="w-full bg-white border border-[#E5E2DB] rounded-sm px-2.5 py-1.5 text-[9.5px] text-[#374151] focus:border-[#14213D] outline-none print:hidden"
            />
            <p className="hidden print:block text-[9.2px] text-[#374151] leading-[1.5]">
              {catatanEdit ||
                "Belum ada catatan konseling khusus. Lengkapi evaluasi linearitas mata pelajaran pendukung bersama pembimbing BK."}
            </p>
          </div>
        </div>

        {/* BOTTOM GROUP: CATATAN METODOLOGI + TTD KEPALA SEKOLAH + FOOTER */}
        <div className="space-y-4 pt-2">
          {/* 6. KOTAK CATATAN METODOLOGI & BATASAN PEMETAAN */}
          <div
            className="flex items-start gap-2.5"
            style={{
              backgroundColor: "#FBF9F4",
              border: "1px solid #E5DEC8",
              borderLeft: `3.5px solid ${BRASS}`,
              borderRadius: "4px",
              padding: "10px 14px",
            }}
          >
            {/* Ikon SVG info/timbangan kecil 13px */}
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke={BRASS}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 mt-[1px]"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <div className="space-y-1">
              <div
                className="uppercase font-bold"
                style={{
                  fontSize: "8.5px",
                  letterSpacing: "0.1em",
                  color: MIDNIGHT,
                }}
              >
                Catatan Metodologi &amp; Batasan Pemetaan
              </div>
              <p
                className="font-sans"
                style={{
                  fontSize: "9px",
                  lineHeight: 1.5,
                  color: "#374151",
                }}
              >
                Model pembobotan{" "}
                <strong className="text-[#111827]">
                  70% mapel pendukung + 30% skor TKA
                </strong>
                , estimasi ambang prodi, klaster keketatan, dan persentase
                estimasi peluang merupakan{" "}
                <strong className="text-[#111827]">
                  instrumen pemetaan internal TIM-PTN SMA Muhammadiyah 18
                  Jakarta
                </strong>{" "}
                untuk pendampingan konseling akademik &mdash;{" "}
                <strong className="text-[#111827]">
                  bukan rumus resmi SNPMB/PTN maupun jaminan kelulusan
                </strong>
                .
              </p>
            </div>
          </div>

          {/* 7. BLOK TANDA TANGAN RATA KANAN — KEPALA SEKOLAH SAJA */}
          <div className="signature-block break-inside-avoid flex justify-end pt-1">
            <div className="w-[255px] text-left font-sans text-[#374151]">
              <div className="flex items-center gap-1 text-[10px] leading-snug">
                <span className="shrink-0">Jakarta,</span>
                <input
                  type="text"
                  value={tanggalDisplay}
                  onChange={(e) => setTanggalEdit(e.target.value)}
                  aria-label="Tanggal Pengesahan"
                  className="bg-transparent border-b border-dashed border-[#D6D0C4] focus:border-[#14213D] focus:outline-none text-[#374151] w-full text-[10px]"
                />
              </div>
              <p className="text-[10px] text-[#374151] leading-snug mt-0.5">
                Mengetahui,
              </p>
              <p className="text-[10px] font-semibold text-[#14213D] leading-snug">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>

              {/* Ruang tanda tangan basah / cap sekolah */}
              <div className="h-[56px]" />

              {/* Nama Kepala Sekolah (Editorial Serif, garis bawah tunggal rapi) */}
              <div
                className="pb-0.5"
                style={{ borderBottom: `1px solid ${MIDNIGHT}` }}
              >
                <input
                  type="text"
                  value={namaKepsekEdit}
                  onChange={(e) => setNamaKepsekEdit(e.target.value)}
                  aria-label="Nama Kepala Sekolah"
                  className="font-serif text-[12px] font-bold text-[#14213D] bg-transparent focus:outline-none w-full"
                />
              </div>

              {/* NBM tanpa garis bawah */}
              <input
                type="text"
                value={nbmKepsekEdit}
                onChange={(e) => setNbmKepsekEdit(e.target.value)}
                aria-label="NBM Kepala Sekolah"
                className="font-sans text-[9.5px] text-[#4B5563] bg-transparent focus:outline-none w-full mt-1 tabular-nums"
              />
            </div>
          </div>

          {/* 8. FOOTER HALAMAN 2 (IDENTIK DENGAN HALAMAN 1) */}
          <ReportFooter pageNumber={2} />
        </div>
      </section>
    </div>
  );
}
