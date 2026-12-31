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

interface SubtesMetric {
  label?: string;
  score?: number;
}

interface SNBTAnalytics {
  avgTO1?: number;
  avgTO2?: number;
  avgTO3?: number;
  weightedScore?: number;
  deltaTotal?: number;
  velocity?: number;
  bottleneck?: SubtesMetric;
  strongest?: SubtesMetric;
  peluang1?: number;
  peluang2?: number;
}

interface SNBTReportData {
  namaSiswa?: string;
  kelasSiswa?: string;
  tanggal?: string;
  rumpun?: string;
  rankingParalel?: number | string | null;
  target1?: ProdiReport | null;
  target2?: ProdiReport | null;
  subtesScores?: Record<string, number[]>;
  analytics?: SNBTAnalytics | null;
  catatanKonseling?: string;
}

// Palet cetak resmi identik dengan app/snbp/report/page.tsx
const NAVY = "#1E40AF";
const BLUE_COMP = "#3B82F6";
const SERIES_TERTIARY = "#4B5563";
const BLACK = "#000000";
const GRID_GRAY = "#CBD5E1";
const AXIS_GRAY = "#666666";
const SERIF_FONT = '"Times New Roman", Georgia, serif';
const SANS_FONT = 'Arial, "Segoe UI", "Helvetica Neue", sans-serif';

const SUBTES_ORDER = ["pu", "pk", "pm", "pbm", "ppu", "indo", "ing"];

const SUBTES_LABELS: Record<string, string> = {
  pu: "Penalaran Umum (PU)",
  pk: "Pengetahuan Kuantitatif (PK)",
  pm: "Penalaran Matematika (PM)",
  pbm: "Pemahaman Bacaan & Menulis (PBM)",
  ppu: "Pengetahuan & Pemahaman Umum (PPU)",
  indo: "Literasi Bahasa Indonesia",
  ing: "Literasi Bahasa Inggris",
};

const SUBTES_SHORT: Record<string, string> = {
  pu: "Penalaran Umum",
  pk: "Kuantitatif",
  pm: "Matematika",
  pbm: "Bacaan & Menulis",
  ppu: "Pengetahuan Umum",
  indo: "Lit. Indonesia",
  ing: "Lit. Inggris",
};

const DEFAULT_CATATAN_BK =
  "Pertahankan subtes yang sudah kuat melalui latihan berkala agar skornya tidak turun. Untuk subtes dengan nilai paling rendah, jadwalkan pembahasan soal dasar dan latihan bertahap setiap pekan sebelum jadwal try out berikutnya.";

const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const clampScore = (val: unknown): number => {
  const num = safeNumber(val);
  return Math.max(0, Math.min(1000, num));
};

const getStatusInfo = (peluang: number) => {
  if (peluang <= 0) {
    return { label: "Belum Lengkap", color: "#000000", bar: "#9CA3AF" };
  }
  if (peluang >= 65) {
    return { label: "Realistis", color: "#0F5132", bar: "#0F5132" };
  }
  if (peluang >= 50) {
    return { label: "Moderat", color: "#8A4B08", bar: "#8A4B08" };
  }
  return { label: "Sangat Ketat", color: "#842029", bar: "#842029" };
};

const formatSigned = (n: number): string => {
  if (n > 0) return `+${n}`;
  return `${n}`;
};

