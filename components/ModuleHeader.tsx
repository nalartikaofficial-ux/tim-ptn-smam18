"use client";

import React from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import SiteNavbar, { type TrackId } from "@/components/SiteNavbar";

interface ModuleHeaderProps {
  activeModule: TrackId;
  badge: string;
  title: string;
  subtitle: string;
  onReset: () => void;
  onLoadSample: () => void;
}

export default function ModuleHeader({
  activeModule,
  badge,
  title,
  subtitle,
  onReset,
  onLoadSample,
}: ModuleHeaderProps) {
  return (
    <>
      <SiteNavbar activeTrack={activeModule} />

      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-5">
        <section
          className="rounded-xl px-6 py-5 md:px-7 md:py-5.5 text-white shadow-[0_6px_20px_rgba(15,41,74,0.14)] border-b-[3px] border-[#C59B27] flex flex-col md:flex-row md:items-center justify-between gap-4 text-left"
          style={{
            background: "linear-gradient(135deg, #0F294A 0%, #1E4E8C 100%)",
          }}
        >
          <div className="min-w-0">
            <span className="inline-block rounded-md border border-[#C59B27]/45 bg-[#C59B27]/12 px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-[#E8C96B] mb-2">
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
              className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#EEF4FA] text-[#0F294A] text-[13px] font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Muat Data Contoh</span>
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
