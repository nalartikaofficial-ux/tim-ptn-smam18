"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Shield,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";

export default function HubPortalLandingPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);

  useEffect(() => {
    const totalDuration = 700;
    const interval = 20;
    const steps = totalDuration / interval;
    let currentStep = 0;
    let hideTimeout: ReturnType<typeof setTimeout> | undefined;

    const timer = setInterval(() => {
      currentStep++;
      setLoadProgress(Math.min(100, Math.round((currentStep / steps) * 100)));
      if (currentStep >= steps) {
        clearInterval(timer);
        hideTimeout = setTimeout(() => setIsLoading(false), 100);
      }
    }, interval);

    return () => {
      clearInterval(timer);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-[#0F172A] font-sans selection:bg-[#0F294A] selection:text-white">
      {/* BOOTLOADER SPLASH SCREEN */}
      <div
        aria-hidden={!isLoading}
        className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-all duration-500 ease-in-out ${
          isLoading
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 -translate-y-2 pointer-events-none"
        }`}
      >
        <div className="flex flex-col items-center space-y-4 px-6 text-center">
          <div className="w-24 h-24 p-1 rounded-full bg-white border border-[#D6DEE8] shadow-lg flex items-center justify-center">
            <img
              src="/logo-tim-ptn.png"
              alt="Logo TIM-PTN SMA Muhammadiyah 18 Jakarta"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10.5px] font-semibold text-[#1E4E8C] uppercase tracking-[0.08em] block">
              TIM-PTN &middot; Decision Support System
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight uppercase">
              SMA Muhammadiyah 18 Jakarta
            </h2>
            <p className="text-xs text-[#475569] font-medium">
              School of Champion
            </p>
          </div>
          <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-[#D6DEE8] mt-2">
            <div
              className="h-full bg-[#0F294A] rounded-full transition-all duration-75"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* FULL-WIDTH NAVBAR */}
      <SiteNavbar />

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 py-7 sm:py-9 space-y-6">
        {/* HERO BANNER */}
        <section
          className="rounded-xl p-6 sm:p-9 lg:p-11 text-white shadow-[0_8px_24px_rgba(15,41,74,0.14)] relative overflow-hidden text-left border-b-[3px] border-[#C59B27]"
          style={{
            background: "linear-gradient(135deg, #0F294A 0%, #1E4E8C 100%)",
          }}
        >
          <div className="absolute -top-12 -right-12 w-72 h-72 sm:w-88 sm:h-88 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-3xl relative z-10 space-y-4">
            <div className="inline-block border border-[#C59B27]/45 bg-[#C59B27]/12 rounded-md px-2.5 py-1 text-[#E8C96B] text-[11px] font-semibold tracking-[0.08em] uppercase">
              SISTEM PEMETAAN TERPADU ANGKATAN 2027
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-[1.18] text-white">
              Pilih Instrumen Jalur Masuk Perguruan Tinggi Anda
            </h1>
            <p className="text-white/85 text-sm sm:text-[15px] leading-relaxed max-w-2xl">
              Layanan konseling akademik dan bimbingan karir siswa SMA Muhammadiyah 18 Jakarta (<i>School of Champion</i>). Pilih salah satu modul di bawah untuk melakukan simulasi, pelacakan progres belajar, dan estimasi peluang masuk PTN.
            </p>
          </div>
        </section>

        {/* 3 KARTU JALUR UTAMA */}
        <section
          aria-label="Pilihan Modul Jalur Masuk PTN"
          className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left"
        >
          {/* 1. KARTU SNBP */}
          <Link
            href="/snbp"
            className="group relative overflow-hidden bg-white rounded-xl border border-[#D6DEE8] hover:border-[#1E4E8C]/60 hover:shadow-[0_8px_22px_rgba(15,41,74,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E8C] focus-visible:ring-offset-2 transition-all flex flex-col justify-between"
          >
            <span
              aria-hidden="true"
              className="h-[3px] w-full block"
              style={{ backgroundColor: "#0F294A" }}
            />
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-lg bg-[#EEF4FA] border border-[#D6DEE8]/80 text-[#0F294A] flex items-center justify-center group-hover:bg-[#0F294A] group-hover:text-white transition-colors shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold tracking-wide text-[#1E4E8C] uppercase tabular-nums">
                    Jalur 01
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-[#1E4E8C] tracking-wide block">
                    Seleksi Prestasi Rapor
                  </span>
                  <h2 className="text-[17px] font-bold text-[#0F172A] mt-1 group-hover:text-[#0F294A] transition-colors">
                    Modul SNBP Multirumpun
                  </h2>
                  <p className="text-[13px] text-[#334155] mt-2 leading-relaxed">
                    Simulasi pemetaan peluang internal <strong className="text-[#0F172A]">70% dua mapel pendukung jurusan + 30% skor TKA (skala 200–800)</strong>, pemisahan Indeks Eligible semua mapel, serta analisis klaster keketatan prodi.
                  </p>
                </div>

                <div className="space-y-1.5 pt-1 text-[12.5px] text-[#475569]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Mapel Pendukung Kepmendikdasmen 102/M/2025</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Indeks Eligible, Klaster Keketatan &amp; Tren Rapor</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[13px] font-semibold text-[#0F294A] group-hover:text-[#1E4E8C] transition-colors">
                <span>Buka Analisis SNBP</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>

          {/* 2. KARTU SNBT */}
          <Link
            href="/snbt"
            className="group relative overflow-hidden bg-white rounded-xl border border-[#D6DEE8] hover:border-[#1E4E8C]/60 hover:shadow-[0_8px_22px_rgba(15,41,74,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E8C] focus-visible:ring-offset-2 transition-all flex flex-col justify-between"
          >
            <span
              aria-hidden="true"
              className="h-[3px] w-full block"
              style={{ backgroundColor: "#1E4E8C" }}
            />
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-lg bg-[#EEF4FA] border border-[#D6DEE8]/80 text-[#0F294A] flex items-center justify-center group-hover:bg-[#0F294A] group-hover:text-white transition-colors shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold tracking-wide text-[#1E4E8C] uppercase tabular-nums">
                    Jalur 02
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-[#1E4E8C] tracking-wide block">
                    Seleksi Berbasis Tes
                  </span>
                  <h2 className="text-[17px] font-bold text-[#0F172A] mt-1 group-hover:text-[#0F294A] transition-colors">
                    Modul Multi-TO &amp; IRT SNBT
                  </h2>
                  <p className="text-[13px] text-[#334155] mt-2 leading-relaxed">
                    Tracking komparasi progres 3 gelombang Try Out berkala, perhitungan <strong className="text-[#0F172A]">proyeksi terbobot 50:30:20</strong>, dan deteksi subtes penghambat (<i>bottleneck</i>).
                  </p>
                </div>

                <div className="space-y-1.5 pt-1 text-[12.5px] text-[#475569]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Koneksi 145 PTN dari Database Terhimpun</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Evaluasi Kurva Pertumbuhan (&Delta; Delta)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[13px] font-semibold text-[#0F294A] group-hover:text-[#1E4E8C] transition-colors">
                <span>Buka Analisis SNBT</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>

          {/* 3. KARTU MANDIRI / DINAS */}
          <Link
            href="/mandiri"
            className="group relative overflow-hidden bg-white rounded-xl border border-[#D6DEE8] hover:border-[#1E4E8C]/60 hover:shadow-[0_8px_22px_rgba(15,41,74,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E8C] focus-visible:ring-offset-2 transition-all flex flex-col justify-between"
          >
            <span
              aria-hidden="true"
              className="h-[3px] w-full block"
              style={{ backgroundColor: "#2C629D" }}
            />
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-lg bg-[#EEF4FA] border border-[#D6DEE8]/80 text-[#0F294A] flex items-center justify-center group-hover:bg-[#0F294A] group-hover:text-white transition-colors shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold tracking-wide text-[#1E4E8C] uppercase tabular-nums">
                    Jalur 03
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-[#1E4E8C] tracking-wide block">
                    Mandiri &amp; Kedinasan
                  </span>
                  <h2 className="text-[17px] font-bold text-[#0F172A] mt-1 group-hover:text-[#0F294A] transition-colors">
                    Modul Mandiri, Seni &amp; Dinas
                  </h2>
                  <p className="text-[13px] text-[#334155] mt-2 leading-relaxed">
                    Kalkulator modal akademik jalur mandiri PTN, pembobotan <strong className="text-[#0F172A]">Sertifikat Tahfidz Qur&apos;an (&ge; 3 Juz)</strong>, portofolio seni/olahraga, dan simulasi kedinasan (STAN/STIS).
                  </p>
                </div>

                <div className="space-y-1.5 pt-1 text-[12.5px] text-[#475569]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Konversi Sertifikat Juara &amp; Portofolio</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                    <span>Simulasi Mitigasi Seleksi Cadangan</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[13px] font-semibold text-[#0F294A] group-hover:text-[#1E4E8C] transition-colors">
                <span>Buka Analisis Mandiri</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        </section>

        {/* BANNER PANDUAN METODOLOGI (STRIP LURUS PRESISI) */}
        <section
          aria-label="Panduan Ringkas Metodologi Pemetaan"
          className="relative overflow-hidden rounded-xl border border-[#D6DEE8] bg-white shadow-[0_1px_3px_rgba(15,41,74,0.05)] mt-6 hover:border-[#1E4E8C]/50 transition-colors pl-6 pr-5 py-4 md:pl-7 md:pr-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1.5 bg-[#0F294A]"
          />
          <div className="flex items-start md:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EEF4FA] border border-[#D6DEE8]/80 text-[#0F294A] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#0F172A] leading-snug">
                Panduan Ringkas Metodologi Pemetaan
              </h2>
              <p className="text-[13px] text-[#475569] mt-0.5 leading-relaxed">
                Cara membaca modal nilai, keketatan jurusan, dan estimasi
                peluang dalam bahasa yang mudah dipahami.
              </p>
            </div>
          </div>

          <Link
            href="/panduan"
            className="inline-flex items-center justify-center gap-2 bg-[#0F294A] hover:bg-[#1E4E8C] text-white text-[13px] font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>Buka Panduan Metodologi</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#D6DEE8] bg-white py-6 mt-10 text-xs text-[#475569] font-medium">
        <div className="max-w-6xl mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 p-0.5 rounded-full bg-white border border-[#D6DEE8] flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="Logo SMA Muhammadiyah 18 Jakarta"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="w-9 h-9 p-0.5 rounded-full bg-white border border-[#D6DEE8] flex items-center justify-center shrink-0">
                <img
                  src="/logo-tim-ptn.png"
                  alt="Logo TIM-PTN SMA Muhammadiyah 18 Jakarta"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
            </div>
            <div>
              <span className="font-bold text-[#0F294A] block">
                TIM-PTN &middot; SMA Muhammadiyah 18 Jakarta
              </span>
              <span className="text-[11px] text-[#475569] block">
                Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#475569] text-center sm:text-right">
            &copy; 2026 TIM-PTN SMAM 18 Jakarta &middot; School of Champion
          </p>
        </div>
      </footer>
    </div>
  );
}