// Inline SVG: Grafik Batang Proyeksi vs Passing Grade Target
function ScoreVsPassingSVG({
  items,
}: {
  items: {
    label: string;
    sublabel: string;
    proyeksi: number;
    passingGrade: number;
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
    .flatMap((i) => [i.proyeksi, i.passingGrade])
    .filter((v) => v > 0);
  const rawMin = allScores.length > 0 ? Math.min(...allScores) : 550;
  const rawMax = allScores.length > 0 ? Math.max(...allScores) : 760;
  const minY = Math.max(200, Math.floor((rawMin - 60) / 50) * 50);
  const maxY = Math.min(
    1000,
    Math.max(minY + 100, Math.ceil((rawMax + 40) / 50) * 50)
  );

  const tickCount = 3;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round(minY + ((maxY - minY) * i) / tickCount)
  );

  const W = 390;
  const H = 178;
  const padL = 36;
  const padR = 14;
  const padT = 22;
  const padB = 36;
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
        className="w-full h-[178px] block"
        role="img"
        aria-label="Grafik perbandingan skor proyeksi SNBT terhadap ambang estimasi prodi"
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
          const xProy = cx - barW - gapBar / 2;
          const xPg = cx + gapBar / 2;
          const yProy = it.proyeksi > 0 ? yOf(it.proyeksi) : padT + plotH;
          const hProy = it.proyeksi > 0 ? padT + plotH - yProy : 0;
          const yPg = it.passingGrade > 0 ? yOf(it.passingGrade) : padT + plotH;
          const hPg = it.passingGrade > 0 ? padT + plotH - yPg : 0;
          const shortSub =
            it.sublabel.length > 26
              ? `${it.sublabel.slice(0, 24)}...`
              : it.sublabel;

          return (
            <g key={it.label}>
              <rect
                x={xProy}
                y={yProy}
                width={barW}
                height={Math.max(0, hProy)}
                fill={NAVY}
              />
              <text
                x={xProy + barW / 2}
                y={
                  it.proyeksi > 0
                    ? Math.max(12, yProy - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.proyeksi > 0 ? it.proyeksi : "-"}
              </text>

              <rect
                x={xPg}
                y={yPg}
                width={barW}
                height={Math.max(0, hPg)}
                fill={BLUE_COMP}
              />
              <text
                x={xPg + barW / 2}
                y={
                  it.passingGrade > 0
                    ? Math.max(12, yPg - 6)
                    : padT + plotH - 5
                }
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={BLACK}
                fontFamily={SANS_FONT}
              >
                {it.passingGrade > 0 ? it.passingGrade : "-"}
              </text>

              <text
                x={cx}
                y={H - 17}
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
        <span>
          Skala sumbu Y: {minY} sampai {maxY}
        </span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: NAVY }}
            />
            Proyeksi 50:30:20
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

// Inline SVG: Grafik Garis Progres TO 1–3 (Rata-rata + Subtes Terkuat + Bottleneck)
function TryOutTrendLineSVG({
  avgValues,
  strongestLabel,
  strongestValues,
  bottleneckLabel,
  bottleneckValues,
}: {
  avgValues: [number, number, number];
  strongestLabel: string;
  strongestValues: [number, number, number] | null;
  bottleneckLabel: string;
  bottleneckValues: [number, number, number] | null;
}) {
  const allValid = [
    ...avgValues,
    ...(strongestValues || []),
    ...(bottleneckValues || []),
  ].filter((v) => Number.isFinite(v) && v > 0);

  if (allValid.length === 0) {
    return (
      <div className="h-[118px] flex items-center justify-center border border-[#333333] text-[10px] text-[#000000]">
        Belum ada data skor Try Out 1 sampai 3 untuk ditampilkan.
      </div>
    );
  }

  const rawMin = Math.min(...allValid);
  const rawMax = Math.max(...allValid);
  const minY = Math.max(0, Math.floor((rawMin - 30) / 25) * 25);
  const maxY = Math.min(
    1000,
    Math.max(minY + 50, Math.ceil((rawMax + 25) / 25) * 25)
  );

  const W = 520;
  const H = 118;
  const padL = 38;
  const padR = 26;
  const padT = 18;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (idx: number) => padL + (idx / 2) * plotW;
  const yOf = (val: number) =>
    padT + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const tickCount = 3;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round(minY + ((maxY - minY) * i) / tickCount)
  );

  const buildPts = (vals: number[]) =>
    vals
      .map((v, i) => ({ x: xOf(i), y: yOf(v), v, i }))
      .filter((p) => Number.isFinite(p.v) && p.v > 0);

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const avgPts = buildPts(avgValues);
  const strPts = strongestValues ? buildPts(strongestValues) : [];
  const botPts = bottleneckValues ? buildPts(bottleneckValues) : [];

  return (
    <div className="space-y-0.5">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[118px] block"
        role="img"
        aria-label="Grafik garis perkembangan skor Try Out 1 sampai 3"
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

        {["TO 1 (Awal)", "TO 2 (Mid)", "TO 3 (Akhir)"].map((lbl, i) => (
          <text
            key={lbl}
            x={xOf(i)}
            y={H - 6}
            textAnchor="middle"
            fontSize="9"
            fontWeight={i === 2 ? "700" : "500"}
            fill={BLACK}
            fontFamily={SANS_FONT}
          >
            {lbl}
          </text>
        ))}

        {/* Subtes Terendah (Putus-putus #4B5563) */}
        {botPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={SERIES_TERTIARY}
            strokeWidth="1.6"
            strokeDasharray="4 3"
            points={toPolyline(botPts)}
          />
        )}

        {/* Subtes Terkuat (#3B82F6 solid) */}
        {strPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={BLUE_COMP}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(strPts)}
          />
        )}

        {/* Rata-rata 7 Subtes (#1E40AF solid tebal) */}
        {avgPts.length >= 2 && (
          <polyline
            fill="none"
            stroke={NAVY}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={toPolyline(avgPts)}
          />
        )}

        {[0, 1, 2].map((idx) => {
          const vAvg = avgValues[idx];
          const vStr = strongestValues ? strongestValues[idx] : 0;
          const vBot = bottleneckValues ? bottleneckValues[idx] : 0;

          return (
            <g key={idx}>
              {vBot > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(vBot)}
                    r="2.6"
                    fill="#FFFFFF"
                    stroke={SERIES_TERTIARY}
                    strokeWidth="1.4"
                  />
                  <text
                    x={xOf(idx)}
                    y={Math.min(padT + plotH - 2, yOf(vBot) + 12)}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="600"
                    fill={BLACK}
                    fontFamily={SANS_FONT}
                  >
                    {vBot}
                  </text>
                </>
              )}
              {vStr > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(vStr)}
                    r="2.9"
                    fill={BLUE_COMP}
                    stroke="#FFFFFF"
                    strokeWidth="0.9"
                  />
                  <text
                    x={xOf(idx)}
                    y={Math.max(10, yOf(vStr) - 6)}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="600"
                    fill={BLACK}
                    fontFamily={SANS_FONT}
                  >
                    {vStr}
                  </text>
                </>
              )}
              {vAvg > 0 && (
                <>
                  <circle
                    cx={xOf(idx)}
                    cy={yOf(vAvg)}
                    r="3.4"
                    fill={NAVY}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  <text
                    x={xOf(idx) + (idx === 0 ? 18 : idx === 2 ? -18 : 0)}
                    y={
                      vStr > 0 && Math.abs(vStr - vAvg) < 18
                        ? yOf(vAvg) + 12
                        : Math.max(10, yOf(vAvg) - 7)
                    }
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill={BLACK}
                    fontFamily={SANS_FONT}
                  >
                    {vAvg}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[8.8px] text-[#000000] pt-1 border-t border-[#CBD5E1]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3.5 h-[2.4px] inline-block"
            style={{ backgroundColor: NAVY }}
          />
          Rata-rata 7 Subtes
        </span>
        {strongestValues && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-[1.8px] inline-block"
              style={{ backgroundColor: BLUE_COMP }}
            />
            Terkuat: {strongestLabel}
          </span>
        )}
        {bottleneckValues && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 border-t-[1.6px] border-dashed inline-block"
              style={{ borderColor: SERIES_TERTIARY }}
            />
            Penghambat: {bottleneckLabel}
          </span>
        )}
      </div>
    </div>
  );
}

