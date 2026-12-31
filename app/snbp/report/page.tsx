"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Printer, ArrowLeft } from "lucide-react";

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
  raporSemuaMapel800?: number;
  modalRaporSNBP?: number;
  tkaTerbobot?: number;
  jumlahCocokTKA?: number;
  selisihTKAVsRapor?: number;
  betaLinearitas?: number;
  betaValidasi?: number;
  betaBottleneck?: number;
  betaTKA?: number;
  adaBottleneckTKA?: boolean;
  tkaSource?: string;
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
  raporSemuaMapel800: number;
  modalRaporSNBP: number;
  tkaTerbobot: number;
  jumlahCocokTKA: number;
  selisihTKAVsRapor: number;
  betaLinearitas: number;
  betaValidasi: number;
  betaBottleneck: number;
  betaTKA: number;
  adaBottleneckTKA: boolean;
  tkaSource: string;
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
  rankingParalel?: number | string | null;
  rumpun?: string;
  statusEligible?: "Eligible" | "Tidak Eligible";
  tanggal?: string;
  target1?: ProdiReport | null;
  target2?: ProdiReport | null;
  grandAvgRapor?: number;
  indeksEligible?: number;
  raporSemuaMapel800?: number;
  modalRaporSNBP?: number;
  indeksEligiblePerSemester?: number[];
  raporIRT?: number;
  skorTKA?: number;
  tkaDetail?: {
    skala?: "100" | "800";
    wajib?: { mapel: string; nilai: number }[];
    pilihan?: { mapel: string; nilai: number }[];
    rataBiasa?: number;
    rataBiasaAsli?: number;
    rataBiasa800?: number;
  } | null;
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

// Palet cetak resmi kontras tinggi (2 tingkat biru lebih cerah & tegas vs hitam)
const NAVY = "#1E40AF";
const BLUE_COMP = "#3B82F6";
const BLACK = "#000000";
const DARK_GRAY = "#333333";
const GRID_GRAY = "#CBD5E1";
const AXIS_GRAY = "#666666";
const SERIF_FONT = '"Times New Roman", Georgia, serif';
const SANS_FONT = 'Arial, "Segoe UI", "Helvetica Neue", sans-serif';

const DEFAULT_CATATAN_BK =
  "Nilai pada mata pelajaran pendukung menunjukkan perkembangan yang baik dari semester 1 sampai semester 5. Fokuskan belajar pada kestabilan nilai semester akhir, sekaligus mulai rutin berlatih soal SNBT sebagai jalur cadangan.";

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

// Warna status peluang (teks angka & progress bar tipis saja)
const getStatusInfo = (peluang: number) => {
  if (peluang <= 0) {
    return { label: "Belum Lengkap", color: "#000000", bar: "#9CA3AF" };
  }
  if (peluang >= 65) {
    return { label: "Realistis", color: "#0F5132", bar: "#0F5132" };
  }
  if (peluang >= 40) {
    return { label: "Moderat", color: "#8A4B08", bar: "#8A4B08" };
  }
  return { label: "Sangat Ketat", color: "#842029", bar: "#842029" };
};

