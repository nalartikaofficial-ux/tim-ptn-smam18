"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import ModuleHeader from "@/components/ModuleHeader";
import ArchiveButton from "@/components/ArchiveButton";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Info,
} from "lucide-react";

const clampNumber = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(val) ? val : min));

const INSTANSI_LIST = [
  {
    id: "PKN_STAN",
    nama: "PKN STAN (Kemenkeu)",
    jurusan: "D4 Akuntansi Sektor Publik",
    syaratTambahan: "Wajib Nilai UTBK TPS & Bahasa Inggris + Tes Kesehatan",
  },
  {
    id: "STIS",
    nama: "Politeknik Statistika STIS (BPS)",
    jurusan: "D4 Statistika Terapan",
    syaratTambahan: "Ujian Matematika Lanjutan Tahap 2 + Psikotes",
  },
  {
    id: "IPDN",
    nama: "IPDN (Kemendagri)",
    jurusan: "D4 Manajemen Keamanan & Keselamatan Publik",
    syaratTambahan:
      "Uji Kesamaptaan Jasmani & Pemeriksaan Kesehatan Bebas Tato/Tindik",
  },
  {
    id: "POLTEK_SSN",
    nama: "Poltek SSN (BSSN)",
    jurusan: "D4 Rekayasa Kriptografi",
    syaratTambahan: "Uji Potensi Akademik Matematika & Wawancara Khusus",
  },
  {
    id: "STIN",
    nama: "STIN (Badan Intelijen Negara)",
    jurusan: "S1 Intelijen Medik / Siber",
    syaratTambahan: "Tes Mental Ideologi, Psikologi Lanjutan & Kesamaptaan Ketat",
  },
];

