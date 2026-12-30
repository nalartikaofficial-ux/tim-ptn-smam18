"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, RotateCcw, Sparkles } from "lucide-react";

interface ModuleHeaderProps {
  activeModule: "snbp" | "snbt" | "mandiri";
  badge: string;
  title: string;
  subtitle: string;
  onReset: () => void;
  onLoadSample: () => void;
}

const NAV_ITEMS: {
  id: "snbp" | "snbt" | "mandiri";
  label: string;
  href: string;
}[] = [
  { id: "snbp", label: "SNBP", href: "/snbp" },
  { id: "snbt", label: "SNBT", href: "/snbt" },
  { id: "mandiri", label: "Mandiri & Kedinasan", href: "/mandiri" },
];

export default function ModuleHeader({
  activeModule,
  badge,
  title,
  subtitle,
  onReset,
  onLoadSample,
}: ModuleHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Top Sub-Navigation Bar */}
      <nav
        aria-label="Navigasi Antar Modul TIM-PTN"
        className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] hover:text-[#1E4E8C] px-2 py-1.5 rounded-lg hover:bg-[#EEF4FA] transition-colors shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Beranda</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeModule;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`px-3.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#1E4E8C] text-white font-semibold"
                    : "text-[#334155] hover:bg-[#EEF4FA] hover:text-[#1E4E8C] font-medium"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <Link
          href="/panduan"
          className="inline-flex items-center gap-1.5 border border-slate-200 hover:border-[#1E4E8C] text-[#1E4E8C] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors shrink-0 whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Panduan</span>
        </Link>
      </nav>

      {/* Uniform Midnight Navy Hero Banner */}
      <header
        className="rounded-2xl px-6 py-5 md:px-7 md:py-6 text-white shadow-[0_4px_14px_rgba(16,42,76,0.14)] flex flex-col md:flex-row md:items-center justify-between gap-4 text-left"
        style={{
          background: "linear-gradient(135deg, #102A4C 0%, #1E4E8C 100%)",
        }}
      >
        <div className="min-w-0">
          <span className="inline-block rounded-md bg-white/15 border border-white/25 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-white mb-2">
            {badge}
          </span>
          <h1 className="text-xl md:text-[23px] font-bold tracking-tight leading-snug text-white">
            {title}
          </h1>
          <p className="text-[13px] text-white/85 mt-1 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-1.5 border border-white/30 bg-white/10 hover:bg-white/20 text-white text-[13px] font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#EEF4FA] text-[#1E4E8C] text-[13px] font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Muat Data Contoh</span>
          </button>
        </div>
      </header>
    </div>
  );
}