// Inline SVG: Bar Chart Perbandingan Modal 50/50 vs Ambang Estimasi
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
      <div className="h-[155px] flex items-center justify-center border border-[#333333] text-[10px] text-[#000000]">
        Pilih target program studi terlebih dahulu untuk melihat perbandingan
        skor.
      </div>
    );
  }

  const allScores = activeItems
    .flatMap((i) => [i.modal, i.ambang])
    .filter((v) => v > 0);
  const rawMin = allScores.length > 0 ? Math.min(...allScores) : 650;
  const rawMax = allScores.length > 0 ? Math.max(...allScores) : 780;
  const minY = Math.max(200, Math.floor((rawMin - 60) / 50) * 50);
  const maxY = Math.min(
    800,
    Math.max(minY + 100, Math.ceil((rawMax + 40) / 50) * 50)
  );

  const tickCount = 3;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round(minY + ((maxY - minY) * i) / tickCount)
  );

  const W = 390;
  const H = 186;
  const padL = 36;
  const padR = 14;
  const padT = 24;
  const padB = 38;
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
        className="w-full h-[186px] block"
        role="img"
        aria-label="Grafik perbandingan modal rapor SNBP 50/50 terhadap ambang estimasi prodi"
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
                stroke={i === 0 ? AXIS_GRAY : GRID_GRAY}
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill={BLACK}
                fontFamily={SANS_FONT}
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
              ? `${it.sublabel.slice(0, 24)}...`
              : it.sublabel;

          return (
            <g key={it.label}>
              <rect
                x={xModal}
                y={yModal}
                width={barW}
                height={Math.max(0, hModal)}
                fill={NAVY}
              />
              <text
                x={xModal + barW / 2}
                y={
                  it.modal > 0
                    ? Math.max(12, yModal - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.modal > 0 ? it.modal : "-"}
              </text>

              <rect
                x={xAmbang}
                y={yAmbang}
                width={barW}
                height={Math.max(0, hAmbang)}
                fill={BLUE_COMP}
              />
              <text
                x={xAmbang + barW / 2}
                y={
                  it.ambang > 0
                    ? Math.max(12, yAmbang - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.ambang > 0 ? it.ambang : "-"}
              </text>

              <text
                x={cx}
                y={H - 18}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.label}
              </text>
              <text
                x={cx}
                y={H - 5}
                textAnchor="middle"
                fontSize="9"
                fill="#222222"
                fontFamily={SANS_FONT}
              >
                {shortSub}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#000000] px-0.5">
        <span>Skala sumbu Y: {minY} sampai {maxY}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: NAVY }}
            />
            Modal 50/50
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: BLUE_COMP }}
            />
            Ambang Estimasi
          </span>
        </span>
      </div>
    </div>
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
      <div className="h-[144px] flex items-center justify-center border border-[#333333] text-[10px] text-[#000000]">
        Belum ada data nilai semester untuk {title}.
      </div>
    );
  }

  const rawMin = Math.min(...allValid);
  const rawMax = Math.max(...allValid);
  const minY = Math.max(0, Math.floor(rawMin - 3));
  const maxY = Math.min(100, Math.max(minY + 6, Math.ceil(rawMax + 2)));

  const W = compact ? 360 : 540;
  const H = 144;
  const padL = 34;
  const padR = 20;
  const padT = 22;
  const padB = 24;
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
    <div className="space-y-0.5">
      <div className="text-[10px] font-bold text-[#000000]">{title}</div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[144px] block"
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
                stroke={i === 0 ? AXIS_GRAY : GRID_GRAY}
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill={BLACK}
                fontFamily={SANS_FONT}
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
            fontSize="9"
            fontWeight={i === 4 ? "700" : "500"}
            fill={BLACK}
            fontFamily={SANS_FONT}
          >
            {lbl}
          </text>
        ))}

        {/* Rata-rata Semua Mapel (Putus-putus #333333) */}
        {elPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={DARK_GRAY}
            strokeWidth="1.5"
            strokeDasharray="4 3"
            points={toPolyline(elPts)}
          />
        )}

        {/* P2 (#3B82F6 solid) */}
        {p2Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={BLUE_COMP}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(p2Pts)}
          />
        )}

        {/* P1 (#1E40AF solid tebal) */}
        {p1Pts.length >= 2 && (
          <polyline
            fill="none"
            stroke={NAVY}
            strokeWidth="2.2"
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
                  stroke={DARK_GRAY}
                  strokeWidth="1.2"
                />
              )}
              {v2 > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(v2)}
                    r="3.2"
                    fill={BLUE_COMP}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx)}
                    y={
                      v1 > 0 && p1Higher
                        ? Math.min(padT + plotH - 2, yOf(v2) + 14)
                        : Math.max(12, yOf(v2) - 7)
                    }
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="600"
                    fill={BLACK}
                    fontFamily={SANS_FONT}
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
                        ? Math.min(padT + plotH - 2, yOf(v1) + 14)
                        : Math.max(12, yOf(v1) - 7)
                    }
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill={BLACK}
                    fontFamily={SANS_FONT}
                  >
                    {v1}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[9px] text-[#000000] pt-1 border-t border-[#CBD5E1]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2.2px] inline-block"
            style={{ backgroundColor: NAVY }}
          />
          <strong>P1:</strong> {p1Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2px] inline-block"
            style={{ backgroundColor: BLUE_COMP }}
          />
          <strong>P2:</strong> {p2Label || "-"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 border-t border-dashed inline-block"
            style={{ borderColor: DARK_GRAY }}
          />
          Rata-rata Semua Mapel
        </span>
      </div>
    </div>
  );
}

// Inline SVG: Profil Kekuatan per Mata Pelajaran (Skala X Rapat Otomatis)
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
      <div className="border border-[#333333] p-3 text-center text-[10px] text-[#000000]">
        Belum ada rata-rata mata pelajaran untuk ditampilkan.
      </div>
    );
  }

  const isDense = validRows.length > 8;
  const rowH = isDense ? 17.5 : 21.5;
  const barThickness = isDense ? 10 : 12;
  const W = 780;
  const padL = 178;
  const padR = 46;
  const padT = 18;
  const padB = 13;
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
            stroke={GRID_GRAY}
            strokeWidth="1"
          />
          <text
            x={xOf(t)}
            y={H - 3}
            textAnchor="middle"
            fontSize="9"
            fill={BLACK}
            fontFamily={SANS_FONT}
          >
            {t}
          </text>
        </g>
      ))}

      {validRows.map((r, i) => {
        const y = padT + i * rowH + (rowH - barThickness) / 2;
        const bh = barThickness;
        const bw = Math.max(2, xOf(r.avg) - padL);
        const shortName =
          r.name.length > 26 ? `${r.name.slice(0, 24)}...` : r.name;

        return (
          <g key={r.id}>
            <text
              x={padL - 8}
              y={y + bh - 1.5}
              textAnchor="end"
              fontSize="9.2"
              fontWeight={r.isPendukung ? "700" : "500"}
              fill={BLACK}
              fontFamily={SANS_FONT}
            >
              {shortName}
            </text>
            <rect
              x={padL}
              y={y}
              width={bw}
              height={bh}
              fill={r.isPendukung ? NAVY : "#6B7280"}
            />
            <text
              x={padL + bw + 6}
              y={y + bh - 1.5}
              fontSize="9"
              fontWeight="700"
              fill={BLACK}
              fontFamily={SANS_FONT}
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
            stroke={BLUE_COMP}
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          <text
            x={Math.min(W - padR - 14, Math.max(padL + 46, xOf(eligibleAvg)))}
            y={padT - 9}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill={BLACK}
            fontFamily={SANS_FONT}
          >
            Indeks Eligible: {eligibleAvg.toFixed(1)}
          </text>
        </g>
      )}
    </svg>
  );
}