export default function ModulMandiriPage() {
  const router = useRouter();

  // 1. STATE MODE JALUR (MANDIRI PTN vs KEDINASAN BKN)
  const [activeTab, setActiveTab] = useState<"PTN" | "KEDINASAN">("PTN");

  // 2. STATE IDENTITAS SISWA (BERSIH TANPA DATA DUMMY)
  const [namaSiswa, setNamaSiswa] = useState("");
  const [kelasSiswa, setKelasSiswa] = useState("");

  // ==========================================
  // PARAMETER MODE A: SELEKSI MANDIRI PTN
  // ==========================================
  const [modalAkademikPTN, setModalAkademikPTN] = useState<number | "">("");
  const [targetMandiri1, setTargetMandiri1] = useState("");
  const [targetMandiri2, setTargetMandiri2] = useState("");
  const [bobotPrestasi, setBobotPrestasi] = useState(0);
  const [bobotTahfidz, setBobotTahfidz] = useState(0);
  const [bobotPortofolio, setBobotPortofolio] = useState(0);

  // Engine Formula Mandiri PTN
  const ptnAnalytics = useMemo(() => {
    const numericAkademik =
      typeof modalAkademikPTN === "number" && Number.isFinite(modalAkademikPTN)
        ? clampNumber(modalAkademikPTN, 0, 100)
        : 0;
    // 70% Modal Akademik + Bonus Prestasi + Afirmasi Tahfidz + Portofolio Seni
    const baseScore = 0.7 * numericAkademik;
    const totalBonus = bobotPrestasi + bobotTahfidz + bobotPortofolio;
    const finalScore = Number((baseScore + totalBonus).toFixed(1));
    const peluangKelulusan =
      numericAkademik > 0
        ? Math.min(95, Math.max(15, Math.round(finalScore * 0.95)))
        : 0;

    return {
      baseScore: Number(baseScore.toFixed(1)),
      totalBonus,
      finalScore,
      peluangKelulusan,
    };
  }, [modalAkademikPTN, bobotPrestasi, bobotTahfidz, bobotPortofolio]);

  // ==========================================
  // PARAMETER MODE B: SEKOLAH KEDINASAN (BKN)
  // ==========================================
  const [targetInstansi, setTargetInstansi] = useState("PKN_STAN");
  const [skorTWK, setSkorTWK] = useState<number | "">(""); // Ambang batas: 65 (Maks: 150)
  const [skorTIU, setSkorTIU] = useState<number | "">(""); // Ambang batas: 80 (Maks: 175)
  const [skorTKP, setSkorTKP] = useState<number | "">(""); // Ambang batas: 166 (Maks: 225)
  const [nilaiRaporKedinasan, setNilaiRaporKedinasan] = useState<number | "">(
    ""
  );

  const activeInstansi =
    INSTANSI_LIST.find((i) => i.id === targetInstansi) || INSTANSI_LIST[0];

  // Engine Aturan Gugur Mutlak SKD BKN (KemenPAN-RB Resmi)
  const skdAnalytics = useMemo(() => {
    const numTWK =
      typeof skorTWK === "number" && Number.isFinite(skorTWK)
        ? clampNumber(skorTWK, 0, 150)
        : 0;
    const numTIU =
      typeof skorTIU === "number" && Number.isFinite(skorTIU)
        ? clampNumber(skorTIU, 0, 175)
        : 0;
    const numTKP =
      typeof skorTKP === "number" && Number.isFinite(skorTKP)
        ? clampNumber(skorTKP, 0, 225)
        : 0;

    const passTWK = numTWK >= 65;
    const passTIU = numTIU >= 80;
    const passTKP = numTKP >= 166;
    const totalSKD = numTWK + numTIU + numTKP;
    const passTotal = totalSKD >= 311;

    // Status: Lulus hanya jika SELURUH subtes memenuhi ambang batas & total >= 311
    const isLulusPassingGrade =
      totalSKD > 0 && passTWK && passTIU && passTKP && passTotal;

    let predikatKompetisi = "Tidak Memenuhi Ambang Batas (Gugur)";
    let peluangLolosTahap1 = 0;

    if (totalSKD === 0) {
      predikatKompetisi = "Belum Melakukan Simulasi SKD";
      peluangLolosTahap1 = 0;
    } else if (isLulusPassingGrade) {
      if (totalSKD >= 410) {
        predikatKompetisi = "Peringkat Puncak Aman (Sangat Kompetitif)";
        peluangLolosTahap1 = 88;
      } else if (totalSKD >= 370) {
        predikatKompetisi = "Zona Bersaing Kuat (Perlu Latihan Tambahan)";
        peluangLolosTahap1 = 70;
      } else {
        predikatKompetisi =
          "Lulus Ambang Batas (Rentan Tergeser Kuota 3x Formasi)";
        peluangLolosTahap1 = 45;
      }
    }

    return {
      totalSKD,
      passTWK,
      passTIU,
      passTKP,
      passTotal,
      isLulusPassingGrade,
      predikatKompetisi,
      peluangLolosTahap1,
    };
  }, [skorTWK, skorTIU, skorTKP]);

  // Tombol muat contoh data sesuai tab aktif
  const handleLoadContohData = () => {
    setNamaSiswa("FADHILLAH UMAR");
    setKelasSiswa("XII-1");
    if (activeTab === "PTN") {
      setTargetMandiri1("SIMAK UI - S1 Ilmu Komputer");
      setTargetMandiri2("UTUL / CBT UGM - S1 Statistika");
      setModalAkademikPTN(88.5);
      setBobotPrestasi(10);
      setBobotTahfidz(10);
      setBobotPortofolio(0);
    } else {
      setSkorTWK(85);
      setSkorTIU(110);
      setSkorTKP(175);
      setNilaiRaporKedinasan(89.0);
    }
  };

  // Reset form sesuai data bersih
  const handleResetForm = () => {
    setNamaSiswa("");
    setKelasSiswa("");
    setModalAkademikPTN("");
    setTargetMandiri1("");
    setTargetMandiri2("");
    setBobotPrestasi(0);
    setBobotTahfidz(0);
    setBobotPortofolio(0);
    setSkorTWK("");
    setSkorTIU("");
    setSkorTKP("");
    setNilaiRaporKedinasan("");
  };

  const buildArchivePayload = () => {
    const nama = namaSiswa.trim().toUpperCase();
    const kelas = kelasSiswa.trim().toUpperCase();
    const numAkademik =
      typeof modalAkademikPTN === "number" && Number.isFinite(modalAkademikPTN)
        ? clampNumber(modalAkademikPTN, 0, 100)
        : 0;
    const numTWK =
      typeof skorTWK === "number" && Number.isFinite(skorTWK)
        ? clampNumber(skorTWK, 0, 150)
        : 0;
    const numTIU =
      typeof skorTIU === "number" && Number.isFinite(skorTIU)
        ? clampNumber(skorTIU, 0, 175)
        : 0;
    const numTKP =
      typeof skorTKP === "number" && Number.isFinite(skorTKP)
        ? clampNumber(skorTKP, 0, 225)
        : 0;
    const numRaporDinas =
      typeof nilaiRaporKedinasan === "number" &&
      Number.isFinite(nilaiRaporKedinasan)
        ? clampNumber(nilaiRaporKedinasan, 0, 100)
        : 0;

    const statusPTN =
      ptnAnalytics.peluangKelulusan >= 65
        ? "Realistis"
        : ptnAnalytics.peluangKelulusan >= 45
        ? "Moderat"
        : ptnAnalytics.peluangKelulusan > 0
        ? "Sangat Ketat"
        : "-";

    const ringkasan =
      activeTab === "PTN"
        ? {
            nama,
            kelas: kelas || "-",
            mode: "Mandiri PTN",
            skorAkademik: numAkademik,
            bonus: `Prestasi +${bobotPrestasi}, Tahfidz +${bobotTahfidz}, Portofolio +${bobotPortofolio} (Total +${ptnAnalytics.totalBonus})`,
            target1: targetMandiri1.trim() || "-",
            peluang1: ptnAnalytics.peluangKelulusan,
            status1: statusPTN,
            target2: targetMandiri2.trim() || "-",
            peluang2: 0,
            status2: targetMandiri2.trim() ? "Cadangan" : "-",
            catatanBK: "-",
          }
        : {
            nama,
            kelas: kelas || "-",
            mode: "Sekolah Kedinasan (BKN)",
            skorAkademik: skdAnalytics.totalSKD,
            bonus: `TWK ${numTWK}, TIU ${numTIU}, TKP ${numTKP}${numRaporDinas > 0 ? `, Rapor ${numRaporDinas}` : ""}`,
            target1: `${activeInstansi.nama} - ${activeInstansi.jurusan}`,
            peluang1: skdAnalytics.peluangLolosTahap1,
            status1:
              skdAnalytics.totalSKD === 0
                ? "-"
                : skdAnalytics.isLulusPassingGrade
                ? "Memenuhi Ambang Batas"
                : "Belum Memenuhi Ambang Batas",
            target2: "-",
            peluang2: 0,
            status2: "-",
            catatanBK: "-",
          };

    const rawData = {
      activeTab,
      namaSiswa: nama,
      kelasSiswa: kelas,
      tanggal: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      modalAkademikPTN: numAkademik,
      targetMandiri1: targetMandiri1.trim(),
      targetMandiri2: targetMandiri2.trim(),
      bobotPrestasi,
      bobotTahfidz,
      bobotPortofolio,
      ptnAnalytics,
      activeInstansi,
      skorTWK: numTWK,
      skorTIU: numTIU,
      skorTKP: numTKP,
      nilaiRaporKedinasan: numRaporDinas,
      skdAnalytics,
    };

    return { ringkasan, rawData };
  };

  // 3. GENERATE RAPOR DOKUMEN CETAK
  const handleProceedToReport = () => {
    const payload = {
      activeTab,
      namaSiswa: namaSiswa.trim().toUpperCase(),
      kelasSiswa: kelasSiswa.trim().toUpperCase(),
      tanggal: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      // Data PTN
      modalAkademikPTN:
        typeof modalAkademikPTN === "number" &&
        Number.isFinite(modalAkademikPTN)
          ? clampNumber(modalAkademikPTN, 0, 100)
          : 0,
      targetMandiri1: targetMandiri1.trim(),
      targetMandiri2: targetMandiri2.trim(),
      bobotPrestasi,
      bobotTahfidz,
      bobotPortofolio,
      ptnAnalytics,
      // Data Kedinasan
      activeInstansi,
      skorTWK:
        typeof skorTWK === "number" && Number.isFinite(skorTWK)
          ? clampNumber(skorTWK, 0, 150)
          : 0,
      skorTIU:
        typeof skorTIU === "number" && Number.isFinite(skorTIU)
          ? clampNumber(skorTIU, 0, 175)
          : 0,
      skorTKP:
        typeof skorTKP === "number" && Number.isFinite(skorTKP)
          ? clampNumber(skorTKP, 0, 225)
          : 0,
      nilaiRaporKedinasan:
        typeof nilaiRaporKedinasan === "number" &&
        Number.isFinite(nilaiRaporKedinasan)
          ? clampNumber(nilaiRaporKedinasan, 0, 100)
          : 0,
      skdAnalytics,
    };
    localStorage.setItem("m18_mandiri_report_data", JSON.stringify(payload));
    router.push("/mandiri/report");
  };

  return (
    <div className="min-h-screen bg-[#E7EDF4] text-[#0B1F3A] font-sans pb-12">
      {/* FULL-WIDTH NAVBAR & HERO */}
      <ModuleHeader
        activeModule="mandiri"
        badge="JALUR 03 · SELEKSI MANDIRI & KEDINASAN"
        title="Evaluasi Mandiri PTN & Sekolah Kedinasan"
        subtitle="Evaluasi modal akademik, sertifikat prestasi, tahfidz, portofolio, dan simulasi kedinasan untuk jalur mandiri PTN."
        onReset={handleResetForm}
        onLoadSample={handleLoadContohData}
      />

      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-5 space-y-5">

        {/* KARTU 1: IDENTITAS SISWA & MODE SELEKSI */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                Identitas Siswa &amp; Mode Seleksi
              </h2>
            </div>

            {/* Segmented Toggle */}
            <div className="inline-flex items-center bg-[#F4F7FB] border border-slate-200 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("PTN")}
                className={`px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "PTN"
                    ? "bg-[#1E4E8C] text-white font-semibold shadow-2xs"
                    : "text-[#334155] hover:text-[#1E4E8C] font-medium"
                }`}
              >
                Seleksi Mandiri PTN
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("KEDINASAN")}
                className={`px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "KEDINASAN"
                    ? "bg-[#1E4E8C] text-white font-semibold shadow-2xs"
                    : "text-[#334155] hover:text-[#1E4E8C] font-medium"
                }`}
              >
                Sekolah Kedinasan (BKN)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                placeholder="Nama lengkap (otomatis huruf kapital)"
                value={namaSiswa}
                onChange={(e) => setNamaSiswa(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#0B1F3A] uppercase focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kelas / Rombel
              </label>
              <input
                type="text"
                placeholder="Contoh: XII-1"
                value={kelasSiswa}
                onChange={(e) => setKelasSiswa(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#0B1F3A] uppercase tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
              />
            </div>
          </div>
        </section>

        {/* ========================================= */}
        {/* MODE A: SELEKSI MANDIRI PTN               */}
        {/* ========================================= */}
        {activeTab === "PTN" && (
          <>
            {/* KARTU 2: TARGET KAMPUS MANDIRI (2 KOLOM SEJAJAR) */}
            <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
              <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-slate-100">
                <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                  Target Kampus Mandiri PTN
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
                  style={{ borderTopWidth: "3px", borderTopColor: "#1E4E8C" }}
                >
                  <label className="block text-[12.5px] font-semibold text-[#0B1F3A]">
                    Pilihan 1 (Prioritas Mandiri PTN)
                  </label>
                  <input
                    type="text"
                    value={targetMandiri1}
                    onChange={(e) => setTargetMandiri1(e.target.value)}
                    placeholder="Contoh: SIMAK UI - S1 Ilmu Komputer"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                  />
                </div>

                <div
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
                  style={{ borderTopWidth: "3px", borderTopColor: "#5B9BD5" }}
                >
                  <label className="block text-[12.5px] font-semibold text-[#0B1F3A]">
                    Pilihan 2 (Alternatif Cadangan)
                  </label>
                  <input
                    type="text"
                    value={targetMandiri2}
                    onChange={(e) => setTargetMandiri2(e.target.value)}
                    placeholder="Contoh: UTUL / CBT UGM - S1 Statistika"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                  />
                </div>
              </div>
            </section>

            {/* KARTU 3: MODAL AKADEMIK, PRESTASI & PORTOFOLIO */}
            <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left">
              <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-slate-100">
                <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                  Modal Akademik, Prestasi &amp; Portofolio
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Kiri: Modal Akademik */}
                <div
                  className="lg:col-span-5 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3 flex flex-col justify-between"
                  style={{ borderLeft: "3px solid #1E4E8C" }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[13px] font-semibold text-[#0B1F3A]">
                        Modal Nilai Akademik (0–100)
                      </label>
                      <span className="px-2 py-0.5 rounded bg-[#EEF4FA] text-[#1E4E8C] text-[11px] font-semibold shrink-0">
                        Bobot 70%
                      </span>
                    </div>
                    <p className="text-[12px] text-[#334155] leading-relaxed">
                      Rata-rata rapor semester 1–5 atau konversi persentase skor
                      try out UTBK siswa.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      placeholder="0.0"
                      value={modalAkademikPTN}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setModalAkademikPTN("");
                        } else {
                          setModalAkademikPTN(
                            clampNumber(Number(raw), 0, 100)
                          );
                        }
                      }}
                      className="w-36 text-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] font-bold text-[#1E4E8C] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                    />
                    <span className="text-[12px] text-[#334155] tabular-nums">
                      Kontribusi: {ptnAnalytics.baseScore} poin
                    </span>
                  </div>
                </div>

                {/* Kanan: Prestasi, Tahfidz, Portofolio */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div>
                    <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                      Sertifikat Juara Lomba (OSN / FLS2N / O2SN / Riset)
                    </label>
                    <select
                      value={bobotPrestasi}
                      onChange={(e) => setBobotPrestasi(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                    >
                      <option value={0}>
                        Tidak ada sertifikat juara (0 poin)
                      </option>
                      <option value={5}>
                        Juara 1–3 Tingkat Kota / Kabupaten (+5 poin)
                      </option>
                      <option value={10}>
                        Juara 1–3 Tingkat Provinsi (+10 poin)
                      </option>
                      <option value={15}>
                        Juara 1–3 Tingkat Nasional / Internasional (+15 poin)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                      Sertifikat Tahfidz Al-Qur&apos;an (Afirmasi Khusus PTN)
                    </label>
                    <select
                      value={bobotTahfidz}
                      onChange={(e) => setBobotTahfidz(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                    >
                      <option value={0}>
                        Belum ada sertifikat tahfidz (0 poin)
                      </option>
                      <option value={5}>
                        Hafalan 1 s.d. 2 Juz terverifikasi (+5 poin)
                      </option>
                      <option value={10}>
                        Hafalan 3 s.d. 5 Juz terverifikasi (+10 poin)
                      </option>
                      <option value={15}>
                        Hafalan 10 s.d. 30 Juz terverifikasi (+15 poin)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                      Portofolio Seni / Olahraga (Khusus FSRD / Penjas)
                    </label>
                    <select
                      value={bobotPortofolio}
                      onChange={(e) =>
                        setBobotPortofolio(Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-[#0B1F3A] focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                    >
                      <option value={0}>
                        Bukan jurusan seni / olahraga (0 poin)
                      </option>
                      <option value={10}>
                        Portofolio karya desain / seni rupa standar (+10 poin)
                      </option>
                      <option value={15}>
                        Portofolio karya seni / musik / kebugaran unggul (+15
                        poin)
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ========================================= */}
        {/* MODE B: SEKOLAH KEDINASAN (BKN)           */}
        {/* ========================================= */}
        {activeTab === "KEDINASAN" && (
          <>
            {/* KARTU 2: INSTANSI KEDINASAN TARGET */}
            <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                  Instansi Sekolah Kedinasan Target
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {INSTANSI_LIST.map((inst) => {
                  const isActive = targetInstansi === inst.id;
                  return (
                    <button
                      type="button"
                      key={inst.id}
                      onClick={() => setTargetInstansi(inst.id)}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#EEF4FA] border-[#1E4E8C] text-[#0B1F3A] ring-1 ring-[#1E4E8C]/30"
                          : "bg-white hover:bg-[#F8FAFC] border-slate-200 text-[#334155]"
                      }`}
                    >
                      <div
                        className={`text-[13px] font-semibold ${
                          isActive ? "text-[#1E4E8C]" : "text-[#0B1F3A]"
                        }`}
                      >
                        {inst.nama}
                      </div>
                      <div className="text-[11.5px] text-[#334155] mt-0.5">
                        {inst.jurusan}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[12.5px] text-[#334155] flex items-start gap-2.5"
                style={{ borderLeft: "3px solid #1E4E8C" }}
              >
                <Info className="w-4 h-4 text-[#1E4E8C] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B1F3A]">
                    Ketentuan Teknis {activeInstansi.nama}:
                  </strong>{" "}
                  {activeInstansi.syaratTambahan}.
                </span>
              </div>
            </section>

            {/* KARTU 3: SIMULASI NILAI SKD CAT BKN */}
            <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] text-left space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-[#0F294A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h2 className="text-[15px] font-semibold text-[#0B1F3A]">
                    Simulasi Nilai Try Out SKD CAT BKN (110 Soal)
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#1E4E8C] bg-[#EEF4FA] px-3 py-1 rounded-lg tabular-nums">
                  Total minimal lulus: 311 / 550
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* TWK */}
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center text-[12.5px]">
                    <span className="font-semibold text-[#0B1F3A]">
                      TWK (30 soal)
                    </span>
                    <span className="text-[11px] text-[#334155] tabular-nums">
                      Min. 65 / 150
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={150}
                    placeholder="0"
                    value={skorTWK}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setSkorTWK("");
                      } else {
                        setSkorTWK(clampNumber(Number(raw), 0, 150));
                      }
                    }}
                    className="w-full text-center rounded-lg border border-slate-300 bg-white py-2 text-[14px] font-bold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                  />
                  <div className="flex items-center justify-center gap-1 text-[11.5px]">
                    {skorTWK === "" ? (
                      <span className="text-[#334155]">Belum diisi</span>
                    ) : skdAnalytics.passTWK ? (
                      <span className="text-[#0F5132] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Memenuhi batas
                      </span>
                    ) : (
                      <span className="text-[#842029] font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Kurang (&lt; 65)
                      </span>
                    )}
                  </div>
                </div>

                {/* TIU */}
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center text-[12.5px]">
                    <span className="font-semibold text-[#0B1F3A]">
                      TIU (35 soal)
                    </span>
                    <span className="text-[11px] text-[#334155] tabular-nums">
                      Min. 80 / 175
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={175}
                    placeholder="0"
                    value={skorTIU}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setSkorTIU("");
                      } else {
                        setSkorTIU(clampNumber(Number(raw), 0, 175));
                      }
                    }}
                    className="w-full text-center rounded-lg border border-slate-300 bg-white py-2 text-[14px] font-bold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                  />
                  <div className="flex items-center justify-center gap-1 text-[11.5px]">
                    {skorTIU === "" ? (
                      <span className="text-[#334155]">Belum diisi</span>
                    ) : skdAnalytics.passTIU ? (
                      <span className="text-[#0F5132] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Memenuhi batas
                      </span>
                    ) : (
                      <span className="text-[#842029] font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Kurang (&lt; 80)
                      </span>
                    )}
                  </div>
                </div>

                {/* TKP */}
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center text-[12.5px]">
                    <span className="font-semibold text-[#0B1F3A]">
                      TKP (45 soal)
                    </span>
                    <span className="text-[11px] text-[#334155] tabular-nums">
                      Min. 166 / 225
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={225}
                    placeholder="0"
                    value={skorTKP}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        setSkorTKP("");
                      } else {
                        setSkorTKP(clampNumber(Number(raw), 0, 225));
                      }
                    }}
                    className="w-full text-center rounded-lg border border-slate-300 bg-white py-2 text-[14px] font-bold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15"
                  />
                  <div className="flex items-center justify-center gap-1 text-[11.5px]">
                    {skorTKP === "" ? (
                      <span className="text-[#334155]">Belum diisi</span>
                    ) : skdAnalytics.passTKP ? (
                      <span className="text-[#0F5132] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Memenuhi batas
                      </span>
                    ) : (
                      <span className="text-[#842029] font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Kurang (&lt; 166)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-[#334155]">
                    Rata-rata Nilai Rapor Pendukung (Opsional, 0–100)
                  </label>
                  <p className="text-[11.5px] text-[#334155]">
                    Data administrasi pendukung seleksi instansi kedinasan.
                  </p>
                </div>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  placeholder="0.0"
                  value={nilaiRaporKedinasan}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      setNilaiRaporKedinasan("");
                    } else {
                      setNilaiRaporKedinasan(
                        clampNumber(Number(raw), 0, 100)
                      );
                    }
                  }}
                  className="w-32 text-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] font-bold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1E4E8C] focus:ring-2 focus:ring-[#1E4E8C]/15 shrink-0"
                />
              </div>
            </section>
          </>
        )}

        {/* KARTU RINGKASAN & CTA BAWAH TERPADU */}
        <section className="bg-white border border-[#C2CEDD] rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(15,41,74,0.07)] space-y-4 text-left">
          {activeTab === "PTN" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #1E4E8C" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Modal Akademik (70%)
                </span>
                <p className="text-2xl font-bold tabular-nums text-[#0B1F3A] mt-0.5">
                  {ptnAnalytics.baseScore}
                </p>
                <span className="text-[11px] text-[#334155]">
                  Poin dasar dari nilai akademik
                </span>
              </div>

              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #5B9BD5" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Total Bonus Prestasi &amp; Tahfidz
                </span>
                <p className="text-2xl font-bold tabular-nums text-[#1E4E8C] mt-0.5">
                  +{ptnAnalytics.totalBonus}
                </p>
                <span className="text-[11px] text-[#334155] tabular-nums">
                  Skor akhir: {ptnAnalytics.finalScore} poin
                </span>
              </div>

              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #1E4E8C" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Estimasi Peluang Kelulusan
                </span>
                <p
                  className="text-2xl font-bold tabular-nums mt-0.5"
                  style={{
                    color:
                      ptnAnalytics.peluangKelulusan >= 65
                        ? "#0F5132"
                        : ptnAnalytics.peluangKelulusan >= 45
                        ? "#8A4B08"
                        : ptnAnalytics.peluangKelulusan > 0
                        ? "#842029"
                        : "#0F172A",
                  }}
                >
                  {ptnAnalytics.peluangKelulusan > 0
                    ? `${ptnAnalytics.peluangKelulusan}%`
                    : "-"}
                </p>
                <span className="text-[11px] text-[#334155]">
                  {ptnAnalytics.peluangKelulusan >= 65
                    ? "Realistis"
                    : ptnAnalytics.peluangKelulusan >= 45
                    ? "Moderat"
                    : ptnAnalytics.peluangKelulusan > 0
                    ? "Sangat Ketat"
                    : "Isi modal akademik terlebih dahulu"}
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #1E4E8C" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Total Skor SKD
                </span>
                <p className="text-2xl font-bold tabular-nums text-[#0B1F3A] mt-0.5">
                  {skdAnalytics.totalSKD} / 550
                </p>
                <span className="text-[11px] text-[#334155]">
                  Batas minimum total 311
                </span>
              </div>

              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #5B9BD5" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Status Ambang Batas
                </span>
                <p
                  className="text-base font-bold mt-1.5 leading-snug"
                  style={{
                    color:
                      skdAnalytics.totalSKD === 0
                        ? "#0F172A"
                        : skdAnalytics.isLulusPassingGrade
                        ? "#0F5132"
                        : "#842029",
                  }}
                >
                  {skdAnalytics.totalSKD === 0
                    ? "Belum simulasi"
                    : skdAnalytics.isLulusPassingGrade
                    ? "Memenuhi ambang batas"
                    : "Belum memenuhi batas"}
                </p>
                <span className="text-[11px] text-[#334155] block mt-0.5 truncate">
                  {skdAnalytics.predikatKompetisi}
                </span>
              </div>

              <div
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3"
                style={{ borderLeft: "3px solid #1E4E8C" }}
              >
                <span className="text-[12px] font-medium text-[#334155] block">
                  Estimasi Peluang Tahap 1
                </span>
                <p
                  className="text-2xl font-bold tabular-nums mt-0.5"
                  style={{
                    color:
                      skdAnalytics.totalSKD === 0
                        ? "#0F172A"
                        : skdAnalytics.isLulusPassingGrade
                        ? "#0F5132"
                        : "#842029",
                  }}
                >
                  {skdAnalytics.totalSKD > 0
                    ? `${skdAnalytics.peluangLolosTahap1}%`
                    : "-"}
                </p>
                <span className="text-[11px] text-[#334155]">
                  {activeInstansi.nama}
                </span>
              </div>
            </div>
          )}

          <ArchiveButton
            jalur="Mandiri"
            buildPayload={buildArchivePayload}
            trailingAction={
              <button
                type="button"
                onClick={handleProceedToReport}
                className="w-full py-3 px-5 bg-[#0F294A] hover:bg-[#1E4E8C] text-white text-[13.5px] font-semibold rounded-lg transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Buka Laporan Pemetaan Mandiri (1 Hal. A4)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            }
          />
        </section>

        <p className="text-[11.5px] text-[#334155] text-center">
          Estimasi pemetaan internal TIM-PTN SMA Muhammadiyah 18 Jakarta, bukan
          rumus resmi SNPMB/PTN maupun jaminan kelulusan.
        </p>
      </main>
    </div>
  );
}
