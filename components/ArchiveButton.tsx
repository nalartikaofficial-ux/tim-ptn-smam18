"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Archive,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Loader2,
} from "lucide-react";

type JalurArsip = "SNBP" | "SNBT" | "Mandiri";
type ArchiveMode = "SHEET" | "DRIVE";

interface ArchiveResult {
  mode: ArchiveMode;
  action?: string;
  sesiKe?: number;
  statusKonsul?: string;
  pdfUrl?: string;
  jsonUrl?: string;
  sheetName?: string;
  timestamp?: string;
}

interface ArchiveButtonProps {
  jalur: JalurArsip;
  buildPayload: () => {
    ringkasan: Record<string, unknown>;
    rawData: Record<string, unknown>;
  };
  trailingAction?: React.ReactNode;
}

export default function ArchiveButton({
  jalur,
  buildPayload,
  trailingAction,
}: ArchiveButtonProps) {
  const [loadingMode, setLoadingMode] = useState<ArchiveMode | null>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<ArchiveResult | null>(null);

  const handleSave = async (mode: ArchiveMode) => {
    if (loadingMode !== null) return;

    const { ringkasan, rawData } = buildPayload();
    const nama = String(ringkasan.nama || "").trim();
    if (!nama) {
      setStatus("error");
      setErrorMessage(
        "Isi nama siswa terlebih dahulu sebelum menyimpan ke arsip."
      );
      setResult(null);
      return;
    }

    if (mode === "DRIVE") {
      const confirmed = window.confirm(
        "Simpan sebagai pilihan FINAL ke Google Drive? Gunakan tombol 'Simpan ke Google Sheet' jika siswa masih mungkin merevisi."
      );
      if (!confirmed) return;
    }

    setLoadingMode(mode);
    setStatus("idle");
    setErrorMessage("");
    setResult(null);

    try {
      const res = await fetch("/api/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, jalur, ringkasan, rawData }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        mode?: string;
        action?: string;
        sesiKe?: number;
        statusKonsul?: string;
        pdfUrl?: string;
        jsonUrl?: string;
        sheetName?: string;
        timestamp?: string;
      };

      if (!res.ok || !json.ok) {
        setStatus("error");
        setErrorMessage(
          json.error ||
            (mode === "DRIVE"
              ? "Gagal menyimpan pilihan Final ke Google Drive & Sheet."
              : "Gagal menyimpan riwayat konsultasi ke Google Sheet.")
        );
        return;
      }

      setStatus("success");
      setResult({
        mode: json.mode === "DRIVE" ? "DRIVE" : "SHEET",
        action: json.action,
        sesiKe: typeof json.sesiKe === "number" ? json.sesiKe : undefined,
        statusKonsul: json.statusKonsul,
        pdfUrl: json.pdfUrl,
        jsonUrl: json.jsonUrl,
        sheetName: json.sheetName,
        timestamp: json.timestamp,
      });
    } catch {
      setStatus("error");
      setErrorMessage("Gagal menghubungi server arsip. Silakan coba kembali.");
    } finally {
      setLoadingMode(null);
    }
  };

  const sesiLabel =
    result?.sesiKe && result.sesiKe > 0 ? String(result.sesiKe) : "-";
  const waktuLabel = result?.timestamp ? result.timestamp : "-";

  return (
    <div className="space-y-3">
      <div
        className={
          trailingAction
            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-stretch"
            : "grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch"
        }
      >
        <button
          type="button"
          onClick={() => handleSave("SHEET")}
          disabled={loadingMode !== null}
          className="w-full py-3 px-4 border border-[#0F294A] bg-white hover:bg-[#EEF4FA] text-[#0F294A] disabled:opacity-60 disabled:cursor-not-allowed text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {loadingMode === "SHEET" ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Menyimpan ke Sheet...</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span className="leading-tight text-left">
                <span className="block">Simpan ke Google Sheet</span>
                <span className="block text-[10.5px] font-normal text-[#334155]">
                  riwayat konsultasi
                </span>
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSave("DRIVE")}
          disabled={loadingMode !== null}
          className="w-full py-3 px-4 border border-[#C59B27] bg-[#FDF8EA] hover:bg-[#F7ECC8] text-[#0F294A] disabled:opacity-60 disabled:cursor-not-allowed text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {loadingMode === "DRIVE" ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Menyimpan ke Drive...</span>
            </>
          ) : (
            <>
              <Archive className="w-4 h-4 shrink-0 text-[#8A6D14]" />
              <span className="leading-tight text-left">
                <span className="block">Simpan Final ke Drive</span>
                <span className="block text-[10.5px] font-normal text-[#6B5416]">
                  PDF + JSON
                </span>
              </span>
            </>
          )}
        </button>

        {trailingAction ? (
          <div className="sm:col-span-2 lg:col-span-1 flex">
            {trailingAction}
          </div>
        ) : null}
      </div>

      {status === "success" && result && (
        <div
          className="p-3 rounded-lg bg-[#F8FAFC] border border-[#C2CEDD] text-[12px] text-[#0B1F3A] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{ borderLeft: "3px solid #0F5132" }}
        >
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
            <span className="font-sans tabular-nums">
              {result.mode === "DRIVE" ? (
                <>
                  <strong className="text-[#0F5132]">
                    Pilihan Final (Sesi ke-{sesiLabel})
                  </strong>{" "}
                  tersimpan ke Drive &amp; Sheet ({waktuLabel} WIB)
                </>
              ) : (
                <>
                  <strong className="text-[#0F5132]">
                    Sesi ke-{sesiLabel}
                  </strong>{" "}
                  tersimpan di Google Sheet ({waktuLabel} WIB) — belum disimpan
                  ke Drive.
                </>
              )}
            </span>
          </div>

          {result.mode === "DRIVE" && (result.pdfUrl || result.jsonUrl) && (
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              {result.pdfUrl && (
                <a
                  href={result.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:text-[#1E4E8C] underline whitespace-nowrap"
                >
                  <span>Buka PDF Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {result.jsonUrl && (
                <a
                  href={result.jsonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:text-[#1E4E8C] underline whitespace-nowrap"
                >
                  <span>Buka JSON</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {status === "error" && (
        <div
          className="p-3 rounded-lg bg-[#FDF2F2] border border-[#F5C2C7] text-[12px] text-[#842029] flex items-start gap-2"
          style={{ borderLeft: "3px solid #842029" }}
        >
          <AlertCircle className="w-4 h-4 text-[#842029] shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