// Footer Identik Hal. 1 & Hal. 2 (terjangkar di bawah lewat mt-auto)
function ReportFooter({ pageNumber }: { pageNumber: 1 | 2 }) {
  return (
    <footer
      className="report-footer mt-auto pt-1.5 pb-0 border-t border-[#333333] flex items-center justify-between gap-3 text-[9px] text-[#111111] leading-none"
      style={{ fontFamily: SANS_FONT }}
    >
      <span className="truncate">
        TIM-PTN SMA Muhammadiyah 18 Jakarta - School of Champion
      </span>
      <span className="shrink-0">smamuh18jakarta.sch.id</span>
      <span className="shrink-0 font-bold text-[#000000] tabular-nums">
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
  const [catatanEdit, setCatatanEdit] = useState(DEFAULT_CATATAN_BK);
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
        const savedNote = (parsed.catatanKonseling || "").trim();
        setCatatanEdit(savedNote || DEFAULT_CATATAN_BK);
      } catch {
        setData(null);
      }
    }
  }, []);

  // Auto-height textarea tanpa scrollbar dan tanpa ikon resize
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(32, el.scrollHeight)}px`;
  }, [catatanEdit]);

  // Nama file default saat Save as PDF
  useEffect(() => {
    if (typeof document === "undefined") return;
    const clean = (s: string) =>
      s.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
    const parts = ["SNBP_2027", clean(kelasSiswaEdit), clean(namaSiswaEdit)].filter(Boolean);
    document.title = parts.join("_");
  }, [namaSiswaEdit, kelasSiswaEdit]);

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
      <div
        className="min-h-screen bg-[#E5E7EB] flex items-center justify-center p-4 text-[#000000]"
        style={{ fontFamily: SANS_FONT }}
      >
        <div className="bg-white p-7 border border-[#333333] text-center space-y-3 max-w-sm w-full">
          <h2
            className="text-lg font-bold text-[#1E40AF]"
            style={{ fontFamily: SERIF_FONT }}
          >
            Data Laporan Belum Tersedia
          </h2>
          <p className="text-xs text-[#222222] leading-relaxed">
            Silakan lengkapi input nilai rapor dan target program studi pada
            halaman SNBP terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbp")}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
          >
            Kembali ke Input SNBP
          </button>
        </div>
      </div>
    );
  }

  const rankingDisplay = (() => {
    if (data.rankingParalel === null || data.rankingParalel === undefined) {
      return "-";
    }
    const cleaned = String(data.rankingParalel).replace(/^#+\s*/, "").trim();
    if (!cleaned || cleaned === "0") return "-";
    return cleaned;
  })();
  const rawRumpun = String(data.rumpun || "").trim().toUpperCase();
  const rumpun =
    rawRumpun === "SAINTEK"
      ? "IPA"
      : rawRumpun === "SOSHUM"
      ? "IPS"
      : rawRumpun || "-";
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
    const raporSemuaMapel800 = safeNumber(
      analisis?.raporSemuaMapel800 ?? data.raporSemuaMapel800 ?? data.raporIRT
    );
    const modalRaporSNBP = safeNumber(
      analisis?.modalRaporSNBP ?? analisis?.modalSNBP
    );
    const tkaTerbobot = safeNumber(analisis?.tkaTerbobot ?? skorTKA);
    const jumlahCocokTKA = safeNumber(analisis?.jumlahCocokTKA);
    const selisihTKAVsRapor = safeNumber(analisis?.selisihTKAVsRapor);
    const betaLinearitas = safeNumber(analisis?.betaLinearitas);
    const betaValidasi = safeNumber(analisis?.betaValidasi);
    const betaBottleneck = safeNumber(analisis?.betaBottleneck);
    const betaTKA = safeNumber(analisis?.betaTKA);
    const adaBottleneckTKA = Boolean(analisis?.adaBottleneckTKA);
    const tkaSource = String(analisis?.tkaSource || (data.tkaDetail ? "5mapel" : "legacy"));
    const modalSNBP = safeNumber(analisis?.modalRaporSNBP ?? analisis?.modalSNBP);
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
      raporSemuaMapel800,
      modalRaporSNBP,
      tkaTerbobot,
      jumlahCocokTKA,
      selisihTKAVsRapor,
      betaLinearitas,
      betaValidasi,
      betaBottleneck,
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
    if (a1.p1Id === m.id) roles.push("P1 (T1)");
    if (a1.p2Id === m.id) roles.push("P2 (T1)");
    if (a2.p1Id === m.id) roles.push("P1 (T2)");
    if (a2.p2Id === m.id) roles.push("P2 (T2)");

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

  // Narasi paragraf natural tanpa bullet list dan tanpa em-dash kaku
  const buildNarasiPertimbangan = (): string[] => {
    if (!target1 && !target2) {
      return [
        "Pilih target program studi terlebih dahulu untuk menampilkan ringkasan pertimbangan pilihan.",
      ];
    }

    const parts1: string[] = [];
    if (target1) {
      if (a1.isLengkap && a1.gap !== null) {
        const arah =
          a1.gap > 0
            ? `berada ${a1.gap} poin di atas ambang estimasi (${a1.ambangEst})`
            : a1.gap < 0
            ? `masih terpaut ${Math.abs(a1.gap)} poin di bawah ambang estimasi (${a1.ambangEst})`
            : `tepat menyentuh ambang estimasi (${a1.ambangEst})`;
        parts1.push(
          `Untuk pilihan pertama di ${target1.prodi} ${target1.kampus}, modal siswa sebesar ${a1.modalSNBP} ${arah} dengan perkiraan peluang ${a1.peluang}% (${getStatusInfo(a1.peluang).label.toLowerCase()}).`
        );
      } else {
        parts1.push(
          `Data pilihan pertama di ${target1.prodi} ${target1.kampus} belum lengkap. Pastikan dua mata pelajaran pendukung dan skor TKA sudah terisi.`
        );
      }
    }

    if (target2) {
      if (a2.isLengkap) {
        const selisihT2 =
          a2.gap !== null
            ? a2.gap >= 0
              ? `selisih +${a2.gap} poin`
              : `selisih ${a2.gap} poin`
            : "";
        let kalimatT2 = `Pilihan kedua di ${target2.prodi} ${target2.kampus} berada pada klaster keketatan ${a2.klaster} dengan peluang ${a2.peluang}%${selisihT2 ? ` (${selisihT2})` : ""}.`;
        if (showUrutanWarning) {
          kalimatT2 += ` Karena tingkat persaingannya (${a2.itk.toFixed(2)}%) justru lebih ketat dibanding pilihan pertama (${a1.itk.toFixed(2)}%), sebaiknya urutan kedua pilihan dipertimbangkan kembali sebelum pendaftaran final.`;
        } else {
          kalimatT2 += ` Urutan ini sudah cukup masuk akal karena pilihan kedua memiliki persaingan yang lebih longgar dibanding pilihan pertama.`;
        }
        parts1.push(kalimatT2);
      } else {
        parts1.push(
          `Data pilihan kedua di ${target2.prodi} ${target2.kampus} juga perlu dilengkapi agar perbandingannya akurat.`
        );
      }
    }

    const isTightOrNegative =
      ["A1", "A2"].includes(a1.klaster) ||
      ["A1", "A2"].includes(a2.klaster) ||
      (a1.gap !== null && a1.gap < 0) ||
      (a2.gap !== null && a2.gap < 0);

    const paragraf2 = isTightOrNegative
      ? "Mengingat salah satu target termasuk jurusan yang sangat ketat atau selisih skornya masih negatif, siswa disarankan tidak hanya bergantung pada jalur SNBP. Persiapan latihan soal SNBT dan opsi seleksi mandiri sebaiknya tetap berjalan sejak sekarang."
      : "Meskipun peluang saat ini terlihat cukup baik, siswa tetap disarankan mengikuti latihan dan try out SNBT secara rutin sebagai cadangan sampai hasil resmi SNBP diumumkan.";

    return [parts1.join(" "), paragraf2];
  };

  const narasiParagraf = buildNarasiPertimbangan();

  const renderTargetCard = (
    slot: 1 | 2,
    target: ProdiReport | null,
    a: NormalizedTarget
  ) => {
    const status = getStatusInfo(a.peluang);
    const barWidth = Math.max(0, Math.min(100, a.peluang));

    return (
      <div className="rounded-[2px] border border-[#333333] bg-white flex flex-col justify-between overflow-hidden">
        <div className="px-3.5 py-2 bg-[#EEF2F6] border-b border-[#333333] flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-[#1E40AF]">
            Pilihan {slot} - {slot === 1 ? "Prioritas Utama" : "Cadangan"}
          </span>
          <span className="text-[9.5px] font-bold text-[#000000] tabular-nums shrink-0">
            Klaster {a.klaster}
          </span>
        </div>

        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
          {target ? (
            <>
              <div>
                <div className="text-[12.5px] font-bold text-[#000000] leading-snug">
                  [{target.jenjang || "S1"}] {target.prodi || "-"}
                </div>
                <div className="text-[10px] font-medium text-[#222222]">
                  {target.kampus || "-"}
                </div>
              </div>

              <div className="pt-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[9.5px] font-semibold text-[#000000]">
                      Estimasi Peluang
                    </span>
                    <span
                      className="text-[25px] font-bold leading-none tabular-nums"
                      style={{ color: status.color }}
                    >
                      {a.peluang > 0 ? `${a.peluang}%` : "-"}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-semibold text-[#000000]">
                    Status:{" "}
                    <strong style={{ color: status.color }}>
                      {status.label}
                    </strong>
                  </span>
                </div>
                <div className="w-full h-[6px] bg-[#D1D5DB] overflow-hidden mt-1.5 mb-2.5">
                  <div
                    className="h-full"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: status.bar,
                    }}
                  />
                </div>
              </div>

              <table className="w-full text-[9.8px] border-collapse text-[#000000]">
                <tbody className="divide-y divide-[#9CA3AF]">
                  <tr>
                    <td className="py-[5.5px] font-medium">
                      Mapel P1{a.p1Name ? ` (${a.p1Name})` : ""}
                    </td>
                    <td className="py-[5.5px] text-right font-bold tabular-nums">
                      {a.avgP1 > 0 ? a.avgP1.toFixed(1) : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">
                      Mapel P2{a.p2Name ? ` (${a.p2Name})` : ""}
                    </td>
                    <td className="py-[5.5px] text-right font-bold tabular-nums">
                      {a.avgP2 > 0 ? a.avgP2.toFixed(1) : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">
                      {a.tkaSource === "5mapel"
                        ? "TKA Terbobot (5 Mapel) / β_TKA"
                        : "Kontribusi 50% Semua / 50% P1-P2"}
                    </td>
                    <td className="py-[5.5px] text-right font-bold tabular-nums whitespace-nowrap">
                      {a.tkaSource === "5mapel"
                        ? `${a.tkaTerbobot > 0 ? a.tkaTerbobot : "-"} (${a.jumlahCocokTKA}/2) / ${a.betaTKA > 0 ? `+${a.betaTKA}` : a.betaTKA}`
                        : `${a.raporSemuaMapel800 > 0 ? Math.round(0.5 * a.raporSemuaMapel800) : "-"} / ${a.mapelPendukungIRT > 0 ? Math.round(0.5 * a.mapelPendukungIRT) : "-"}`}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">Modal 50/50</td>
                    <td className="py-[5.5px] text-right font-bold text-[#1E40AF] tabular-nums">
                      {a.modalSNBP > 0 ? a.modalSNBP : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">Ambang Estimasi</td>
                    <td className="py-[5.5px] text-right font-bold text-[#3B82F6] tabular-nums">
                      {a.ambangEst > 0 ? a.ambangEst : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">Selisih</td>
                    <td
                      className="py-[5.5px] text-right font-bold tabular-nums"
                      style={{
                        color:
                          a.gap === null
                            ? BLACK
                            : a.gap >= 0
                            ? "#0F5132"
                            : "#842029",
                      }}
                    >
                      {a.gap === null
                        ? "-"
                        : `${a.gap >= 0 ? "+" : ""}${a.gap} poin`}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">
                      Keketatan (ITK) &amp; Rasio
                    </td>
                    <td className="py-[5.5px] text-right font-bold tabular-nums">
                      {a.itk > 0 ? `${a.itk.toFixed(2)}%` : "-"}
                      {a.rasioPeminat > 0 ? ` (1 : ${a.rasioPeminat})` : ""}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5.5px] font-medium">Kuota / Peminat</td>
                    <td className="py-[5.5px] text-right font-bold tabular-nums">
                      {a.dayaTampung > 0 ? a.dayaTampung : "-"} /{" "}
                      {a.peminat > 0 ? a.peminat : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-[5.5px] font-medium">Tren S5 vs S1</td>
                    <td className="pt-[5.5px] text-right font-bold tabular-nums">
                      {a.trenLabel === "-" || a.trenDelta === null
                        ? "-"
                        : `${a.trenLabel} (${a.trenDelta >= 0 ? "+" : ""}${a.trenDelta.toFixed(1)})`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <div className="py-12 text-center text-[10px] text-[#000000]">
              Program studi pilihan {slot} belum dipilih.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="report-shell min-h-screen bg-[#E5E7EB] py-6 px-3 sm:px-6 text-[#000000]"
      style={{ fontFamily: SANS_FONT }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              html, body {
                background: #ffffff !important;
                padding: 0 !important;
                margin: 0 !important;
                min-height: 0 !important;
                color: #000000 !important;
              }
              .report-shell {
                min-height: 0 !important;
                padding: 0 !important;
                margin: 0 !important;
                gap: 0 !important;
                background: #ffffff !important;
              }
              .no-print { display: none !important; }
              .report-page {
                box-sizing: border-box !important;
                box-shadow: none !important;
                border: none !important;
                width: auto !important;
                max-width: none !important;
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
                min-height: 256mm !important;
                height: auto !important;
                overflow: visible !important;
                display: flex !important;
                flex-direction: column !important;
                break-after: page;
                page-break-after: always;
              }
              .report-page:last-of-type {
                break-after: auto !important;
                page-break-after: auto !important;
              }
              .report-footer {
                margin-top: auto !important;
                padding-top: 6px !important;
                padding-bottom: 0 !important;
                break-inside: avoid !important;
                page-break-inside: avoid !important;
              }
              .signature-block { break-inside: avoid !important; page-break-inside: avoid !important; }
              @page { size: A4 portrait; margin: 7mm 9mm; }
              input:not(.kepsek-name-input), textarea {
                border: none !important;
                background: transparent !important;
                box-shadow: none !important;
                outline: none !important;
                padding: 0 !important;
              }
              input.kepsek-name-input {
                border-top: none !important;
                border-left: none !important;
                border-right: none !important;
                border-bottom: 1px solid #000000 !important;
                background: transparent !important;
                box-shadow: none !important;
                outline: none !important;
              }
            }
          `,
        }}
      />

      {/* ACTION BAR ATAS (NO PRINT) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white border border-[#333333] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs no-print text-left">
        <button
          type="button"
          onClick={() => router.push("/snbp")}
          className="px-3.5 py-1.5 border border-[#333333] hover:bg-slate-100 text-[#1E40AF] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Rapor</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#222222] hidden sm:inline">
            Klik langsung Nama, Kelas, Tanggal, Catatan, atau Nama Kepala
            Sekolah untuk mengedit sebelum cetak.
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan PDF (2 Hal. A4)</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* LEMBAR 1                                                     */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] min-h-[297mm] mx-auto mb-6 bg-white border border-[#333333] shadow-md p-6 sm:p-[10mm] flex flex-col text-left">
        <div className="mb-2">
          {/* 1. KOP SURAT RESMI DUAL-LOGO */}
          <header className="mb-3">
            <div className="flex items-center justify-between gap-3 text-center pb-2">
              <img
                src="/logo.png"
                alt="Logo SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div
                  className="text-[10.5px] sm:text-[11.5px] font-bold uppercase text-[#1E40AF] leading-tight"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  MAJLIS PENDIDIKAN DASAR DAN MENENGAH
                </div>
                <div
                  className="text-[10.5px] sm:text-[11.5px] font-bold uppercase text-[#1E40AF] leading-tight mt-0.5"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  PIMPINAN DAERAH MUHAMMADIYAH JAKARTA SELATAN
                </div>
                <h1
                  className="text-[15.5px] sm:text-[19px] font-bold uppercase text-[#1E40AF] leading-tight mt-0.5"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  SMA MUHAMMADIYAH 18 TERAKREDITASI &quot;A&quot;
                </h1>
                <p className="text-[8.5px] text-[#000000] leading-snug mt-1">
                  Alamat : Jalan Panjang Cipulir Kebayoran Lama Jakarta Selatan
                  12230 Telp/Fax. 7229192
                </p>
                <p className="text-[8.5px] text-[#000000] leading-snug">
                  Website : https://smamuh18jakarta.sch.id/ E-mail :
                  smumuh18@gmail.com
                </p>
                <p className="text-[9px] font-bold text-[#1E40AF] mt-1">
                  TIM-PTN SMA Muhammadiyah 18 Jakarta (School of Champion)
                </p>
              </div>
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] object-contain rounded-full shrink-0"
              />
            </div>

            <div
              className="w-full"
              style={{
                borderTop: `2px solid ${NAVY}`,
                height: "2px",
                backgroundColor: "#FFFFFF",
                borderBottom: `1px solid ${NAVY}`,
                boxSizing: "content-box",
              }}
            />
          </header>

          {/* 2. JUDUL & TABEL IDENTITAS SISWA POLOS */}
          <div className="mb-4">
            <h2
              className="text-center text-[15.5px] sm:text-[17px] font-bold text-[#1E40AF] leading-tight mb-3.5"
              style={{ fontFamily: SERIF_FONT }}
            >
              Laporan Pemetaan Peluang SNBP 2027
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-[10.2px] text-[#000000]">
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium w-28">Nama Siswa</td>
                    <td className="py-1.5 px-1 w-2">:</td>
                    <td className="py-1.5">
                      <input
                        type="text"
                        value={namaSiswaEdit}
                        onChange={(e) =>
                          setNamaSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="NAMA LENGKAP SISWA"
                        aria-label="Nama Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] uppercase"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium">Kelas</td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5">
                      <input
                        type="text"
                        value={kelasSiswaEdit}
                        onChange={(e) =>
                          setKelasSiswaEdit(e.target.value.toUpperCase())
                        }
                        placeholder="XII-1"
                        aria-label="Kelas Siswa"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] uppercase tabular-nums"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium">Rumpun / Status</td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#000000] whitespace-nowrap">
                      {rumpun} &bull;{" "}
                      <span
                        style={{
                          color:
                            data.statusEligible === "Tidak Eligible"
                              ? "#842029"
                              : "#0F5132",
                        }}
                      >
                        {data.statusEligible || "Eligible"} (Kurikulum)
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium w-40">
                      Tanggal Konsultasi
                    </td>
                    <td className="py-1.5 px-1 w-2">:</td>
                    <td className="py-1.5">
                      <input
                        type="text"
                        value={tanggalDisplay}
                        onChange={(e) => setTanggalEdit(e.target.value)}
                        aria-label="Tanggal Konsultasi"
                        className="w-full border-0 bg-transparent outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent font-bold text-[#000000] tabular-nums"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium">Peringkat Paralel</td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#000000] tabular-nums">
                      {rankingDisplay}
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium whitespace-nowrap">
                      Rerata Rapor / TKA
                    </td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#000000] whitespace-nowrap tabular-nums">
                      {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"} /{" "}
                      {skorTKA > 0 ? skorTKA : "-"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. ANALISIS PELUANG MASUK PTN */}
          <div className="mb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#333333] pb-1 mb-2">
              <h3 className="text-[11px] font-bold text-[#1E40AF]">
                Analisis Peluang Masuk PTN
              </h3>
              <span className="text-[9px] text-[#000000]">
                {data.tkaDetail
                  ? "Estimasi internal: 50% semua mapel + 50% P1/P2, divalidasi TKA 5 mapel (200-800)"
                  : "Estimasi internal: 50% semua mapel + 50% dua mapel pendukung (skala 200-800)"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderTargetCard(1, target1, a1)}
              {renderTargetCard(2, target2, a2)}
            </div>
          </div>

          {/* 4. GRAFIK SKOR VS AMBANG (58%) & PERTIMBANGAN PILIHAN (42%) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
            <div className="sm:col-span-7 flex flex-col">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-2">
                Perbandingan Modal 50/50 vs Ambang Estimasi
              </h3>
              <ScoreVsThresholdSVG
                items={[
                  {
                    label: "Pilihan 1",
                    sublabel: target1
                      ? `${target1.prodi}, ${target1.kampus}`
                      : "",
                    modal: a1.modalSNBP,
                    ambang: a1.ambangEst,
                    hasTarget: Boolean(target1),
                  },
                  {
                    label: "Pilihan 2",
                    sublabel: target2
                      ? `${target2.prodi}, ${target2.kampus}`
                      : "",
                    modal: a2.modalSNBP,
                    ambang: a2.ambangEst,
                    hasTarget: Boolean(target2),
                  },
                ]}
              />
            </div>

            <div className="sm:col-span-5 flex flex-col">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-2">
                Pertimbangan Pilihan
              </h3>
              <div
                className="flex-1 flex flex-col justify-center pl-4 py-1 space-y-2.5 text-[10px] text-[#000000] leading-[1.6]"
                style={{ borderLeft: `2.5px solid ${NAVY}` }}
              >
                {narasiParagraf.map((paragraf, idx) => (
                  <p key={idx}>{paragraf}</p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 5. FOOTER HALAMAN 1 */}
        <ReportFooter pageNumber={1} />
      </section>

      {/* ============================================================ */}
      {/* LEMBAR 2                                                     */}
      {/* ============================================================ */}
      <section className="report-page max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-[#333333] shadow-md p-6 sm:p-[10mm] flex flex-col text-left">
        <div className="mb-2">
          {/* 1. HEADER LANJUTAN MINIMALIS */}
          <header className="pb-2 mb-2.5 border-b-[1.5px] border-[#1E40AF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-8 h-8 object-contain rounded-full shrink-0"
              />
              <h2
                className="text-[15px] font-bold text-[#1E40AF] leading-tight truncate"
                style={{ fontFamily: SERIF_FONT }}
              >
                Lampiran Analisis Nilai dan Tren Rapor
              </h2>
            </div>
            <div className="text-right text-[9.5px] shrink-0 leading-snug text-[#000000]">
              <div className="font-bold uppercase">
                {namaSiswaEdit || "SISWA PESERTA"}
              </div>
              <div className="tabular-nums">
                Kelas {kelasSiswaEdit || "-"}, Halaman 2 dari 2
              </div>
            </div>
          </header>

          {/* 2. BAGIAN 1 — GRAFIK GARIS TREN RAPOR S1–S5 */}
          <div className="mb-2.5">
            <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1">
              1. Tren Nilai Rapor Semester 1 sampai 5
            </h3>

            {pairsAreDifferent ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TrendLineChartSVG
                  title="Pilihan 1 - Mapel Pendukung"
                  p1Label={a1.p1Name}
                  p1Values={getSeriesVals(a1.p1Id)}
                  p2Label={a1.p2Name}
                  p2Values={getSeriesVals(a1.p2Id)}
                  eligibleValues={eligiblePerSem}
                  compact
                />
                <TrendLineChartSVG
                  title="Pilihan 2 - Mapel Pendukung"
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
                        ? "Mapel Pendukung (Pilihan 1 dan 2)"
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
                <div className="sm:col-span-3 border-l border-[#333333] pl-3.5 space-y-2.5 text-[9.5px] text-[#000000] tabular-nums">
                  <div className="font-bold text-[#1E40AF] text-[10px]">
                    Perubahan S1 ke S5
                  </div>
                  <div>
                    <span className="block text-[8.8px]">
                      {t1HasPair
                        ? a1.p1Name || "Mapel P1"
                        : a2.p1Name || "Mapel P1"}
                    </span>
                    <strong>
                      {getDeltaText(
                        getSeriesVals(t1HasPair ? a1.p1Id : a2.p1Id)
                      )}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[8.8px]">
                      {t1HasPair
                        ? a1.p2Name || "Mapel P2"
                        : a2.p2Name || "Mapel P2"}
                    </span>
                    <strong>
                      {getDeltaText(
                        getSeriesVals(t1HasPair ? a1.p2Id : a2.p2Id)
                      )}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[8.8px]">
                      Rata-rata Semua Mapel
                    </span>
                    <strong>{getDeltaText(eligiblePerSem)}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. BAGIAN 2 — GRAFIK BATANG HORIZONTAL PROFIL MAPEL */}
          <div className="mb-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#333333] pb-1 mb-1">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF]">
                2. Profil Kekuatan per Mata Pelajaran
              </h3>
              <div className="flex items-center gap-3.5 text-[9px] text-[#000000]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 inline-block"
                    style={{ backgroundColor: NAVY }}
                  />
                  Mapel Pendukung
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 inline-block bg-[#6B7280]" />
                  Mapel Lainnya
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 border-t-2 border-dashed inline-block"
                    style={{ borderColor: BLUE_COMP }}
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
          <div className="mb-2.5">
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF]">
                3. Rekapitulasi Nilai Rapor Semester 1 sampai 5
              </h3>
              <span className="text-[9.5px] text-[#000000] tabular-nums">
                Indeks Eligible:{" "}
                <strong>
                  {indeksEligible > 0 ? indeksEligible.toFixed(1) : "-"}
                </strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[9.5px] text-[#000000] border-collapse border border-[#333333]">
                <thead>
                  <tr className="bg-[#EEF2F6] text-[#000000] border-b border-[#333333]">
                    <th className={`px-2.5 font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Mata Pelajaran
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Smt 1
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Smt 2
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Smt 3
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Smt 4
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Smt 5
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Rerata
                    </th>
                    <th className={`px-2 text-center font-bold border-r border-[#333333] ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Perubahan
                    </th>
                    <th className={`px-2.5 text-center font-bold ${subjectRows.length > 8 ? "py-1" : "py-1.5"}`}>
                      Peran
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  {subjectRows.length > 0 ? (
                    subjectRows.map((row) => {
                      const cellPy =
                        subjectRows.length > 8 ? "py-[2.5px]" : "py-[4px]";
                      return (
                        <tr key={row.id}>
                          <td className={`px-2.5 ${cellPy} font-semibold border-r border-[#333333]`}>
                            {row.name}
                          </td>
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <td
                              key={idx}
                              className={`px-2 ${cellPy} text-center tabular-nums border-r border-[#333333] ${
                                idx === 4 ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {row.vals[idx] > 0 ? row.vals[idx] : "-"}
                            </td>
                          ))}
                          <td className={`px-2 ${cellPy} text-center font-bold tabular-nums border-r border-[#333333]`}>
                            {row.avg > 0 ? row.avg.toFixed(1) : "-"}
                          </td>
                          <td
                            className={`px-2 ${cellPy} text-center font-bold tabular-nums border-r border-[#333333]`}
                            style={{
                              color:
                                row.delta === null
                                  ? BLACK
                                  : row.delta > 0
                                  ? "#0F5132"
                                  : row.delta < 0
                                  ? "#842029"
                                  : BLACK,
                            }}
                          >
                            {row.delta === null
                              ? "-"
                              : row.delta > 0
                              ? `+${row.delta.toFixed(1)}`
                              : row.delta.toFixed(1)}
                          </td>
                          <td className={`px-2.5 ${cellPy} text-center font-medium tabular-nums`}>
                            {row.roles.length > 0 ? row.roles.join(", ") : "-"}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="p-2.5 text-center">
                        Belum ada data mata pelajaran rapor yang dimasukkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. CATATAN PEMBIMBING BK */}
          <div
            className="px-3 py-1.5 mb-2.5 space-y-0.5 text-[9.5px] text-[#000000]"
            style={{ borderLeft: `2.5px solid ${NAVY}` }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-[#1E40AF] text-[9.8px]">
                Catatan Pembimbing BK
              </span>
              {strongestSubj && weakestSubj && (
                <span className="text-[9px] text-[#000000] tabular-nums">
                  Tertinggi: <strong>{strongestSubj.name}</strong> (
                  {strongestSubj.avg.toFixed(1)}), perlu penguatan:{" "}
                  <strong>{weakestSubj.name}</strong> (
                  {weakestSubj.avg.toFixed(1)})
                </span>
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={2}
              value={catatanEdit}
              onChange={(e) => setCatatanEdit(e.target.value)}
              placeholder="Tuliskan catatan konseling dan arahan belajar siswa..."
              className="w-full border-0 bg-transparent outline-none resize-none overflow-hidden hover:bg-slate-50 focus:bg-blue-50/50 text-[9.5px] leading-[1.4] text-[#000000] print:hidden"
            />
            <p className="hidden print:block text-[9.5px] leading-[1.4] text-[#000000] whitespace-pre-line">
              {catatanEdit || DEFAULT_CATATAN_BK}
            </p>
          </div>

          {/* 6. KOTAK CATATAN PEMETAAN */}
          <div
            className="px-3 py-2 mb-3 space-y-0.5 text-[#000000]"
            style={{
              backgroundColor: "#F6F7F9",
              border: "1px solid #475569",
              borderLeft: `3.5px solid ${NAVY}`,
            }}
          >
            <div className="text-[9.5px] font-bold text-[#1E40AF]">
              Catatan Pemetaan
            </div>
            <p className="text-[9.2px] leading-[1.4] text-[#000000]">
              Pemetaan dengan modal rapor SNBP 50/50 (50% rata-rata semua mapel
              dan 50% dua mapel pendukung), validator 5 nilai TKA skala 200-800,
              estimasi ambang prodi, dan klaster keketatan adalah acuan internal
              TIM-PTN SMA Muhammadiyah 18 Jakarta. Status eligible ditetapkan
              oleh kurikulum, dan angka ini bukan rumus resmi SNPMB/PTN maupun
              jaminan kelulusan.
            </p>
          </div>

          {/* 7. PENGESAHAN (TANGGAL RATA KANAN, BLOK TTD RATA TENGAH DI KANAN) */}
          <div className="signature-block break-inside-avoid text-[#000000]">
            {/* Baris Tanggal rata kanan mentok ke margin kanan */}
            <div className="w-full text-right text-[9.8px] leading-snug mb-1">
              <span>Jakarta, </span>
              <div className="inline-grid items-center justify-items-end align-baseline">
                <span
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 whitespace-pre text-[9.8px]"
                >
                  {tanggalDisplay || " "}
                </span>
                <input
                  type="text"
                  value={tanggalDisplay}
                  onChange={(e) => setTanggalEdit(e.target.value)}
                  aria-label="Tanggal Pengesahan"
                  className="col-start-1 row-start-1 w-full min-w-0 border-0 bg-transparent p-0 text-right text-[9.8px] text-[#000000] outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent"
                />
              </div>
            </div>

            {/* Blok Tanda Tangan di kanan halaman dengan seluruh isi rata tengah */}
            <div className="ml-auto w-fit min-w-[230px] text-center break-inside-avoid">
              <p className="text-[9.8px] text-[#000000] leading-snug text-center">
                Mengetahui,
              </p>
              <p className="text-[9.8px] font-bold text-[#000000] leading-snug text-center">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>

              {/* Ruang tanda tangan basah / cap sekolah */}
              <div className="h-12" />

              {/* Nama Kepala Sekolah dengan garis bawah sepanjang teks namanya */}
              <div className="inline-grid items-center justify-items-center">
                <span
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 whitespace-pre font-serif text-[11px] font-bold"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  {namaKepsekEdit || " "}
                </span>
                <input
                  type="text"
                  value={namaKepsekEdit}
                  onChange={(e) => setNamaKepsekEdit(e.target.value)}
                  aria-label="Nama Kepala Sekolah"
                  className="kepsek-name-input col-start-1 row-start-1 w-full min-w-0 border-0 border-b border-black bg-transparent p-0 pb-0.5 text-center font-serif text-[11px] font-bold text-black outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent"
                  style={{ fontFamily: SERIF_FONT }}
                />
              </div>

              {/* NBM rata tengah tanpa garis bawah */}
              <div className="mt-0.5 text-center">
                <div className="inline-grid items-center justify-items-center">
                  <span
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 whitespace-pre text-[9.2px]"
                  >
                    {nbmKepsekEdit || " "}
                  </span>
                  <input
                    type="text"
                    value={nbmKepsekEdit}
                    onChange={(e) => setNbmKepsekEdit(e.target.value)}
                    aria-label="NBM Kepala Sekolah"
                    className="col-start-1 row-start-1 w-full min-w-0 border-0 bg-transparent p-0 text-center text-[9.2px] text-[#000000] outline-none hover:bg-slate-50 focus:bg-blue-50/50 print:bg-transparent tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 8. FOOTER HALAMAN 2 (TERJANGKAR MT-AUTO SEJAJAR HALAMAN 1) */}
        <ReportFooter pageNumber={2} />
      </section>
    </div>
  );
}
