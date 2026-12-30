"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Shield,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800 font-sans selection:bg-blue-700 selection:text-white">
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
          {/* Logo TIM PTN di Splash Screen */}
          <div className="w-24 h-24 p-1 rounded-full bg-white border border-slate-200 shadow-lg flex items-center justify-center">
            <img
              src="/logo-tim-ptn.png"
              alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-bold text-blue-700 uppercase tracking-widest block">
              TIM PTN &bull; Decision Support System
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
              SMA Muhammadiyah 18 Jakarta
            </h2>
            <p className="text-xs text-slate-600 font-medium">
              School of Champion
            </p>
          </div>
          <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200 mt-2">
            <div
              className="h-full bg-[#1e3a8a] rounded-full transition-all duration-75"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* NAVBAR */}
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-18 sm:h-20 py-3 sm:py-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            {/* Logo TIM PTN di Navbar */}
            <div className="w-11 h-11 sm:w-12 sm:h-12 p-0.5 rounded-full bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
              <img
                src="/logo-tim-ptn.png"
                alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="text-left min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-base font-black tracking-tight text-[#1e3a8a] uppercase truncate">
                  SMA Muhammadiyah 18 Jakarta
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-mono text-[10px] font-bold shrink-0">
                  TIM PTN
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 font-medium truncate">
                Pusat Analisis &amp; Sistem Pemetaan Kelulusan PTN 2027
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              145 PTN Terverifikasi
            </span>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
        {/* HERO BANNER */}
        <section className="bg-gradient-to-br from-slate-900 via-[#1e3a8a] to-blue-950 rounded-3xl p-6 sm:p-10 lg:p-12 text-white shadow-xl relative overflow-hidden text-left border border-blue-900/40">
          <div className="absolute -top-10 -right-10 w-80 h-80 sm:w-96 sm:h-96 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-3xl relative z-10 space-y-4 sm:space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-blue-950 text-[11px] font-black uppercase tracking-wider shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Sistem Pemetaan Terpadu Angkatan 2027</span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.15]">
              Pilih Instrumen Jalur Masuk Perguruan Tinggi Anda
            </h1>
            <p className="text-slate-100/90 text-sm sm:text-base leading-relaxed max-w-2xl">
              Layanan konseling akademik dan bimbingan karir siswa SMA Muhammadiyah 18 Jakarta (<i>School of Champion</i>). Pilih salah satu modul analitik di bawah untuk melakukan simulasi, pelacakan kurva belajar, dan estimasi pemetaan peluang masuk PTN.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 md:hidden">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-emerald-200 font-mono text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                145 PTN Terverifikasi
              </span>
            </div>
          </div>
        </section>

        {/* 3 CARD PILIHAN JALUR UTAMA */}
        <section
          aria-label="Pilihan Modul Jalur Masuk PTN"
          className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 text-left"
        >
          {/* 1. KARTU SNBP */}
          <Link
            href="/snbp"
            className="group bg-white rounded-3xl border border-slate-200 hover:border-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 p-6 sm:p-7 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 uppercase tracking-wide">
                  Jalur Prestasi Rapor
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-2.5 group-hover:text-emerald-700 transition-colors">
                  Modul SNBP Multirumpun
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-2 leading-relaxed">
                  Simulasi pemetaan peluang internal <strong className="text-slate-800">70% dua mapel pendukung jurusan + 30% skor TKA (skala 200–800)</strong>, pemisahan Indeks Eligible semua mapel, serta analisis klaster keketatan prodi.
                </p>
              </div>

              <div className="space-y-2 pt-2 text-xs font-medium text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Mapel Pendukung Kepmendikdasmen 102/M/2025</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Indeks Eligible, Klaster Keketatan &amp; Tren Rapor</span>
                </div>
              </div>
            </div>

            <div className="mt-7 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>Buka Analisis SNBP</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* 2. KARTU SNBT */}
          <Link
            href="/snbt"
            className="group bg-white rounded-3xl border border-slate-200 hover:border-[#1e3a8a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] focus-visible:ring-offset-2 p-6 sm:p-7 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 border border-blue-200 text-[#1e3a8a] flex items-center justify-center group-hover:scale-105 group-hover:bg-[#1e3a8a] group-hover:text-white transition-all duration-300">
                <BookOpen className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-[#1e3a8a] uppercase tracking-wide">
                  Jalur Tes UTBK-SNBT
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-2.5 group-hover:text-[#1e3a8a] transition-colors">
                  Modul Multi-TO &amp; IRT SNBT
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-2 leading-relaxed">
                  Tracking komparasi progres 3 gelombang Try Out berkala, perhitungan <strong className="text-slate-800">Weighted Proyeksi Hari-H (50:30:20)</strong>, dan deteksi subtes penghambat (<i>bottleneck</i>).
                </p>
              </div>

              <div className="space-y-2 pt-2 text-xs font-medium text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Koneksi 145 PTN dari Database Terhimpun</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>Evaluasi Kurva Pertumbuhan (&Delta; Delta)</span>
                </div>
              </div>
            </div>

            <div className="mt-7 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#1e3a8a]">
              <span>Buka Analisis SNBT</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* 3. KARTU MANDIRI / DINAS */}
          <Link
            href="/mandiri"
            className="group bg-white rounded-3xl border border-slate-200 hover:border-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 p-6 sm:p-7 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center group-hover:scale-105 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-900 uppercase tracking-wide">
                  Kedinasan &amp; Jalur Mandiri
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-2.5 group-hover:text-indigo-700 transition-colors">
                  Modul Mandiri, Seni &amp; Dinas
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-2 leading-relaxed">
                  Kalkulator modal akademik jalur mandiri PTN, pembobotan <strong className="text-slate-800">Sertifikat Tahfidz Qur&apos;an (&ge; 3 Juz)</strong>, portofolio seni/olahraga, dan simulasi ikatan dinas (STAN/STIS).
                </p>
              </div>

              <div className="space-y-2 pt-2 text-xs font-medium text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Konversi Sertifikat Juara &amp; Portofolio</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Simulasi Mitigasi Seleksi Cadangan</span>
                </div>
              </div>
            </div>

            <div className="mt-7 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-700">
              <span>Buka Analisis Mandiri</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </section>

        {/* BANNER PANDUAN METODOLOGI */}
        <section
          aria-label="Panduan Ringkas Metodologi Pemetaan"
          className="mt-6 md:mt-8 bg-white border border-[#CBD5E1] rounded-xl px-6 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] flex flex-col md:flex-row md:items-center justify-between gap-4 text-left"
          style={{ borderLeft: "4px solid #1E4E8C" }}
        >
          <div className="flex items-start md:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EEF4FA] text-[#1E4E8C] flex items-center justify-center shrink-0">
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
            className="inline-flex items-center justify-center gap-2 bg-[#1E4E8C] hover:bg-[#163B6B] text-white text-[13px] font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>Buka Panduan Metodologi</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-7 mt-10 sm:mt-14 text-xs text-slate-600 font-medium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center sm:text-left">
            {/* Logo Sekolah & TIM PTN di Footer */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 p-0.5 rounded-full bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="Logo SMA Muhammadiyah 18 Jakarta"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="w-10 h-10 p-0.5 rounded-full bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
                <img
                  src="/logo-tim-ptn.png"
                  alt="Logo TIM PTN SMA Muhammadiyah 18 Jakarta"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
            </div>
            <div>
              <span className="font-bold text-slate-900 block">
                TIM PTN &bull; SMA Muhammadiyah 18 Jakarta
              </span>
              <span className="text-[11px] text-slate-600 block">
                Jl. Panjang No. 19, Cipulir, Kebayoran Lama, Jakarta Selatan
              </span>
            </div>
          </div>
          <p className="font-mono text-[11px] text-slate-500 text-center sm:text-right">
            &copy; 2026 TIM PTN SMAM 18 Jakarta &bull; School of Champion
          </p>
        </div>
      </footer>
    </div>
  );
}