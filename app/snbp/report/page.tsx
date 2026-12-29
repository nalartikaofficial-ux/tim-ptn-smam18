"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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

// Palet Resmi Sekolah: Putih Bersih & Biru Navy Klasik
const NAVY = "#1B365D";
const STEEL = "#3B74A8";
const SLATE_DASH = "#64748B";
const BAR_OTHER = "#94A3B8";
const GRID_LINE = "#E2E8F0";
const AXIS_LINE = "#CBD5E1";
const SANS_STACK =
  'var(--font-jakarta), "Segoe UI", system-ui, Arial, sans-serif';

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

// Sumber tunggal ambang estimasi — identik dengan calcAmbangEst di app/snbp/page.tsx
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

// Status peluang bersih (tanpa latar blok besar)
const getStatusStyle = (peluang: number) => {
  if (peluang <= 0) {
    return {
      label: "Belum Lengkap",
      color: "#64748B",
      bg: "#F8FAFC",
      border: "#CBD5E1",
      bar: "#CBD5E1",
    };
  }
  if (peluang >= 65) {
    return {
      label: "Realistis",
      color: "#166534",
      bg: "#F0FDF4",
      border: "#BBF7D0",
      bar: "#166534",
    };
  }
  if (peluang >= 40) {
    return {
      label: "Moderat",
      color: "#B45309",
      bg: "#FFFBEB",
      border: "#FDE68A",
      bar: "#B45309",
    };
  }
  return {
    label: "Sangat Ketat",
    color: "#991B1B",
    bg: "#FEF2F2",
    border: "#FECACA",
    bar: "#991B1B",
  };
};

