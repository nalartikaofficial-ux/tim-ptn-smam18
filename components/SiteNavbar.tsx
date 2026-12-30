"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronDown } from "lucide-react";

export type TrackId = "snbp" | "snbt" | "mandiri";

interface SiteNavbarProps {
  activeTrack?: TrackId;
  showPanduanLink?: boolean;
}

const TRACKS: {
  id: TrackId;
  code: string;
  label: string;
  shortLabel: string;
  desc: string;
  href: string;
}[] = [
  {
    id: "snbp",
    code: "01",
    label: "SNBP",
    shortLabel: "01 · SNBP",
    desc: "Rapor Mapel Pendukung & TKA",
    href: "/snbp",
  },
  {
    id: "snbt",
    code: "02",
    label: "SNBT",
    shortLabel: "02 · SNBT",
    desc: "Multi-TO 3 Gelombang & 7 Subtes",
    href: "/snbt",
  },
  {
    id: "mandiri",
    code: "03",
    label: "Mandiri & Kedinasan",
    shortLabel: "03 · Mandiri & Kedinasan",
    desc: "Akademik, Prestasi, Tahfidz & Dinas",
    href: "/mandiri",
  },
];

export default function SiteNavbar({
  activeTrack,
  showPanduanLink = true,
}: SiteNavbarProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const currentTrack = activeTrack
    ? TRACKS.find((t) => t.id === activeTrack)
    : undefined;

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-[#C2CEDD] border-t-[3px] border-t-[#0F294A]">
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-15 flex items-center justify-between gap-4">
        {/* Sisi Kiri: Brand + Breadcrumb Dropdown */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E8C] rounded-lg"
          >
            <img
              src="/logo-tim-ptn.png"
              alt="Logo TIM-PTN SMA Muhammadiyah 18 Jakarta"
              className="w-8 h-8 rounded-full object-contain shrink-0 border border-[#D6DEE8]/80 bg-white"
            />
            <div className="text-left leading-none">
              <span className="block text-[13.5px] font-bold tracking-tight text-[#0F294A] leading-tight group-hover:text-[#1E4E8C] transition-colors">
                TIM-PTN
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-[#334155] leading-tight">
                SMA Muhammadiyah 18 Jakarta
              </span>
            </div>
          </Link>

          {currentTrack && (
            <>
              <span
                aria-hidden="true"
                className="text-[#CBD5E1] text-base font-light select-none shrink-0"
              >
                /
              </span>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label="Ganti jalur seleksi"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C2CEDD] bg-[#F4F7FB] hover:border-[#1E4E8C] hover:bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0F294A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span className="tabular-nums">{currentTrack.shortLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#475569] transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {open && (
                  <div
                    role="menu"
                    className="absolute left-0 mt-2 w-72 rounded-xl border border-[#C2CEDD] bg-white p-1.5 shadow-[0_12px_30px_rgba(15,41,74,0.16)] text-left z-50"
                  >
                    <Link
                      href="/"
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 mb-1 text-[12.5px] font-medium text-[#334155] hover:bg-[#F3F6FA] hover:text-[#0F294A] rounded-lg border-b border-[#E2E8F0] transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                      <span>Kembali ke Beranda</span>
                    </Link>

                    <div className="space-y-0.5">
                      {TRACKS.map((track) => {
                        const isActive = track.id === activeTrack;
                        return (
                          <Link
                            key={track.id}
                            href={track.href}
                            role="menuitem"
                            onClick={() => setOpen(false)}
                            className={`relative flex items-start justify-between gap-2 pl-3.5 pr-3 py-2 rounded-lg transition-colors overflow-hidden ${
                              isActive
                                ? "bg-[#EEF4FA] text-[#0F294A]"
                                : "text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F294A]"
                            }`}
                          >
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute inset-y-1 left-0 w-[3px] bg-[#0F294A] rounded-r"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="block text-[12.5px] font-semibold leading-snug tabular-nums">
                                {track.shortLabel}
                              </span>
                              <span className="block text-[11px] text-[#475569] leading-snug">
                                {track.desc}
                              </span>
                            </div>
                            {isActive && (
                              <Check className="w-3.5 h-3.5 text-[#C59B27] shrink-0 mt-0.5" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sisi Kanan: Panduan Metodologi (Modul) atau Metadata Tenang (Beranda) */}
        {showPanduanLink ? (
          <Link
            href="/panduan"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F294A]/70 bg-white hover:bg-[#0F294A] hover:text-white hover:border-[#0F294A] px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] shadow-[0_1px_2px_rgba(15,41,74,0.08)] transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>
              Panduan<span className="hidden sm:inline"> Metodologi</span>
            </span>
          </Link>
        ) : (
          <div className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-[#C59B27]"
            />
            <span className="text-[12.5px] font-semibold text-[#0F294A] whitespace-nowrap">
              Portal Seleksi 2027
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
