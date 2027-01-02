// Kamus acuan umum mata pelajaran pendukung SNBP per program studi.
// Mengacu pada daftar umum Kemendikbudristek / SNPMB (Keputusan Menteri terkait
// mata pelajaran pendukung). Kebijakan tiap PTN/prodi dapat menyesuaikan,
// sehingga guru/konselor BK tetap dapat mengubah P1/P2 secara manual bila perlu.
//
// Seluruh string pada `rekomendasi` dan `opsiValid` wajib persis sama dengan
// opsi dropdown P1/P2 & Mapel Pilihan TKA pada modul /snbp.

export interface AcuanMapelProdi {
  matched: boolean;
  kelompok: string;
  rekomendasi: [string, string];
  opsiValid: string[];
}

interface AcuanRule {
  kelompok: string;
  keywords: readonly string[];
  rekomendasi: [string, string];
  opsiValid: readonly string[];
}

// Urutan kata kunci WAJIB dari paling spesifik ke paling umum agar tidak salah
// tangkap (contoh: "teknik kimia" sebelum "teknik", "informatika" / "teknik
// komputer" sebelum "teknik", "kedokteran" & "pendidikan <mapel>" sebelum
// "pendidikan" umum).
const ACUAN_RULES: readonly AcuanRule[] = [
  // 1. Pendidikan Dokter Spesifik (sebelum "pendidikan" dan "kedokteran")
  {
    kelompok: "Kedokteran & Kesehatan",
    keywords: [
      "pendidikan dokter gigi",
      "kedokteran gigi",
      "pendidikan dokter hewan",
      "kedokteran hewan",
      "pendidikan dokter",
      "kedokteran",
    ],
    rekomendasi: ["Biologi", "Kimia"],
    opsiValid: ["Biologi", "Kimia"],
  },

  // 2. Pendidikan <Mapel> Spesifik (sebelum "pendidikan" umum & nama mapel polos)
  {
    kelompok: "Pendidikan Matematika",
    keywords: ["pendidikan matematika"],
    rekomendasi: ["Matematika Tingkat Lanjut", "Matematika Umum"],
    opsiValid: [
      "Matematika Tingkat Lanjut",
      "Matematika Umum",
      "Fisika",
      "Sosiologi",
    ],
  },
  {
    kelompok: "Pendidikan Fisika",
    keywords: ["pendidikan fisika"],
    rekomendasi: ["Fisika", "Matematika Tingkat Lanjut"],
    opsiValid: ["Fisika", "Matematika Tingkat Lanjut", "Sosiologi"],
  },
  {
    kelompok: "Pendidikan Kimia",
    keywords: ["pendidikan kimia"],
    rekomendasi: ["Kimia", "Matematika Tingkat Lanjut"],
    opsiValid: ["Kimia", "Matematika Tingkat Lanjut", "Biologi", "Sosiologi"],
  },
  {
    kelompok: "Pendidikan Biologi",
    keywords: ["pendidikan biologi"],
    rekomendasi: ["Biologi", "Kimia"],
    opsiValid: ["Biologi", "Kimia", "Sosiologi"],
  },
  {
    kelompok: "Pendidikan Ekonomi / Akuntansi",
    keywords: [
      "pendidikan ekonomi",
      "pendidikan akuntansi",
      "pendidikan bisnis",
    ],
    rekomendasi: ["Ekonomi", "Matematika Umum"],
    opsiValid: ["Ekonomi", "Matematika Umum", "Sosiologi"],
  },
  {
    kelompok: "Pendidikan Sosiologi",
    keywords: ["pendidikan sosiologi"],
    rekomendasi: ["Sosiologi", "Sejarah"],
    opsiValid: ["Sosiologi", "Sejarah", "Pendidikan Pancasila / PKn"],
  },
  {
    kelompok: "Pendidikan Geografi",
    keywords: ["pendidikan geografi"],
    rekomendasi: ["Geografi", "Sosiologi"],
    opsiValid: ["Geografi", "Sosiologi", "Matematika Umum"],
  },
  {
    kelompok: "Pendidikan Sejarah",
    keywords: ["pendidikan sejarah"],
    rekomendasi: ["Sejarah", "Sosiologi"],
    opsiValid: ["Sejarah", "Sejarah Tingkat Lanjut", "Sosiologi"],
  },
  {
    kelompok: "Pendidikan Pancasila & Kewarganegaraan",
    keywords: [
      "pendidikan pancasila",
      "pendidikan kewarganegaraan",
      "\\bppkn\\b",
      "\\bpkn\\b",
    ],
    rekomendasi: ["Pendidikan Pancasila / PKn", "Sosiologi"],
    opsiValid: ["Pendidikan Pancasila / PKn", "Sosiologi", "Sejarah"],
  },
  {
    kelompok: "Pendidikan Bahasa Indonesia",
    keywords: [
      "pendidikan bahasa dan sastra indonesia",
      "pendidikan bahasa indonesia",
    ],
    rekomendasi: ["Bahasa Indonesia", "Sosiologi"],
    opsiValid: ["Bahasa Indonesia", "Sosiologi", "Sejarah"],
  },
  {
    kelompok: "Pendidikan Bahasa Inggris",
    keywords: [
      "pendidikan bahasa dan sastra inggris",
      "pendidikan bahasa inggris",
    ],
    rekomendasi: ["Bahasa Inggris", "Sosiologi"],
    opsiValid: ["Bahasa Inggris", "Sosiologi", "Bahasa Indonesia"],
  },
  {
    kelompok: "Pendidikan Jasmani & Keolahragaan",
    keywords: [
      "pendidikan jasmani",
      "pendidikan kepelatihan olahraga",
      "ilmu keolahragaan",
      "\\bpjkr\\b",
    ],
    // Catatan: jika opsi "PJOK" ditambahkan ke dropdown, dapat diprioritaskan di sini.
    rekomendasi: ["Biologi", "Sosiologi"],
    opsiValid: ["Biologi", "Sosiologi"],
  },
  {
    kelompok: "PGSD / PG-PAUD",
    keywords: [
      "pendidikan guru sekolah dasar",
      "pendidikan guru paud",
      "pendidikan anak usia dini",
      "\\bpgsd\\b",
      "pg-paud",
      "\\bpgpaud\\b",
    ],
    rekomendasi: ["Bahasa Indonesia", "Matematika Umum"],
    opsiValid: ["Bahasa Indonesia", "Matematika Umum", "Sosiologi"],
  },

  // 3. Teknik Khusus (sebelum "teknik" umum, "kimia", "biologi", "fisika")
  {
    kelompok: "Teknik Kimia & Pangan",
    keywords: [
      "teknik kimia",
      "teknik pangan",
      "teknologi pangan",
      "ilmu pangan",
      "\\bkimia\\b",
    ],
    rekomendasi: ["Kimia", "Matematika Tingkat Lanjut"],
    opsiValid: ["Kimia", "Matematika Tingkat Lanjut", "Fisika", "Biologi"],
  },
  {
    kelompok: "Teknik Lingkungan",
    keywords: ["teknik lingkungan", "rekayasa lingkungan"],
    rekomendasi: ["Fisika", "Kimia"],
    opsiValid: ["Fisika", "Kimia", "Biologi", "Matematika Tingkat Lanjut"],
  },
  {
    kelompok: "Teknik Biomedis",
    keywords: ["teknik biomedis", "teknik biomedik", "rekayasa biomedis"],
    rekomendasi: ["Fisika", "Biologi"],
    opsiValid: ["Fisika", "Biologi", "Matematika Tingkat Lanjut", "Kimia"],
  },
  {
    kelompok: "Informatika & Ilmu Komputer",
    keywords: [
      "teknik komputer",
      "teknik informatika",
      "rekayasa perangkat lunak",
      "rekayasa komputer",
      "ilmu komputer",
      "ilmu komputasi",
      "sistem informasi",
      "teknologi informasi",
      "sains data",
      "data science",
      "kecerdasan buatan",
      "keamanan siber",
      "cyber security",
      "informatika",
      "stei-k",
      "komputasi",
    ],
    // Catatan: jika opsi "Informatika" ditambahkan ke dropdown, dapat ditambahkan ke opsiValid.
    rekomendasi: ["Matematika Tingkat Lanjut", "Fisika"],
    opsiValid: ["Matematika Tingkat Lanjut", "Fisika"],
  },
  {
    kelompok: "Geofisika, Meteorologi & Astronomi",
    keywords: [
      "teknik geofisika",
      "geofisika",
      "meteorologi",
      "klimatologi",
      "astronomi",
    ],
    rekomendasi: ["Fisika", "Matematika Tingkat Lanjut"],
    opsiValid: ["Fisika", "Matematika Tingkat Lanjut"],
  },
  {
    kelompok: "Geografi & PWK",
    keywords: [
      "sains informasi geografi",
      "perencanaan wilayah",
      "\\bpwk\\b",
      "planologi",
      "\\bgeografi\\b",
    ],
    rekomendasi: ["Geografi", "Matematika Tingkat Lanjut"],
    opsiValid: [
      "Geografi",
      "Matematika Umum",
      "Matematika Tingkat Lanjut",
      "Fisika",
    ],
  },

  // 4. Kesehatan Masyarakat / K3 (sebelum "kesehatan" / "biologi")
  {
    kelompok: "Kesehatan Masyarakat & K3",
    keywords: [
      "kesehatan masyarakat",
      "kesehatan lingkungan",
      "keselamatan dan kesehatan kerja",
      "rekam medis",
      "promosi kesehatan",
      "epidemiologi",
      "teknologi laboratorium medis",
      "analis kesehatan",
      "fisioterapi",
      "\\bk3\\b",
    ],
    rekomendasi: ["Biologi", "Sosiologi"],
    opsiValid: ["Biologi", "Kimia", "Sosiologi", "Matematika Umum"],
  },

  // 5. Kedokteran Lainnya, Biologi, Bioteknologi & Peternakan
  {
    kelompok: "Kedokteran, Farmasi & Ilmu Hayati",
    keywords: [
      "teknologi bioproses",
      "teknik bioproses",
      "bioteknologi",
      "kebidanan",
      "keperawatan",
      "ilmu gizi",
      "\\bgizi\\b",
      "farmasi",
      "peternakan",
      "\\bbiologi\\b",
    ],
    rekomendasi: ["Biologi", "Kimia"],
    opsiValid: ["Biologi", "Kimia"],
  },

  // 6. Pertanian, Kehutanan, Perikanan & Kelautan
  {
    kelompok: "Agribisnis",
    keywords: ["agribisnis", "sosial ekonomi pertanian"],
    rekomendasi: ["Biologi", "Ekonomi"],
    opsiValid: ["Biologi", "Kimia", "Ekonomi"],
  },
  {
    kelompok: "Pertanian, Kehutanan & Kelautan",
    keywords: [
      "agroekoteknologi",
      "agroteknologi",
      "teknologi hasil pertanian",
      "teknologi hasil perikanan",
      "proteksi tanaman",
      "ilmu tanah",
      "pertanian",
      "agronomi",
      "kehutanan",
      "perikanan",
      "akuakultur",
      "ilmu kelautan",
      "kelautan",
    ],
    rekomendasi: ["Biologi", "Kimia"],
    opsiValid: ["Biologi", "Kimia"],
  },

  // 7. Matematika, Statistika & Aktuaria
  {
    kelompok: "Matematika, Statistika & Aktuaria",
    keywords: ["ilmu aktuaria", "aktuaria", "statistika", "matematika"],
    rekomendasi: ["Matematika Tingkat Lanjut", "Fisika"],
    opsiValid: [
      "Matematika Tingkat Lanjut",
      "Matematika Umum",
      "Fisika",
      "Ekonomi",
    ],
  },

  // 8. Teknik & Rekayasa Umum (termasuk Arsitektur & Fisika)
  {
    kelompok: "Teknik & Rekayasa",
    keywords: [
      "teknik mesin",
      "teknik elektro",
      "teknik sipil",
      "teknik industri",
      "teknik fisika",
      "teknik metalurgi",
      "metalurgi",
      "teknik material",
      "ilmu material",
      "aeronautika",
      "astronautika",
      "dirgantara",
      "teknik perkapalan",
      "perkapalan",
      "teknik geodesi",
      "geodesi",
      "geomatika",
      "instrumentasi",
      "teknik nuklir",
      "nuklir",
      "teknik perminyakan",
      "perminyakan",
      "teknik pertambangan",
      "pertambangan",
      "teknik geologi",
      "geologi",
      "teknik penerbangan",
      // Catatan: untuk Arsitektur / Desain Interior, "Seni Budaya" dapat ditambahkan jika tersedia di dropdown.
      "arsitektur",
      "desain interior",
      "rekayasa",
      "\\bfisika\\b",
      "teknik",
    ],
    rekomendasi: ["Fisika", "Matematika Tingkat Lanjut"],
    opsiValid: ["Fisika", "Matematika Tingkat Lanjut"],
  },

  // 9. Seni & Desain (sebelum "komunikasi" pada Sosial/Politik agar "Desain Komunikasi Visual" tepat)
  {
    kelompok: "Seni & Desain",
    keywords: [
      "desain komunikasi visual",
      "desain produk",
      "seni rupa",
      "seni murni",
      "\\bdkv\\b",
      "kriya",
      "film",
      "televisi",
      "musik",
      "\\btari\\b",
      "teater",
      "desain",
      "\\bseni\\b",
    ],
    // Catatan: jika opsi "Seni Budaya" ditambahkan ke dropdown, dapat diprioritaskan di sini.
    rekomendasi: ["Sosiologi", "Sejarah"],
    opsiValid: ["Sosiologi", "Sejarah", "Fisika"],
  },

  // 10. Psikologi
  {
    kelompok: "Psikologi",
    keywords: ["psikologi"],
    rekomendasi: ["Sosiologi", "Biologi"],
    opsiValid: ["Sosiologi", "Biologi", "Matematika Umum"],
  },

  // 11. Administrasi (sebelum "bisnis" pada Ekonomi & Bisnis agar "Administrasi Bisnis" tepat)
  {
    kelompok: "Sosial, Politik & Komunikasi",
    keywords: [
      "administrasi publik",
      "administrasi negara",
      "administrasi niaga",
      "administrasi bisnis",
      "administrasi fiskal",
    ],
    rekomendasi: ["Sosiologi", "Ekonomi"],
    opsiValid: [
      "Sosiologi",
      "Pendidikan Pancasila / PKn",
      "Sejarah",
      "Ekonomi",
      "Geografi",
    ],
  },

  // 12. Ekonomi, Akuntansi, Manajemen & Bisnis
  {
    kelompok: "Ekonomi & Bisnis",
    keywords: [
      "ekonomi islam",
      "ekonomi syariah",
      "akuntansi",
      "manajemen",
      "perbankan",
      "perpajakan",
      "keuangan",
      "ekonomi",
      "bisnis",
    ],
    rekomendasi: ["Ekonomi", "Matematika Umum"],
    opsiValid: ["Ekonomi", "Matematika Umum", "Matematika Tingkat Lanjut"],
  },

  // 13. Hukum
  {
    kelompok: "Hukum",
    keywords: ["ilmu hukum", "kenotariatan", "hukum"],
    rekomendasi: ["Sosiologi", "Pendidikan Pancasila / PKn"],
    opsiValid: ["Sosiologi", "Pendidikan Pancasila / PKn", "Sejarah"],
  },

  // 14. Sosial, Komunikasi, Politik & Antropologi
  {
    kelompok: "Sosial, Politik & Komunikasi",
    keywords: [
      "ilmu komunikasi",
      "hubungan internasional",
      "ilmu politik",
      "ilmu pemerintahan",
      "kesejahteraan sosial",
      "antropologi",
      "kriminologi",
      "sosiologi",
      "komunikasi",
    ],
    // Catatan: jika "Antropologi" ditambahkan ke dropdown, dapat ditambahkan ke opsiValid.
    rekomendasi: ["Sosiologi", "Ekonomi"],
    opsiValid: [
      "Sosiologi",
      "Pendidikan Pancasila / PKn",
      "Sejarah",
      "Ekonomi",
      "Geografi",
    ],
  },

  // 15. Sejarah, Arkeologi & Perpustakaan
  {
    kelompok: "Sejarah, Arkeologi & Perpustakaan",
    keywords: ["ilmu perpustakaan", "perpustakaan", "arkeologi", "sejarah"],
    rekomendasi: ["Sejarah", "Sosiologi"],
    opsiValid: ["Sejarah", "Sejarah Tingkat Lanjut", "Sosiologi"],
  },

  // 16. Sastra & Bahasa
  {
    kelompok: "Sastra & Bahasa Inggris",
    keywords: ["sastra inggris", "bahasa inggris", "linguistik inggris"],
    rekomendasi: ["Bahasa Inggris", "Sosiologi"],
    opsiValid: ["Bahasa Inggris", "Bahasa Indonesia", "Sosiologi", "Sejarah"],
  },
  {
    kelompok: "Sastra & Bahasa Indonesia",
    keywords: ["sastra indonesia", "bahasa indonesia", "linguistik indonesia"],
    rekomendasi: ["Bahasa Indonesia", "Sosiologi"],
    opsiValid: ["Bahasa Indonesia", "Sosiologi", "Sejarah"],
  },
  {
    kelompok: "Sastra & Bahasa Lainnya",
    keywords: [
      "bahasa arab",
      "bahasa jepang",
      "bahasa korea",
      "bahasa mandarin",
      "bahasa prancis",
      "bahasa jerman",
      "bahasa belanda",
      "bahasa rusia",
      "bahasa jawa",
      "bahasa sunda",
      "bahasa daerah",
      "sastra",
    ],
    rekomendasi: ["Bahasa Indonesia", "Sejarah"],
    opsiValid: ["Bahasa Indonesia", "Bahasa Inggris", "Sejarah", "Sosiologi"],
  },

  // 17. Pendidikan Umum (paling akhir setelah seluruh pendidikan spesifik)
  {
    kelompok: "Pendidikan Umum",
    keywords: ["pendidikan"],
    rekomendasi: ["Sosiologi", "Bahasa Indonesia"],
    opsiValid: ["Sosiologi", "Bahasa Indonesia", "Matematika Umum"],
  },
];

function matchKeyword(normalizedProdi: string, keyword: string): boolean {
  if (keyword.includes("\\b")) {
    return new RegExp(keyword, "i").test(normalizedProdi);
  }
  return normalizedProdi.includes(keyword);
}

export function cariAcuanMapelProdi(namaProdi: string): AcuanMapelProdi {
  const normalized = String(namaProdi || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (!normalized) {
    return {
      matched: false,
      kelompok: "Cek Manual",
      rekomendasi: ["", ""],
      opsiValid: [],
    };
  }

  for (const rule of ACUAN_RULES) {
    for (const kw of rule.keywords) {
      if (matchKeyword(normalized, kw)) {
        return {
          matched: true,
          kelompok: rule.kelompok,
          rekomendasi: [rule.rekomendasi[0], rule.rekomendasi[1]],
          opsiValid: [...rule.opsiValid],
        };
      }
    }
  }

  return {
    matched: false,
    kelompok: "Cek Manual",
    rekomendasi: ["", ""],
    opsiValid: [],
  };
}