// Inline SVG: Grafik Batang Ramping Perbandingan Modal 70/30 vs Ambang Estimasi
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
      <div className="h-[155px] flex items-center justify-center border border-dashed border-[#CBD5E1] rounded-sm text-[10.5px] text-[#64748B] italic">
        Pilih target prodi untuk menampilkan perbandingan skor
      </div>
    );
  }

  const allScores = activeItems
    .flatMap((i) => [i.modal, i.ambang])
    .filter((v) => v > 0);
  const rawMin = allScores.length > 0 ? Math.min(...allScores) : 650;
  const rawMax = allScores.length > 0 ? Math.max(...allScores) : 780;
  const minY = Math.max(200, Math.floor((rawMin - 60) / 50) * 50);
  const maxY = Math.min(800, Math.max(minY + 100, Math.ceil((rawMax + 40) / 50) * 50));

  const tickCount = 3;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round(minY + ((maxY - minY) * i) / tickCount)
  );

  const W = 400;
  const H = 170;
  const padL = 36;
  const padR = 14;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yOf = (v: number) => {
    const clamped = Math.max(minY, Math.min(maxY, v));
    return padT + plotH - ((clamped - minY) / (maxY - minY || 1)) * plotH;
  };

  const groupW = plotW / activeItems.length;
  const barW = 36;
  const gapBar = 10;

  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[170px] block"
        role="img"
        aria-label="Grafik perbandingan modal siswa 70/30 terhadap ambang estimasi prodi"
      >
        {ticks.map((t, i) => {
          const y = yOf(t);
          return (
            <g key={`${t}-${i}`}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={i === 0 ? AXIS_LINE : GRID_LINE}
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="8.8"
                fill="#64748B"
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
            it.sublabel.length > 26
              ? `${it.sublabel.slice(0, 24)}…`
              : it.sublabel;

          return (
            <g key={it.label}>
              <rect
                x={xModal}
                y={yModal}
                width={barW}
                height={Math.max(0, hModal)}
                rx="2"
                fill={NAVY}
              />
              <text
                x={xModal + barW / 2}
                y={
                  it.modal > 0
                    ? Math.max(11, yModal - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={NAVY}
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
                fill={STEEL}
              />
              <text
                x={xAmbang + barW / 2}
                y={
                  it.ambang > 0
                    ? Math.max(11, yAmbang - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={STEEL}
                fontFamily={SANS_STACK}
              >
                {it.ambang > 0 ? it.ambang : "-"}
              </text>

              <text
                x={cx}
                y={H - 17}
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
                y={H - 5}
                textAnchor="middle"
                fontSize="8"
                fill="#64748B"
                fontFamily={SANS_STACK}
              >
                {shortSub}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-[8px] text-[#64748B] px-1">
        <span>Skala sumbu Y dinamis ({minY}–{maxY}) untuk memperjelas selisih skor</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 inline-block rounded-[1.5px]"
              style={{ backgroundColor: NAVY }}
            />
            Modal 70/30
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 inline-block rounded-[1.5px]"
              style={{ backgroundColor: STEEL }}
            />
            Ambang Est.
          </span>
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Grafik Garis Tren Nilai Rapor S1–S5 (Tinggi 175px, Skala Rapat)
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
      <div className="h-[175px] flex items-center justify-center border border-dashed border-[#CBD5E1] rounded-sm text-[10.5px] text-[#64748B] italic">
        Belum ada data nilai semester untuk {title}.
      </div>
    );
  }

  const rawMin = Math.min(...allValid);
  const rawMax = Math.max(...allValid);
  const minY = Math.max(0, Math.floor(rawMin - 3));
  const maxY = Math.min(100, Math.max(minY + 6, Math.ceil(rawMax + 2)));

  const W = compact ? 350 : 520;
  const H = 175;
  const padL = 34;
  const padR = 20;
  const padT = 26;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (idx: number) => padL + (idx / 4) * plotW;
  const yOf = (val: number) =>
    padT + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round(minY + ((maxY - minY) * i) / tickCount)
  );

  const buildPts = (vals: number[]) =>
    vals
      .map((v, i) => ({ x: xOf(i), y: yOf(v), v, i }))
      .filter((p) => Number.isFinite(p.v) && p.v > 0);

  const p1Pts = buildPts(p1Values);
  const p2Pts = buildPts(p2Values);
  const elPts = buildPts(eligibleValues);

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="space-y-1">
      <div className="text-[10px] font-bold text-[#1B365D] px-0.5">
        {title}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[175px] block"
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
                stroke={i === 0 ? AXIS_LINE : GRID_LINE}
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="8.5"
                fill="#64748B"
                fontFamily={SANS_STACK}
              >
                {t}
              </text>
            </g>
          );
        })}

        {["Smt 1", "Smt 2", "Smt 3", "Smt 4", "Smt 5"].map((lbl, i) => (
          <text
            key={lbl}
            x={xOf(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="8.8"
            fontWeight={i === 4 ? "700" : "500"}
            fill={i === 4 ? NAVY : "#475569"}
            fontFamily={SANS_STACK}
          >
            {lbl}
          </text>
        ))}

        {/* Rata-rata Semua Mapel (Putus-putus Abu) */}
        {elPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={SLATE_DASH}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            points={toPolyline(elPts)}
          />
        )}

        {/* P2 (Biru Cerah Solid) */}
        {p2Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={STEEL}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p2Pts)}
          />
        )}

        {/* P1 (Biru Navy Solid Tebal) */}
        {p1Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={NAVY}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p1Pts)}
          />
        )}

        {/* Titik & label angka anti-tabrakan */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const v1 = p1Values[idx] > 0 ? p1Values[idx] : 0;
          const v2 = p2Values[idx] > 0 ? p2Values[idx] : 0;
          const vEl = eligibleValues[idx] > 0 ? eligibleValues[idx] : 0;
          const p1Higher = v1 >= v2;

          return (
            <g key={idx}>
              {vEl > 0 && (
                <circle
                  cx={xOf(idx)}
                  cy={yOf(vEl)}
                  r="2.1"
                  fill="#FFFFFF"
                  stroke={SLATE_DASH}
                  strokeWidth="1.2"
                />
              )}
              {v2 > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(v2)}
                    r="3.2"
                    fill={STEEL}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx)}
                    y={
                      v1 > 0 && p1Higher
                        ? Math.min(padT + plotH - 2, yOf(v2) + 13)
                        : Math.max(12, yOf(v2) - 7)
                    }
                    textAnchor="middle"
                    fontSize="8.3"
                    fontWeight="600"
                    fill={STEEL}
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
                    r="3.4"
                    fill={NAVY}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx)}
                    y={
                      v2 > 0 && !p1Higher
                        ? Math.min(padT + plotH - 2, yOf(v1) + 13)
                        : Math.max(12, yOf(v1) - 7)
                    }
                    textAnchor="middle"
                    fontSize="8.3"
                    fontWeight="700"
                    fill={NAVY}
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

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[8.3px] text-[#475569] pt-1 border-t border-[#E2E8F0]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2.5px] inline-block"
            style={{ backgroundColor: NAVY }}
          />
          <strong className="text-[#1B365D]">P1:</strong> {p1Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2px] inline-block"
            style={{ backgroundColor: STEEL }}
          />
          <strong className="text-[#3B74A8]">P2:</strong> {p2Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 border-t border-dashed inline-block"
            style={{ borderColor: SLATE_DASH }}
          />
          Rata-rata Semua Mapel
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Profil Kekuatan per Mata Pelajaran (Skala X Otomatis Rapat)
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
      <div className="border border-dashed border-[#CBD5E1] rounded-sm p-3 text-center text-[10.5px] text-[#64748B] italic">
        Belum ada rata-rata mata pelajaran untuk ditampilkan.
      </div>
    );
  }

  const rowH = 18;
  const W = 680;
  const padL = 165;
  const padR = 46;
  const padT = 22;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = validRows.length * rowH;
  const H = padT + plotH + padB;

  const minAvg = Math.min(...validRows.map((r) => r.avg));
  const minX = Math.max(60, Math.floor(minAvg - 5));
  const maxX = 100;
  const xOf = (val: number) =>
    padL +
    ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX || 1)) * plotW;

  const tickStep = Math.max(2, Math.round((maxX - minX) / 4));
  const xTicks: number[] = [];
  for (let t = minX; t <= maxX; t += tickStep) xTicks.push(t);
  if (xTicks[xTicks.length - 1] !== maxX) xTicks.push(maxX);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik batang horizontal profil kekuatan per mata pelajaran"
    >
      {xTicks.map((t) => (
        <g key={t}>
          <line
            x1={xOf(t)}
            y1={padT - 2}
            x2={xOf(t)}
            y2={padT + plotH}
            stroke={GRID_LINE}
            strokeWidth="1"
          />
          <text
            x={xOf(t)}
            y={H - 4}
            textAnchor="middle"
            fontSize="8.3"
            fill="#64748B"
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
              fontSize="8.8"
              fontWeight={r.isPendukung ? "700" : "500"}
              fill={r.isPendukung ? NAVY : "#334155"}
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
              fill={r.isPendukung ? NAVY : BAR_OTHER}
            />
            <text
              x={padL + bw + 5}
              y={y + bh - 1.5}
              fontSize="8.5"
              fontWeight="700"
              fill={r.isPendukung ? NAVY : "#334155"}
              fontFamily={SANS_STACK}
            >
              {r.avg.toFixed(1)}
            </text>
          </g>
        );
      })}

      {/* Garis vertikal acuan Indeks Eligible */}
      {eligibleAvg > 0 && (
        <g>
          <line
            x1={xOf(eligibleAvg)}
            y1={padT - 5}
            x2={xOf(eligibleAvg)}
            y2={padT + plotH + 2}
            stroke={STEEL}
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          <text
            x={Math.min(W - padR - 10, Math.max(padL + 42, xOf(eligibleAvg)))}
            y={padT - 9}
            textAnchor="middle"
            fontSize="8.3"
            fontWeight="700"
            fill={STEEL}
            fontFamily={SANS_STACK}
          >
            Indeks Eligible: {eligibleAvg.toFixed(1)}
          </text>
        </g>
      )}
    </svg>
  );
}