// Inline SVG: Batang Horizontal 7 Subtes (Skor TO 3, sorot Terkuat & Bottleneck)
function SubtesStrengthBarSVG({
  rows,
  weightedScore,
}: {
  rows: {
    key: string;
    label: string;
    scoreTO3: number;
    isStrongest: boolean;
    isBottleneck: boolean;
  }[];
  weightedScore: number;
}) {
  const validRows = [...rows]
    .filter((r) => r.scoreTO3 > 0)
    .sort((a, b) => b.scoreTO3 - a.scoreTO3);

  if (validRows.length === 0) {
    return (
      <div className="border border-[#333333] p-3 text-center text-[10px] text-[#000000]">
        Belum ada skor Try Out 3 untuk memetakan kekuatan 7 subtes.
      </div>
    );
  }

  const rowH = 18;
  const barThickness = 11;
  const W = 760;
  const padL = 205;
  const padR = 46;
  const padT = 18;
  const padB = 13;
  const plotW = W - padL - padR;
  const plotH = validRows.length * rowH;
  const H = padT + plotH + padB;

  const minVal = Math.min(...validRows.map((r) => r.scoreTO3));
  const maxVal = Math.max(...validRows.map((r) => r.scoreTO3), weightedScore);
  const minX = Math.max(0, Math.floor((minVal - 45) / 25) * 25);
  const maxX = Math.min(1000, Math.max(minX + 75, Math.ceil((maxVal + 25) / 25) * 25));

  const xOf = (val: number) =>
    padL +
    ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX || 1)) * plotW;

  const tickStep = Math.max(25, Math.round((maxX - minX) / 4 / 25) * 25);
  const xTicks: number[] = [];
  for (let t = minX; t <= maxX; t += tickStep) xTicks.push(t);
  if (xTicks[xTicks.length - 1] !== maxX) xTicks.push(maxX);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Grafik batang horizontal skor Try Out 3 per subtes"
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
        const bw = Math.max(3, xOf(r.scoreTO3) - padL);
        const fill = r.isStrongest
          ? NAVY
          : r.isBottleneck
          ? "#842029"
          : "#6B7280";
        const shortName =
          r.label.length > 32 ? `${r.label.slice(0, 30)}...` : r.label;

        return (
          <g key={r.key}>
            <text
              x={padL - 8}
              y={y + barThickness - 1.5}
              textAnchor="end"
              fontSize="9.2"
              fontWeight={r.isStrongest || r.isBottleneck ? "700" : "500"}
              fill={BLACK}
              fontFamily={SANS_FONT}
            >
              {shortName}
            </text>
            <rect x={padL} y={y} width={bw} height={barThickness} fill={fill} />
            <text
              x={padL + bw + 6}
              y={y + barThickness - 1.5}
              fontSize="9"
              fontWeight="700"
              fill={r.isBottleneck ? "#842029" : BLACK}
              fontFamily={SANS_FONT}
            >
              {r.scoreTO3}
            </text>
          </g>
        );
      })}

      {weightedScore > 0 && (
        <g>
          <line
            x1={xOf(weightedScore)}
            y1={padT - 5}
            x2={xOf(weightedScore)}
            y2={padT + plotH + 2}
            stroke={BLUE_COMP}
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          <text
            x={Math.min(W - padR - 14, Math.max(padL + 46, xOf(weightedScore)))}
            y={padT - 8}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill={BLACK}
            fontFamily={SANS_FONT}
          >
            Proyeksi: {weightedScore}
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

export default function LaporanResmiMultiTOPage() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [data, setData] = useState<SNBTReportData | null>(null);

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
    const raw = localStorage.getItem("m18_snbt_report_data");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as SNBTReportData;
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
    el.style.height = `${Math.max(30, el.scrollHeight)}px`;
  }, [catatanEdit]);

  // Nama file default saat Save as PDF
  useEffect(() => {
    if (typeof document === "undefined") return;
    const clean = (s: string) =>
      s.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
    const parts = ["SNBT_2027", clean(kelasSiswaEdit), clean(namaSiswaEdit)].filter(Boolean);
    document.title = parts.join("_");
  }, [namaSiswaEdit, kelasSiswaEdit]);

  const subtesScores = data?.subtesScores || {};
  const orderedKeys = useMemo(() => {
    const existingKeys = Object.keys(subtesScores);
    const known = SUBTES_ORDER.filter((k) => existingKeys.includes(k));
    const extras = existingKeys.filter((k) => !SUBTES_ORDER.includes(k));
    return existingKeys.length > 0 ? [...known, ...extras] : SUBTES_ORDER;
  }, [subtesScores]);

  const subtesRows = useMemo(() => {
    return orderedKeys.map((k) => {
      const rawVals = Array.isArray(subtesScores[k]) ? subtesScores[k] : [];
      const to1 = clampScore(rawVals[0]);
      const to2 = clampScore(rawVals[1]);
      const to3 = clampScore(rawVals[2]);
      const delta = to3 - to1;
      return {
        key: k,
        label: SUBTES_LABELS[k] || k.toUpperCase(),
        shortLabel: SUBTES_SHORT[k] || k.toUpperCase(),
        to1,
        to2,
        to3,
        delta,
      };
    });
  }, [orderedKeys, subtesScores]);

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
            Silakan lengkapi input skor Try Out dan target program studi pada
            halaman SNBT terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => router.push("/snbt")}
            className="px-4 py-2 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
          >
            Kembali ke Input SNBT
          </button>
        </div>
      </div>
    );
  }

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
  const analytics = data.analytics || {};

  // Fallback aman bila analytics di localStorage lama belum lengkap
  const rowCount = subtesRows.length > 0 ? subtesRows.length : 7;
  const calcAvgTO1 = Math.round(
    subtesRows.reduce((a, r) => a + r.to1, 0) / rowCount
  );
  const calcAvgTO2 = Math.round(
    subtesRows.reduce((a, r) => a + r.to2, 0) / rowCount
  );
  const calcAvgTO3 = Math.round(
    subtesRows.reduce((a, r) => a + r.to3, 0) / rowCount
  );

  const avgTO1 =
    analytics.avgTO1 !== undefined ? safeNumber(analytics.avgTO1) : calcAvgTO1;
  const avgTO2 =
    analytics.avgTO2 !== undefined ? safeNumber(analytics.avgTO2) : calcAvgTO2;
  const avgTO3 =
    analytics.avgTO3 !== undefined ? safeNumber(analytics.avgTO3) : calcAvgTO3;

  const weightedScore =
    analytics.weightedScore !== undefined
      ? safeNumber(analytics.weightedScore)
      : Math.round(0.5 * avgTO3 + 0.3 * avgTO2 + 0.2 * avgTO1);

  const deltaTotal =
    analytics.deltaTotal !== undefined
      ? safeNumber(analytics.deltaTotal)
      : avgTO3 - avgTO1;

  const velocity =
    analytics.velocity !== undefined
      ? safeNumber(analytics.velocity)
      : Math.round(deltaTotal / 2);

  const peluang1 = safeNumber(analytics.peluang1);
  const peluang2 = safeNumber(analytics.peluang2);

  // Deteksi subtes terkuat & bottleneck (kompatibel dengan field tersimpan)
  const hasTO3 = subtesRows.some((r) => r.to3 > 0);
  const sortedTO3 = hasTO3
    ? [...subtesRows].sort((a, b) => b.to3 - a.to3)
    : [];
  const strongestRow = hasTO3 ? sortedTO3[0] : null;
  const bottleneckRow = hasTO3 ? sortedTO3[sortedTO3.length - 1] : null;

  const strongestLabel = analytics.strongest?.label || strongestRow?.label || "-";
  const strongestScore =
    analytics.strongest?.score !== undefined
      ? safeNumber(analytics.strongest.score)
      : strongestRow?.to3 || 0;
  const bottleneckLabel =
    analytics.bottleneck?.label || bottleneckRow?.label || "-";
  const bottleneckScore =
    analytics.bottleneck?.score !== undefined
      ? safeNumber(analytics.bottleneck.score)
      : bottleneckRow?.to3 || 0;

  // Normalisasi opsional jika data lama menyimpan rumpun SAINTEK/SOSHUM atau rank #
  const rawRumpun = String(data.rumpun || "").trim().toUpperCase();
  const normalizedRumpun =
    rawRumpun === "SAINTEK"
      ? "IPA"
      : rawRumpun === "SOSHUM"
      ? "IPS"
      : rawRumpun;
  const cleanedRank =
    data.rankingParalel !== null && data.rankingParalel !== undefined
      ? String(data.rankingParalel).replace(/^#+\s*/, "").trim()
      : "";

  // Narasi paragraf natural tanpa bullet list dan tanpa em-dash kaku
  const buildNarasiPertimbangan = (): string[] => {
    if (!target1 && !target2) {
      return [
        "Pilih target program studi terlebih dahulu untuk melihat pertimbangan pilihan berdasarkan proyeksi skor UTBK saat ini.",
      ];
    }

    const parts: string[] = [];
    if (target1) {
      const pg1 = safeNumber(target1.passingGrade);
      if (weightedScore > 0 && pg1 > 0) {
        const gap1 = weightedScore - pg1;
        const arah =
          gap1 > 0
            ? `berada ${gap1} poin di atas ambang estimasi (${pg1})`
            : gap1 < 0
            ? `masih berjarak ${Math.abs(gap1)} poin di bawah ambang estimasi (${pg1})`
            : `tepat di ambang estimasi (${pg1})`;
        parts.push(
          `Pada pilihan pertama di ${target1.prodi} ${target1.kampus}, proyeksi skor ${weightedScore} ${arah} dengan perkiraan peluang ${peluang1}% (${getStatusInfo(peluang1).label.toLowerCase()}).`
        );
      } else {
        parts.push(
          `Data skor Try Out untuk pilihan pertama di ${target1.prodi} ${target1.kampus} belum lengkap.`
        );
      }
    }

    if (target2) {
      const pg2 = safeNumber(target2.passingGrade);
      if (weightedScore > 0 && pg2 > 0) {
        const gap2 = weightedScore - pg2;
        parts.push(
          `Untuk pilihan kedua di ${target2.prodi} ${target2.kampus}, selisih terhadap ambang estimasi (${pg2}) adalah ${formatSigned(gap2)} poin dengan peluang ${peluang2}%.`
        );
      } else {
        parts.push(
          `Pilihan kedua di ${target2.prodi} ${target2.kampus} juga perlu dilengkapi skor Try Out agar perbandingannya akurat.`
        );
      }
    }

    let p2 = "";
    if (hasTO3 && bottleneckLabel !== "-" && strongestLabel !== "-") {
      p2 = `Secara tren, rata-rata nilai berubah ${formatSigned(deltaTotal)} poin dari TO 1 ke TO 3 dengan laju ${formatSigned(velocity)} poin per try out. Kekuatan utama ada pada ${strongestLabel} (${strongestScore}), sementara subtes ${bottleneckLabel} (${bottleneckScore}) paling banyak menahan rata-rata skor dan perlu diprioritaskan pada latihan berikutnya.`;
    } else {
      p2 =
        "Lengkapi nilai Try Out 1 sampai 3 agar perkembangan belajar dan subtes yang perlu dikejar dapat terbaca lebih jelas.";
    }

    return [parts.join(" "), p2];
  };

  const narasiParagraf = buildNarasiPertimbangan();

  const renderTargetCard = (
    slot: 1 | 2,
    target: ProdiReport | null,
    peluang: number
  ) => {
    const status = getStatusInfo(peluang);
    const barWidth = Math.max(0, Math.min(100, peluang));
    const pg = target ? safeNumber(target.passingGrade) : 0;
    const daya = target ? safeNumber(target.dayaTampung) : 0;
    const peminat = target ? safeNumber(target.peminat) : 0;
    const keketatan = target ? safeNumber(target.keketatan) : 0;
    const rasio = daya > 0 && peminat > 0 ? Math.round(peminat / daya) : 0;
    const gap = weightedScore > 0 && pg > 0 ? weightedScore - pg : null;

    return (
      <div className="rounded-[2px] border border-[#333333] bg-white flex flex-col justify-between overflow-hidden">
        <div className="px-3.5 py-2 bg-[#EEF2F6] border-b border-[#333333] flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-[#1E40AF]">
            Pilihan {slot} - {slot === 1 ? "Prioritas Utama" : "Cadangan"}
          </span>
          <span className="text-[9.5px] font-bold text-[#000000] tabular-nums shrink-0">
            {target && keketatan > 0 ? `Keketatan ${keketatan}%` : "-"}
          </span>
        </div>

        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
          {target ? (
            <>
              <div>
                <div className="text-[12px] font-bold text-[#000000] leading-snug">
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
                      className="text-[24px] font-bold leading-none tabular-nums"
                      style={{ color: status.color }}
                    >
                      {peluang > 0 ? `${peluang}%` : "-"}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-semibold text-[#000000]">
                    Status:{" "}
                    <strong style={{ color: status.color }}>
                      {status.label}
                    </strong>
                  </span>
                </div>
                <div className="w-full h-[6px] bg-[#D1D5DB] overflow-hidden mt-1.5 mb-2">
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
                    <td className="py-[5px] font-medium">
                      Proyeksi Skor (50:30:20)
                    </td>
                    <td className="py-[5px] text-right font-bold text-[#1E40AF] tabular-nums">
                      {weightedScore > 0 ? weightedScore : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5px] font-medium">
                      Ambang Estimasi (Passing Grade)
                    </td>
                    <td className="py-[5px] text-right font-bold text-[#3B82F6] tabular-nums">
                      {pg > 0 ? pg : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5px] font-medium">Selisih Skor</td>
                    <td
                      className="py-[5px] text-right font-bold tabular-nums"
                      style={{
                        color:
                          gap === null
                            ? BLACK
                            : gap >= 0
                            ? "#0F5132"
                            : "#842029",
                      }}
                    >
                      {gap === null ? "-" : `${formatSigned(gap)} poin`}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5px] font-medium">Daya Tampung</td>
                    <td className="py-[5px] text-right font-bold tabular-nums">
                      {daya > 0 ? `${daya} kursi` : "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[5px] font-medium">Peminat &amp; Rasio</td>
                    <td className="py-[5px] text-right font-bold tabular-nums">
                      {peminat > 0 ? peminat.toLocaleString("id-ID") : "-"}
                      {rasio > 0 ? ` (1 : ${rasio})` : ""}
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-[5px] font-medium">Keketatan Prodi</td>
                    <td className="pt-[5px] text-right font-bold tabular-nums">
                      {keketatan > 0 ? `${keketatan}%` : "-"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <div className="py-10 text-center text-[10px] text-[#000000]">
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
          onClick={() => router.push("/snbt")}
          className="px-3.5 py-1.5 border border-[#333333] hover:bg-slate-100 text-[#1E40AF] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Edit Nilai</span>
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
          <div className="mb-3.5">
            <h2
              className="text-center text-[15.5px] sm:text-[17px] font-bold text-[#1E40AF] leading-tight mb-3"
              style={{ fontFamily: SERIF_FONT }}
            >
              Laporan Pemetaan Peluang SNBT 2027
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
                    <td className="py-1.5 font-medium">
                      {normalizedRumpun ? "Rumpun" : "Jalur Seleksi"}
                    </td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#000000]">
                      {normalizedRumpun || "UTBK-SNBT 2027"}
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
                    <td className="py-1.5 font-medium">
                      {cleanedRank ? "Peringkat Paralel" : "Proyeksi 50:30:20"}
                    </td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#1E40AF] tabular-nums">
                      {cleanedRank
                        ? cleanedRank
                        : weightedScore > 0
                        ? weightedScore
                        : "-"}
                    </td>
                  </tr>
                  <tr className="border-b border-[#666666]">
                    <td className="py-1.5 font-medium whitespace-nowrap">
                      Rerata TO 1 / 2 / 3
                    </td>
                    <td className="py-1.5 px-1">:</td>
                    <td className="py-1.5 font-bold text-[#000000] whitespace-nowrap tabular-nums">
                      {avgTO1 > 0 ? avgTO1 : "-"} / {avgTO2 > 0 ? avgTO2 : "-"} /{" "}
                      {avgTO3 > 0 ? avgTO3 : "-"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. RINGKASAN SKOR MULTI-TO */}
          <div className="mb-3.5 border border-[#333333] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#333333] bg-[#F6F7F9] text-center">
            <div className="px-2.5 py-2">
              <div className="text-[8.8px] text-[#222222] font-medium">
                Skor Proyeksi (50:30:20)
              </div>
              <div className="text-[17px] font-bold text-[#1E40AF] tabular-nums leading-tight mt-0.5">
                {weightedScore > 0 ? weightedScore : "-"}
              </div>
            </div>
            <div className="px-2.5 py-2">
              <div className="text-[8.8px] text-[#222222] font-medium">
                Perubahan TO 1 ke TO 3
              </div>
              <div
                className="text-[17px] font-bold tabular-nums leading-tight mt-0.5"
                style={{
                  color:
                    avgTO1 === 0 && avgTO3 === 0
                      ? BLACK
                      : deltaTotal >= 0
                      ? "#0F5132"
                      : "#842029",
                }}
              >
                {avgTO1 === 0 && avgTO3 === 0
                  ? "-"
                  : `${formatSigned(deltaTotal)} poin`}
              </div>
            </div>
            <div className="px-2.5 py-2">
              <div className="text-[8.8px] text-[#222222] font-medium">
                Laju per Try Out
              </div>
              <div className="text-[17px] font-bold text-[#000000] tabular-nums leading-tight mt-0.5">
                {avgTO1 === 0 && avgTO3 === 0
                  ? "-"
                  : `${formatSigned(velocity)} poin`}
              </div>
            </div>
            <div className="px-2.5 py-2">
              <div className="text-[8.8px] text-[#222222] font-medium">
                Subtes Penghambat
              </div>
              <div className="text-[11px] font-bold text-[#842029] leading-tight mt-1 truncate">
                {hasTO3 && bottleneckRow ? bottleneckRow.shortLabel : "-"}
              </div>
              {hasTO3 && (
                <div className="text-[8.8px] font-bold text-[#000000] tabular-nums">
                  Skor {bottleneckScore}
                </div>
              )}
            </div>
          </div>

          {/* 4. ANALISIS PELUANG MASUK PTN */}
          <div className="mb-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#333333] pb-1 mb-2">
              <h3 className="text-[11px] font-bold text-[#1E40AF]">
                Analisis Peluang Masuk PTN
              </h3>
              <span className="text-[9px] text-[#000000]">
                Bobot proyeksi: 50% TO 3, 30% TO 2, dan 20% TO 1 (skala IRT)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderTargetCard(1, target1, peluang1)}
              {renderTargetCard(2, target2, peluang2)}
            </div>
          </div>

          {/* 5. GRAFIK PROYEKSI VS AMBANG (58%) & PERTIMBANGAN PILIHAN (42%) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
            <div className="sm:col-span-7 flex flex-col">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-2">
                Perbandingan Proyeksi vs Ambang Estimasi
              </h3>
              <ScoreVsPassingSVG
                items={[
                  {
                    label: "Pilihan 1",
                    sublabel: target1
                      ? `${target1.prodi}, ${target1.kampus}`
                      : "",
                    proyeksi: weightedScore,
                    passingGrade: target1 ? safeNumber(target1.passingGrade) : 0,
                    hasTarget: Boolean(target1),
                  },
                  {
                    label: "Pilihan 2",
                    sublabel: target2
                      ? `${target2.prodi}, ${target2.kampus}`
                      : "",
                    proyeksi: weightedScore,
                    passingGrade: target2 ? safeNumber(target2.passingGrade) : 0,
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
                className="flex-1 flex flex-col justify-center pl-4 py-1 space-y-2.5 text-[10px] text-[#000000] leading-[1.58]"
                style={{ borderLeft: `2.5px solid ${NAVY}` }}
              >
                {narasiParagraf.map((paragraf, idx) => (
                  <p key={idx}>{paragraf}</p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 6. FOOTER HALAMAN 1 */}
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
                Lampiran Analisis Multi-Try Out dan Subtes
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

          {/* 2. BAGIAN 1 — GRAFIK GARIS PROGRES TO 1–3 */}
          <div className="mb-2.5">
            <h3 className="text-[10.5px] font-bold text-[#1E40AF] border-b border-[#333333] pb-1 mb-1">
              1. Tren Perkembangan Skor Try Out 1 sampai 3
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-9">
                <TryOutTrendLineSVG
                  avgValues={[avgTO1, avgTO2, avgTO3]}
                  strongestLabel={strongestRow?.shortLabel || "-"}
                  strongestValues={
                    strongestRow
                      ? [strongestRow.to1, strongestRow.to2, strongestRow.to3]
                      : null
                  }
                  bottleneckLabel={bottleneckRow?.shortLabel || "-"}
                  bottleneckValues={
                    bottleneckRow && bottleneckRow.key !== strongestRow?.key
                      ? [
                          bottleneckRow.to1,
                          bottleneckRow.to2,
                          bottleneckRow.to3,
                        ]
                      : null
                  }
                />
              </div>
              <div className="sm:col-span-3 border-l border-[#333333] pl-3.5 space-y-2 text-[9.3px] text-[#000000] tabular-nums">
                <div className="font-bold text-[#1E40AF] text-[9.8px]">
                  Ringkasan Progres
                </div>
                <div>
                  <span className="block text-[8.5px]">Perubahan TO 1-3</span>
                  <strong
                    style={{
                      color:
                        avgTO1 === 0 && avgTO3 === 0
                          ? BLACK
                          : deltaTotal >= 0
                          ? "#0F5132"
                          : "#842029",
                    }}
                  >
                    {avgTO1 === 0 && avgTO3 === 0
                      ? "-"
                      : `${formatSigned(deltaTotal)} poin`}
                  </strong>
                </div>
                <div>
                  <span className="block text-[8.5px]">Laju per TO</span>
                  <strong>
                    {avgTO1 === 0 && avgTO3 === 0
                      ? "-"
                      : `${formatSigned(velocity)} poin`}
                  </strong>
                </div>
                <div>
                  <span className="block text-[8.5px]">Terkuat (TO 3)</span>
                  <strong>
                    {strongestRow ? `${strongestRow.shortLabel} (${strongestScore})` : "-"}
                  </strong>
                </div>
                <div>
                  <span className="block text-[8.5px]">Penghambat (TO 3)</span>
                  <strong className="text-[#842029]">
                    {bottleneckRow ? `${bottleneckRow.shortLabel} (${bottleneckScore})` : "-"}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* 3. BAGIAN 2 — GRAFIK BATANG HORIZONTAL 7 SUBTES */}
          <div className="mb-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#333333] pb-1 mb-1">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF]">
                2. Profil Kekuatan 7 Subtes pada Try Out 3
              </h3>
              <div className="flex items-center gap-3 text-[8.8px] text-[#000000]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2 inline-block"
                    style={{ backgroundColor: NAVY }}
                  />
                  Subtes Terkuat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 inline-block bg-[#6B7280]" />
                  Subtes Lainnya
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2 inline-block bg-[#842029]" />
                  Penghambat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 border-t-2 border-dashed inline-block"
                    style={{ borderColor: BLUE_COMP }}
                  />
                  Proyeksi
                </span>
              </div>
            </div>

            <SubtesStrengthBarSVG
              rows={subtesRows.map((r) => ({
                key: r.key,
                label: r.label,
                scoreTO3: r.to3,
                isStrongest: Boolean(strongestRow && r.key === strongestRow.key),
                isBottleneck: Boolean(
                  bottleneckRow &&
                    r.key === bottleneckRow.key &&
                    r.key !== strongestRow?.key
                ),
              }))}
              weightedScore={weightedScore}
            />
          </div>

          {/* 4. BAGIAN 3 — TABEL REKAPITULASI 7 SUBTES */}
          <div className="mb-2.5">
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-[10.5px] font-bold text-[#1E40AF]">
                3. Rekapitulasi Skor 7 Subtes Try Out 1 sampai 3
              </h3>
              <span className="text-[9.5px] text-[#000000] tabular-nums">
                Proyeksi 50:30:20:{" "}
                <strong>{weightedScore > 0 ? weightedScore : "-"}</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-[9.5px] text-[#000000] border-collapse border border-[#333333]">
                <thead>
                  <tr className="bg-[#EEF2F6] text-[#000000] border-b border-[#333333]">
                    <th className="px-2.5 py-1.5 font-bold border-r border-[#333333]">
                      Subtes UTBK
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                      TO 1 (Awal)
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                      TO 2 (Mid)
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                      TO 3 (Akhir)
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#333333]">
                      Perubahan
                    </th>
                    <th className="px-2.5 py-1.5 text-center font-bold">
                      Catatan Subtes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  {subtesRows.map((row) => {
                    const isStr = Boolean(
                      strongestRow && row.key === strongestRow.key
                    );
                    const isBot = Boolean(
                      bottleneckRow &&
                        row.key === bottleneckRow.key &&
                        row.key !== strongestRow?.key
                    );
                    const hasAny = row.to1 > 0 || row.to2 > 0 || row.to3 > 0;
                    return (
                      <tr key={row.key}>
                        <td className="px-2.5 py-[4px] font-semibold border-r border-[#333333]">
                          {row.label}
                        </td>
                        <td className="px-2 py-[4px] text-center tabular-nums border-r border-[#333333]">
                          {row.to1 > 0 ? row.to1 : "-"}
                        </td>
                        <td className="px-2 py-[4px] text-center tabular-nums border-r border-[#333333]">
                          {row.to2 > 0 ? row.to2 : "-"}
                        </td>
                        <td className="px-2 py-[4px] text-center font-bold tabular-nums border-r border-[#333333]">
                          {row.to3 > 0 ? row.to3 : "-"}
                        </td>
                        <td
                          className="px-2 py-[4px] text-center font-bold tabular-nums border-r border-[#333333]"
                          style={{
                            color: !hasAny
                              ? BLACK
                              : row.delta > 0
                              ? "#0F5132"
                              : row.delta < 0
                              ? "#842029"
                              : BLACK,
                          }}
                        >
                          {hasAny ? formatSigned(row.delta) : "-"}
                        </td>
                        <td
                          className="px-2.5 py-[4px] text-center font-bold"
                          style={{
                            color: isStr
                              ? "#0F5132"
                              : isBot
                              ? "#842029"
                              : BLACK,
                          }}
                        >
                          {isStr
                            ? "Terkuat"
                            : isBot
                            ? "Perlu Penguatan"
                            : "-"}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#EEF2F6] font-bold">
                    <td className="px-2.5 py-[4.5px] border-r border-[#333333]">
                      Rata-rata 7 Subtes
                    </td>
                    <td className="px-2 py-[4.5px] text-center tabular-nums border-r border-[#333333]">
                      {avgTO1 > 0 ? avgTO1 : "-"}
                    </td>
                    <td className="px-2 py-[4.5px] text-center tabular-nums border-r border-[#333333]">
                      {avgTO2 > 0 ? avgTO2 : "-"}
                    </td>
                    <td className="px-2 py-[4.5px] text-center text-[#1E40AF] tabular-nums border-r border-[#333333]">
                      {avgTO3 > 0 ? avgTO3 : "-"}
                    </td>
                    <td
                      className="px-2 py-[4.5px] text-center tabular-nums border-r border-[#333333]"
                      style={{
                        color:
                          avgTO1 === 0 && avgTO3 === 0
                            ? BLACK
                            : deltaTotal >= 0
                            ? "#0F5132"
                            : "#842029",
                      }}
                    >
                      {avgTO1 === 0 && avgTO3 === 0
                        ? "-"
                        : formatSigned(deltaTotal)}
                    </td>
                    <td className="px-2.5 py-[4.5px] text-center text-[#1E40AF] tabular-nums">
                      {avgTO1 === 0 && avgTO3 === 0
                        ? "-"
                        : `Laju ${formatSigned(velocity)} / TO`}
                    </td>
                  </tr>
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
              {hasTO3 && (
                <span className="text-[9px] text-[#000000] tabular-nums">
                  Terkuat: <strong>{strongestLabel}</strong> ({strongestScore}),
                  perlu penguatan: <strong>{bottleneckLabel}</strong> (
                  {bottleneckScore})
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
              Proyeksi skor berbobot (50% TO 3, 30% TO 2, dan 20% TO 1), ambang
              estimasi program studi, serta persentase peluang pada laporan ini
              adalah instrumen pemetaan internal TIM-PTN SMA Muhammadiyah 18
              Jakarta untuk pendampingan siswa. Angka tersebut bukan nilai resmi
              SNPMB atau PTN maupun jaminan kelulusan.
            </p>
          </div>

          {/* 7. PENGESAHAN (TANGGAL RATA KANAN, BLOK TTD RATA TENGAH DI KANAN) */}
          <div className="signature-block break-inside-avoid text-[#000000]">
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

            <div className="ml-auto w-fit min-w-[230px] text-center break-inside-avoid">
              <p className="text-[9.8px] text-[#000000] leading-snug text-center">
                Mengetahui,
              </p>
              <p className="text-[9.8px] font-bold text-[#000000] leading-snug text-center">
                Kepala SMA Muhammadiyah 18 Jakarta
              </p>

              <div className="h-12" />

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

        {/* 8. FOOTER HALAMAN 2 */}
        <ReportFooter pageNumber={2} />
      </section>
    </div>
  );
}
