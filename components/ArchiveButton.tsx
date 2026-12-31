"use client";

import React, { useState } from "react";
import { Archive, CheckCircle2, AlertCircle, ExternalLink, Loader2 } from "lucide-react";

type JalurArsip = "SNBP" | "SNBT" | "Mandiri";

interface ArchiveResult {
  action?: string;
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
}

export default function ArchiveButton({ jalur, buildPayload }: ArchiveButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ArchiveResult | null>(null);

  const handleArchive = async () => {
    const { ringkasan, rawData } = buildPayload();
    const nama = String(ringkasan.nama || "").trim();
    if (!nama) {
      setStatus("error");
      setMessage("Isi nama siswa terlebih dahulu sebelum menyimpan ke arsip.");
      setResult(null);
      return;
    }

    setStatus("loading");
    setMessage("");
    setResult(null);

    try {
      const res = await fetch("/api/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jalur, ringkasan, rawData }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        action?: string;
        pdfUrl?: string;
        jsonUrl?: string;
        sheetName?: string;
        timestamp?: string;
      };

      if (!res.ok || !json.ok) {
        setStatus("error");
        setMessage(
          json.error || "Gagal menyimpan arsip ke Google Sheets & Drive."
        );
        return;
      }

      setStatus("success");
      setResult({
        action: json.action,
        pdfUrl: json.pdfUrl,
        jsonUrl: json.jsonUrl,
        sheetName: json.sheetName,
        timestamp: json.timestamp,
      });
      const aksiLabel =
        json.action === "updated"
          ? "diperbarui"
          : json.action === "appended"
          ? "ditambahkan sebagai riwayat baru"
          : "disimpan";
      setMessage(
        `Arsip ${jalur} berhasil ${aksiLabel} (${json.sheetName || `Rekap_${jalur}`}).`
      );
    } catch {
      setStatus("error");
      setMessage("Gagal menghubungi server arsip. Silakan coba kembali.");
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handleArchive}
        disabled={status === "loading"}
        className="w-full py-3 px-4 bg-white hover:bg-[#EEF4FA] border border-[#0F294A] text-[#0F294A] disabled:opacity-60 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
      >
        {status === "loading" ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Menyimpan Arsip...</span>
          </>
        ) : (
          <>
            <Archive className="w-4 h-4 shrink-0" />
            <span>Simpan ke Arsip (Sheets &amp; Drive)</span>
          </>
        )}
      </button>

      {status === "success" && (
        <div
          className="p-3 rounded-lg bg-[#F8FAFC] border border-[#C2CEDD] text-[12px] text-[#0B1F3A] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{ borderLeft: "3px solid #0F5132" }}
        >
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
            <span className="tabular-nums">
              <strong className="text-[#0F5132]">Tersimpan:</strong> {message}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {result?.pdfUrl && (
              <a
                href={result.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:text-[#1E4E8C] underline"
              >
                <span>PDF</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {result?.jsonUrl && (
              <a
                href={result.jsonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:text-[#1E4E8C] underline"
              >
                <span>JSON</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {status === "error" && (
        <div
          className="p-3 rounded-lg bg-[#F8FAFC] border border-[#C2CEDD] text-[12px] text-[#0B1F3A] flex items-start gap-2"
          style={{ borderLeft: "3px solid #842029" }}
        >
          <AlertCircle className="w-4 h-4 text-[#842029] shrink-0 mt-0.5" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