// Footer Identik 100% untuk Halaman 1 & Halaman 2
function ReportFooter({ pageNumber }: { pageNumber: 1 | 2 }) {
  return (
    <footer className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between gap-3 text-[8.5px] text-[#64748B] font-sans leading-none">
      <span className="truncate">
        TIM-PTN SMA Muhammadiyah 18 Jakarta &bull; Terakreditasi &quot;A&quot;
        &bull; School of Champion
      </span>
      <span className="shrink-0">smamuh18jakarta.sch.id</span>
      <span className="shrink-0 font-semibold text-[#1B365D] tabular-nums">
        Halaman {pageNumber} dari 2
      </span>
    </footer>
  );
}

export default function LaporanResmiSNBPPage() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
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

  // Auto-height textarea agar tidak ada scrollbar maupun resize icon
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(42, el.scrollHeight)}px`;
  }, [catatanEdit]);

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
      <div className="min-h-screen bg-[#F1F5F9] flex items-center justify-center p-4 font-sans text-[#334155]">
        <div className="bg-white p-7 rounded-sm border border-[#CBD5E1] border-t-[3px] border-t-[#1B365D] shadow-sm text-center space-y-3 max-w-sm w-full">
          <h2 className="font-serif text-lg font-bold text-[#1B365D]">
            Data Laporan Belum Tersedia
          </h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Silakan lengkapi input rapor dan target program studi pada modul
            SNBP terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbp")}
            className="px-4 py-2 bg-[#1B365D] hover:bg-[#244675] text-white rounded-sm text-xs font-semibold cursor-pointer transition-colors"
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

  const showUrutanWarning =
    Boolean(target1) &&
    Boolean(target2) &&
    a1.itk > 0 &&
    a2.itk > 0 &&
    a2.itk < a1.itk;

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

  const getDeltaText = (vals: number[]) => {
    if (vals[0] > 0 && vals[4] > 0) {
      const d = Number((vals[4] - vals[0]).toFixed(1));
      return `${d >= 0 ? "+" : ""}${d.toFixed(1)}`;
    }
    return "-";
  };

  const getStrategiLines = () => {
    const line1 = target1
      ? a1.isLengkap
        ? `Pilihan 1 (${target1.prodi}): Modal ${a1.modalSNBP} vs Ambang ${a1.ambangEst} (${
            a1.gap !== null && a1.gap >= 0 ? "+" : ""
          }${a1.gap ?? 0} poin) — ${getStatusStyle(a1.peluang).label} (${a1.peluang}%).`
        : `Pilihan 1 (${target1.prodi}): Lengkapi 2 mapel pendukung dan skor TKA.`
      : "Pilihan 1 belum dipilih dari database.";

    const line2 = target2
      ? a2.isLengkap
        ? `Pilihan 2 (${target2.prodi}): Klaster ${a2.klaster}, keketatan ${
            a2.itk > 0 ? `${a2.itk.toFixed(2)}%` : "-"
          }, peluang ${a2.peluang}%.${
            showUrutanWarning
              ? " Tinjau ulang urutan karena lebih ketat dari Pilihan 1."
              : " Proporsional sebagai pilihan cadangan."
          }`
        : `Pilihan 2 (${target2.prodi}): Lengkapi 2 mapel pendukung dan skor TKA.`
      : "Pilihan 2 belum dipilih; disarankan tambah prodi cadangan.";

    const isHighRisk =
      ["A1", "A2"].includes(a1.klaster) ||
      ["A1", "A2"].includes(a2.klaster) ||
      (a1.gap !== null && a1.gap < 0) ||
      (a2.gap !== null && a2.gap < 0);

    const line3 = isHighRisk
      ? "Mitigasi: Terdapat target klaster A1/A2 atau selisih negatif — siapkan persiapan paralel SNBT & Mandiri."
      : "Mitigasi: Pertahankan latihan Try Out SNBT berkala hingga pengumuman resmi.";

    return [line1, line2, line3];
  };

  const strategiLines = getStrategiLines();

  const renderTrendIcon = (label: "Naik" | "Stabil" | "Turun" | "-") => {
    if (label === "Naik")
      return <TrendingUp className="w-3 h-3 text-[#166534]" />;
    if (label === "Turun")
      return <TrendingDown className="w-3 h-3 text-[#991B1B]" />;
    return <Minus className="w-3 h-3 text-[#64748B]" />;
  };

  const renderTargetCard = (
    slot: 1 | 2,
    target: ProdiReport | null,
    a: NormalizedTarget
  ) => {
    const status = getStatusStyle(a.peluang);
    const barWidth = Math.max(0, Math.min(100, a.peluang));

    return (
      <div className="rounded-sm border border-[#CBD5E1] bg-white flex flex-col justify-between overflow-hidden">
        {/* Header abu-biru lembut */}
        <div className="px-3.5 py-2 bg-[#F1F5F9] border-b border-[#CBD5E1] flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-[#1B365D]">
            Pilihan {slot} &mdash;{" "}
            {slot === 1 ? "Prioritas Utama" : "Cadangan"}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[8.5px] font-semibold border border-[#CBD5E1] bg-white text-[#334155] tabular-nums shrink-0">
            Klaster {a.klaster}
          </span>
        </div>

        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
          {target ? (
            <>
              <div>
                <div className="text-[13px] font-bold text-[#1B365D] leading-snug">
                  [{target.jenjang || "S1"}] {target.prodi || "-"}
                </div>
                <div className="text-[10.5px] font-medium text-[#64748B]">
                  {target.kampus || "-"}
                </div>
              </div>

              {/* Baris Utama Estimasi Peluang */}
              <div className="pt-1 space-y-1.5">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-medium text-[#64748B] block">
                      Estimasi Peluang
                    </span>
                    <span
                      className="text-[28px] font-bold leading-none tabular-nums block mt-0.5"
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
                <div className="w-full h-[5px] bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: status.bar,
                    }}
                  />
                </div>
              </div>

              {/* Tabel Mini Rincian */}
              <table className="w-full text-[9.5px] border-collapse">
                <tbody className="divide-y divide-[#E2E8F0]">
                  <tr>
                    <td className="py-1 text-[#64748B]">
                      Mapel P1{a.p1Name ? ` (${a.p1Name})` : ""}
                    </td>
                    <td className="py-1 text-right font-semibold text-[#111827] tabular-nums">
                      {a.avgP1 > 0 ? a.avgP1.toFixed(1) : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">
                      Mapel P2{a.p2Name ? ` (${a.p2Name})` : ""}
                    </td>
                    <td className="py-1 text-right font-semibold text-[#111827] tabular-nums">
                      {a.avgP2 > 0 ? a.avgP2.toFixed(1) : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">
                      Kontribusi 70% Pendukung (IRT) / 30% TKA
                    </td>
                    <td className="py-1 text-right font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {a.kontribusiPendukung > 0
                        ? a.kontribusiPendukung.toFixed(1)
                        : "-"}{" "}
                      /{" "}
                      {a.kontribusiTKA > 0 ? a.kontribusiTKA.toFixed(1) : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">Modal 70/30</td>
                    <td className="py-1 text-right font-bold text-[#1B365D] tabular-nums">
                      {a.modalSNBP > 0 ? a.modalSNBP : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">Ambang Estimasi</td>
                    <td className="py-1 text-right font-semibold text-[#3B74A8] tabular-nums">
                      {a.ambangEst > 0 ? a.ambangEst : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">Selisih (Gap)</td>
                    <td
                      className="py-1 text-right font-bold tabular-nums"
                      style={{
                        color:
                          a.gap === null
                            ? "#64748B"
                            : a.gap >= 0
                            ? "#166534"
                            : "#991B1B",
                      }}
                    >
                      {a.gap === null
                        ? "-"
                        : `${a.gap >= 0 ? "+" : ""}${a.gap} poin`}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">
                      Keketatan (ITK) &amp; Rasio
                    </td>
                    <td className="py-1 text-right font-semibold text-[#111827] tabular-nums">
                      {a.itk > 0 ? `${a.itk.toFixed(2)}%` : "-"}
                      {a.rasioPeminat > 0 ? ` (1 : ${a.rasioPeminat})` : ""}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-[#64748B]">Kuota / Peminat</td>
                    <td className="py-1 text-right font-semibold text-[#111827] tabular-nums">
                      {a.dayaTampung > 0 ? a.dayaTampung : "-"} /{" "}
                      {a.peminat > 0 ? a.peminat : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-1 text-[#64748B]">Tren S5 vs S1</td>
                    <td className="pt-1 text-right">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#111827] tabular-nums">
                        {renderTrendIcon(a.trenLabel)}
                        {a.trenLabel === "-" || a.trenDelta === null
                          ? "-"
                          : `${a.trenLabel} (${a.trenDelta >= 0 ? "+" : ""}${a.trenDelta.toFixed(1)})`}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-[#64748B] italic">
              Program studi pilihan {slot} belum dipilih.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#E2E8F0] py-6 px-3 sm:px-6 font-sans text-[#334155] print:bg-white print:p-0">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              body { background: #ffffff !important; padding: 0 !important; margin: 0 !important; }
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
              input, textarea {
                border: none !important;
                background: transparent !important;
                box-shadow: none !important;
                outline: none !important;
                padding: 0 !important;
              }
            }
          `,
        }}
      />

      {/* ACTION BAR ATAS (NO PRINT) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white rounded-sm border border-[#CBD5E1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/snbp")}
          className="px-3.5 py-1.5 rounded-sm border border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#1B365D] font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Rapor</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#64748B] font-medium hidden sm:inline">
            Klik langsung Nama, Kelas, Tanggal, Catatan, atau Nama Kepsek untuk
            mengedit sebelum cetak
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-sm bg-[#1B365D] hover:bg-[#244675] text-white font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan PDF (2 Hal. A4)</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* LEMBAR 1 — RINGKASAN EKSEKUTIF & PELUANG PTN                 */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto mb-6 bg-white border border-[#CBD5E1] shadow-lg p-6 sm:p-[10mm] flex flex-col justify-between gap-4 text-left">
        <div className="space-y-4">
          {/* 1. KOP SURAT RESMI DUAL-LOGO */}
          <header>
            <div className="flex items-center justify-between gap-3 text-center pb-2">
              <img
                src="/logo.png"
                alt="Logo SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="font-serif text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] text-[#1B365D] leading-tight">
                  MAJLIS PENDIDIKAN DASAR DAN MENENGAH
                </div>
                <div className="font-serif text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.03em] text-[#1B365D] leading-tight mt-0.5">
                  PIMPINAN DAERAH MUHAMMADIYAH JAKARTA SELATAN
                </div>
                <h1 className="font-serif text-[15px] sm:text-[19px] font-bold uppercase text-[#1B365D] leading-tight mt-1">
                  SMA MUHAMMADIYAH 18 TERAKREDITASI &quot;A&quot;
                </h1>
                <p className="font-sans text-[8.8px] sm:text-[9.2px] text-[#334155] leading-snug mt-1">
                  Alamat : Jalan Panjang Cipulir Kebayoran Lama Jakarta Selatan
                  12230 &bull; Telp/Fax. 7229192
                </p>
                <p className="font-sans text-[8.5px] sm:text-[8.8px] text-[#334155] leading-snug">
                  Website : https://smamuh18jakarta.sch.id/ &bull; E-mail :
                  smumuh18@gmail.com
                </p>
                <p className="font-sans text-[9px] font-bold text-[#1B365D] mt-1 tracking-[0.06em]">
                  TIM-PTN &nbsp;&bull;&nbsp; School of Champion
                </p>
              </div>
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain rounded-full shrink-0"
              />
            </div>

            {/* Garis Ganda Klasik Resmi (2px solid + 2px putih + 0.75px solid) */}
            <div
              className="w-full"
              style={{
                borderTop: `2px solid ${NAVY}`,
                height: "2px",
                backgroundColor: "#FFFFFF",
                borderBottom: `0.75px solid ${NAVY}`,
                boxSizing: "content-box",
              }}
            />
          </header>

          {/* 2. JUDUL LAPORAN & TABEL IDENTITAS 2 KOLOM TIPIS */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-[17px] font-bold text-[#1B365D] leading-tight">
                Laporan Pemetaan Peluang SNBP 2026
              </h2>
              <span className="text-[10px] text-[#64748B] tabular-nums">
                Tanggal Konsultasi: {tanggalDisplay}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-[10px]">
              {/* Kolom Kiri */}
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 text-[#64748B] w-28">Nama Siswa</td>
                    <td className="py-1.5 px-1 text-[#64748B] w-2">:</td>
                    <td className="py-1.5">
                      <input
                        type="text"
                        value={namaSiswaEdit}
                        onChange={(e) =>
                          setNamaSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="NAMA LENGKAP SISWA"
                        aria-label="Nama Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 rounded-sm print:bg-transparent print:ring-0 font-bold text-[#111827] uppercase"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 text-[#64748B]">Kelas</td>
                    <td className="py-1.5 px-1 text-[#64748B]">:</td>
                    <td className="py-1.5">
                      <input
                        type="text"
                        value={kelasSiswaEdit}
                        onChange={(e) =>
                          setKelasSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="XII-1"
                        aria-label="Kelas Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 rounded-sm print:bg-transparent print:ring-0 font-semibold text-[#111827] uppercase tabular-nums"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Kolom Kanan */}
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 text-[#64748B] w-32">
                      Rumpun / Peringkat
                    </td>
                    <td className="py-1.5 px-1 text-[#64748B] w-2">:</td>
                    <td className="py-1.5 font-semibold text-[#111827] tabular-nums">
                      {rumpun} &bull;{" "}
                      {rankingParalel ? `Peringkat #${rankingParalel}` : "-"}
                    </td>
                  </tr>
                  <tr className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 text-[#64748B]">
                      Indeks Eligible / TKA
                    </td>
                    <td className="py-1.5 px-1 text-[#64748B]">:</td>
                    <td className="py-1.5 font-semibold text-[#111827] tabular-nums">
                      {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}{" "}
                      <span className="font-normal text-[#64748B]">
                        (ref. semua mapel)
                      </span>{" "}
                      &bull; TKA{" "}
                      <span className="text-[#1B365D]">
                        {skorTKA > 0 ? skorTKA : "-"}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. ANALISIS PELUANG MASUK PTN (70% MAPEL PENDUKUNG + 30% SKOR TKA) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#CBD5E1] pb-1">
              <h3 className="text-[11px] font-bold text-[#1B365D]">
                Analisis Peluang Masuk PTN
              </h3>
              <span className="text-[9px] text-[#64748B]">
                Model internal: 70% rata-rata 2 mapel pendukung (skala 200–800)
                + 30% skor TKA
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {renderTargetCard(1, target1, a1)}
              {renderTargetCard(2, target2, a2)}
            </div>
          </div>

          {/* 4. GRAFIK RAMPING (60%) & STRATEGI REKOMENDASI (40%) SEJAJAR */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start pt-1">
            <div className="sm:col-span-7 space-y-1.5">
              <h3 className="text-[10.5px] font-bold text-[#1B365D] border-b border-[#E2E8F0] pb-1">
                Perbandingan Modal 70/30 vs Ambang Estimasi
              </h3>
              <ScoreVsThresholdSVG
                items={[
                  {
                    label: "Pilihan 1",
                    sublabel: target1
                      ? `${target1.prodi} — ${target1.kampus}`
                      : "",
                    modal: a1.modalSNBP,
                    ambang: a1.ambangEst,
                    hasTarget: Boolean(target1),
                  },
                  {
                    label: "Pilihan 2",
                    sublabel: target2
                      ? `${target2.prodi} — ${target2.kampus}`
                      : "",
                    modal: a2.modalSNBP,
                    ambang: a2.ambangEst,
                    hasTarget: Boolean(target2),
                  },
                ]}
              />
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <h3 className="text-[10.5px] font-bold text-[#1B365D] border-b border-[#E2E8F0] pb-1">
                Strategi &amp; Rekomendasi Pilihan
              </h3>
              <div
                className="pl-3.5 py-1 space-y-2 text-[9.5px] text-[#334155] leading-[1.5]"
                style={{ borderLeft: `2.5px solid ${NAVY}` }}
              >
                {showUrutanWarning && (
                  <p className="flex items-start gap-1.5 font-semibold text-[#991B1B]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      Peringatan: Pilihan 2 ({a2.itk.toFixed(2)}%) lebih ketat
                      daripada Pilihan 1 ({a1.itk.toFixed(2)}%).
                    </span>
                  </p>
                )}
                <ul className="space-y-1.5 list-disc pl-3.5">
                  {strategiLines.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* 5. FOOTER HALAMAN 1 */}
        <ReportFooter pageNumber={1} />
      </section>

      {/* ============================================================ */}
      {/* LEMBAR 2 — ANALISIS TREN RAPOR, PROFIL MAPEL & PENGESAHAN    */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] mx-auto bg-white border border-[#CBD5E1] shadow-lg p-6 sm:p-[10mm] flex flex-col justify-between gap-3.5 text-left">
        <div className="space-y-3.5">
          {/* 1. HEADER LANJUTAN MINIMALIS */}
          <header className="pb-2 border-b border-[#1B365D] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-8 h-8 object-contain rounded-full shrink-0"
              />
              <h2 className="font-serif text-[14.5px] font-bold text-[#1B365D] leading-tight truncate">
                Lampiran Analisis Akademik &amp; Tren Rapor
              </h2>
            </div>
            <div className="text-right text-[9.5px] shrink-0 leading-snug text-[#334155]">
              <div className="font-bold text-[#111827] uppercase">
                {namaSiswaEdit || "SISWA PESERTA"}
              </div>
              <div className="text-[#64748B] tabular-nums">
                Kelas {kelasSiswaEdit || "-"} &bull;{" "}
                <span className="font-semibold text-[#1B365D]">
                  Halaman 2 dari 2
                </span>
              </div>
            </div>
          </header>

          {/* 2. BAGIAN 1 — GRAFIK GARIS TREN RAPOR S1–S5 */}
          <div className="space-y-1.5">
            <h3 className="text-[10.5px] font-bold text-[#1B365D] border-b border-[#E2E8F0] pb-1">
              1. Tren Nilai Rapor Semester 1–5
            </h3>

            {pairsAreDifferent ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TrendLineChartSVG
                  title="Pilihan 1 — Mapel Pendukung"
                  p1Label={a1.p1Name}
                  p1Values={getSeriesVals(a1.p1Id)}
                  p2Label={a1.p2Name}
                  p2Values={getSeriesVals(a1.p2Id)}
                  eligibleValues={eligiblePerSem}
                  compact
                />
                <TrendLineChartSVG
                  title="Pilihan 2 — Mapel Pendukung"
                  p1Label={a2.p1Name}
                  p1Values={getSeriesVals(a2.p1Id)}
                  p2Label={a2.p2Name}
                  p2Values={getSeriesVals(a2.p2Id)}
                  eligibleValues={eligiblePerSem}
                  compact
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-9">
                  <TrendLineChartSVG
                    title={
                      t1HasPair
                        ? "Mapel Pendukung (Pilihan 1 & 2)"
                        : t2HasPair
                        ? "Mapel Pendukung (Pilihan 2)"
                        : "Rata-rata Nilai Semua Mapel per Semester"
                    }
                    p1Label={t1HasPair ? a1.p1Name : a2.p1Name}
                    p1Values={getSeriesVals(t1HasPair ? a1.p1Id : a2.p1Id)}
                    p2Label={t1HasPair ? a1.p2Name : a2.p2Name}
                    p2Values={getSeriesVals(t1HasPair ? a1.p2Id : a2.p2Id)}
                    eligibleValues={eligiblePerSem}
                  />
                </div>
                <div className="sm:col-span-3 border-l border-[#E2E8F0] pl-3 space-y-2 text-[9.5px] tabular-nums">
                  <div className="font-bold text-[#1B365D] text-[10px]">
                    Perubahan S1 → S5
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[8.5px]">
                      {t1HasPair ? a1.p1Name || "Mapel P1" : a2.p1Name || "Mapel P1"}
                    </span>
                    <strong className="text-[#1B365D]">
                      Δ {getDeltaText(getSeriesVals(t1HasPair ? a1.p1Id : a2.p1Id))}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[8.5px]">
                      {t1HasPair ? a1.p2Name || "Mapel P2" : a2.p2Name || "Mapel P2"}
                    </span>
                    <strong className="text-[#3B74A8]">
                      Δ {getDeltaText(getSeriesVals(t1HasPair ? a1.p2Id : a2.p2Id))}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[8.5px]">
                      Rata-rata Semua Mapel
                    </span>
                    <strong className="text-[#334155]">
                      Δ {getDeltaText(eligiblePerSem)}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. BAGIAN 2 — GRAFIK BATANG HORIZONTAL PROFIL MAPEL */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-1">
              <h3 className="text-[10.5px] font-bold text-[#1B365D]">
                2. Profil Kekuatan per Mata Pelajaran
              </h3>
              <div className="flex items-center gap-3.5 text-[8.5px] text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 rounded-[1.5px] inline-block"
                    style={{ backgroundColor: NAVY }}
                  />
                  Mapel Pendukung
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 rounded-[1.5px] inline-block"
                    style={{ backgroundColor: BAR_OTHER }}
                  />
                  Mapel Lainnya
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 border-t-2 border-dashed inline-block"
                    style={{ borderColor: STEEL }}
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

          {/* 4. BAGIAN 3 — TABEL REKAPITULASI NILAI RAPOR S1–S5 */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[10.5px] font-bold text-[#1B365D]">
                3. Rekapitulasi Nilai Rapor Semester 1–5
              </h3>
              <span className="text-[9px] text-[#475569] tabular-nums">
                Indeks Eligible:{" "}
                <strong className="text-[#1B365D]">
                  {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
                </strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-[9.5px] border-collapse">
                <thead>
                  <tr
                    className="text-white text-[9px]"
                    style={{ backgroundColor: NAVY }}
                  >
                    <th className="px-2.5 py-2 font-semibold">
                      Mata Pelajaran
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Smt 1
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Smt 2
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Smt 3
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Smt 4
                    </th>
                    <th className="px-1.5 py-2 text-center font-semibold">
                      Smt 5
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
                <tbody className="divide-y divide-[#E2E8F0] border-b border-[#CBD5E1] text-[#334155]">
                  {subjectRows.length > 0 ? (
                    subjectRows.map((row) => (
                      <tr key={row.id}>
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
                        <td className="px-1.5 py-1.5 text-center font-semibold text-[#111827] bg-[#F8FAFC] tabular-nums">
                          {row.vals[4] > 0 ? row.vals[4] : "-"}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-bold text-[#1B365D] tabular-nums">
                          {row.avg > 0 ? row.avg.toFixed(1) : "-"}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-semibold tabular-nums">
                          {row.delta === null ? (
                            <span className="text-[#94A3B8]">-</span>
                          ) : (
                            <span
                              style={{
                                color:
                                  row.delta > 0
                                    ? "#166534"
                                    : row.delta < 0
                                    ? "#991B1B"
                                    : "#64748B",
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
                                  className="px-1.5 py-0.5 rounded-sm bg-[#F1F5F9] border border-[#CBD5E1] text-[#1B365D] text-[7.5px] font-semibold tabular-nums"
                                >
                                  {r}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-3 text-center text-[#64748B] italic"
                      >
                        Belum ada data mata pelajaran rapor yang dimasukkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. CATATAN PEMBIMBING BK (SATU AREA BERSIH, TANPA DOUBLE BORDER & RESIZE ICON) */}
          <div
            className="pl-3.5 py-1 space-y-1 text-[9.5px]"
            style={{ borderLeft: `3px solid ${NAVY}` }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-[#1B365D] text-[10px]">
                Catatan Pembimbing BK
              </span>
              {strongestSubj && weakestSubj && (
                <span className="text-[8.8px] text-[#64748B] tabular-nums">
                  Tertinggi:{" "}
                  <strong className="text-[#111827]">
                    {strongestSubj.name} ({strongestSubj.avg.toFixed(1)})
                  </strong>{" "}
                  &bull; Perlu penguatan:{" "}
                  <strong className="text-[#111827]">
                    {weakestSubj.name} ({weakestSubj.avg.toFixed(1)})
                  </strong>
                </span>
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={3}
              value={catatanEdit}
              onChange={(e) => setCatatanEdit(e.target.value)}
              placeholder="Tuliskan catatan konseling dan rekomendasi pendampingan..."
              className="w-full border-0 bg-transparent outline-none resize-none overflow-hidden hover:bg-slate-50 focus:bg-blue-50/50 rounded-sm text-[9.5px] leading-[1.5] text-[#334155] print:hidden"
            />
            <p className="hidden print:block text-[9.5px] leading-[1.5] text-[#334155] whitespace-pre-line">
              {catatanEdit ||
                "Belum ada catatan konseling khusus. Lengkapi evaluasi linearitas mata pelajaran pendukung bersama pembimbing BK."}
            </p>
          </div>
        </div>

        {/* BOTTOM GROUP: METODOLOGI + TTD KEPALA SEKOLAH + FOOTER */}
        <div className="space-y-3.5 pt-1">
          {/* 6. CATATAN METODOLOGI & BATASAN PEMETAAN */}
          <div
            className="flex items-start gap-2.5 rounded-sm px-3.5 py-2.5"
            style={{
              backgroundColor: "#F4F6F9",
              border: "1px solid #CBD5E1",
              borderLeft: `3px solid ${NAVY}`,
            }}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke={NAVY}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 mt-[2px]"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <div className="space-y-0.5">
              <div className="text-[9px] font-bold text-[#1B365D]">
                Catatan Metodologi &amp; Batasan Pemetaan
              </div>
              <p className="text-[8.8px] leading-[1.5] text-[#334155]">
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

          {/* 7. PENGESAHAN (HANYA TANGGAL & MENGETAHUI KEPALA SEKOLAH, RATA KANAN) */}
          <div className="signature-block break-inside-avoid flex justify-end pt-1">
            <div className="w-[250px] text-left font-sans text-[#334155]">
              <div className="flex items-center gap-1 text-[10px] leading-snug">
                <span className="shrink-0">Jakarta,</span>
                <input
                  type="text"
                  value={tanggalDisplay}
                  onChange={(e) => setTanggalEdit(e.target.value)}
                  aria-label="Tanggal Pengesahan"
                  className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 rounded-sm print:bg-transparent print:ring-0 text-[10px] text-[#334155]"
                />
              </div>
              <p className="text-[10px] text-[#334155] leading-snug mt-0.5">
                Mengetahui,
              </p>
              <p className="text-[10px] font-semibold text-[#1B365D] leading-snug">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>

              {/* Ruang tanda tangan basah */}
              <div className="h-[56px]" />

              {/* Nama Kepala Sekolah — 1 garis bawah tipis rapi */}
              <input
                type="text"
                value={namaKepsekEdit}
                onChange={(e) => setNamaKepsekEdit(e.target.value)}
                aria-label="Nama Kepala Sekolah"
                className="w-full font-serif text-[12px] font-bold text-[#1B365D] bg-transparent outline-none border-b border-[#1B365D] pb-0.5 hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent print:ring-0"
              />

              {/* NBM tanpa garis bawah */}
              <input
                type="text"
                value={nbmKepsekEdit}
                onChange={(e) => setNbmKepsekEdit(e.target.value)}
                aria-label="NBM Kepala Sekolah"
                className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 rounded-sm print:bg-transparent print:ring-0 font-sans text-[9.5px] text-[#475569] mt-1 tabular-nums"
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
