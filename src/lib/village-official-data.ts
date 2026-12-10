/**
 * Data resmi dari dokumen "Profil Desa Muncang Tahun 2026"
 * Pemerintah Desa Muncang, Kecamatan Sodonghilir, Kabupaten Tasikmalaya
 * Ditandatangani Kepala Desa Muncang, Drs. Heryanto — Muncang, 31 Desember 2025.
 */

export const OFFICIAL_GEO_META = {
  sourceLabel: "Profil Desa Muncang Tahun 2026 (Pemdes Muncang, 31 Des 2025)",
  coordinates: "108.064049 BT / -7.46365 LS",
  distanceDistrict: "±5 km (±0,15 jam ke ibu kota Kec. Sodonghilir)",
  totalAreaHa: "926,5 Ha",
  dryLandHa: "±662 Ha",
  riceFieldHa: "±264,5 Ha",
  roadSummary: "18 km (9 jalur utama)",
  householdsCount: 2002,
  familyMembersCount: 3885,
  borders: [
    { direction: "Sebelah Utara", neighbor: "Desa Luyubakti, Kecamatan Puspahiang" },
    {
      direction: "Sebelah Timur",
      neighbor: "Desa Leuwidulang & Desa Pakalongan, Kecamatan Sodonghilir",
    },
    {
      direction: "Sebelah Selatan",
      neighbor: "Desa Cipaingeun & Desa Raksajaya, Kecamatan Sodonghilir",
    },
    { direction: "Sebelah Barat", neighbor: "Desa Cikalong, Kecamatan Sodonghilir" },
  ],
  landUse: [
    { item: "Tanah Sawah", value: "264,5 Ha" },
    { item: "Tanah Darat / Pekarangan", value: "662 Ha" },
    { item: "Perumahan", value: "49,5 Ha" },
    { item: "Lain-lain", value: "152 Ha" },
    { item: "Jaringan Jalan", value: "18 km · 9 jalur" },
  ],
};

export interface KedusunanOfficialRow {
  no: number;
  name: string;
  shortName: string;
  rw: number;
  rt: number;
  kawil: string;
  areaKm2: string;
  elevationAvg: string;
  kampungs: string[];
}

export const OFFICIAL_KEDUSUNAN: KedusunanOfficialRow[] = [
  {
    no: 1,
    name: "Kedusunan Muncang",
    shortName: "Muncang",
    rw: 3,
    rt: 6,
    kawil: "Kusnadi",
    areaKm2: "1,50 km²",
    elevationAvg: "386 mdpl",
    kampungs: ["Kp. Muncang", "Kp. Cantayan", "Kp. Picungpugur", "Kp. Andir"],
  },
  {
    no: 2,
    name: "Kedusunan Cipende",
    shortName: "Cipende",
    rw: 3,
    rt: 6,
    kawil: "Davi Jangga Mario",
    areaKm2: "1,33 km²",
    elevationAvg: "528 mdpl",
    kampungs: [
      "Kp. Cipende",
      "Kp. Sudi",
      "Kp. Desakolot",
      "Kp. Bojongjaya",
      "Kp. Cipulus",
    ],
  },
  {
    no: 3,
    name: "Kedusunan Sindangjaya",
    shortName: "Sindangjaya",
    rw: 2,
    rt: 4,
    kawil: "Reni Lestari",
    areaKm2: "0,75 km²",
    elevationAvg: "445 mdpl",
    kampungs: ["Kp. Situanyar", "Kp. Cisindang"],
  },
  {
    no: 4,
    name: "Kedusunan Ciroyom",
    shortName: "Ciroyom",
    rw: 2,
    rt: 5,
    kawil: "Roby Nursyam P.",
    areaKm2: "1,93 km²",
    elevationAvg: "374 mdpl",
    kampungs: ["Kp. Ciroyom", "Kp. Kaduagung"],
  },
  {
    no: 5,
    name: "Kedusunan Parakantilu",
    shortName: "Parakantilu",
    rw: 2,
    rt: 3,
    kawil: "Pajar Aprian",
    areaKm2: "0,79 km²",
    elevationAvg: "317 mdpl",
    kampungs: ["Kp. Parakantilu"],
  },
  {
    no: 6,
    name: "Kedusunan Cininda",
    shortName: "Cininda",
    rw: 2,
    rt: 3,
    kawil: "Ateng",
    areaKm2: "0,75 km²",
    elevationAvg: "354 mdpl",
    kampungs: ["Kp. Cininda"],
  },
  {
    no: 7,
    name: "Kedusunan Cipicung",
    shortName: "Cipicung",
    rw: 1,
    rt: 3,
    kawil: "Wisnu Gunawan",
    areaKm2: "0,76 km²",
    elevationAvg: "414 mdpl",
    kampungs: ["Kp. Cipicung"],
  },
  {
    no: 8,
    name: "Kedusunan Nagrog",
    shortName: "Nagrog",
    rw: 2,
    rt: 3,
    kawil: "Doni",
    areaKm2: "0,41 km²",
    elevationAvg: "467 mdpl",
    kampungs: ["Kp. Nagrog"],
  },
  {
    no: 9,
    name: "Kedusunan Cihaseum",
    shortName: "Cihaseum",
    rw: 1,
    rt: 3,
    kawil: "Ayu Nurmalasari",
    areaKm2: "0,75 km²",
    elevationAvg: "329 mdpl",
    kampungs: ["Kp. Cihaseum"],
  },
];

export const OFFICIAL_BUMDES = {
  name: 'BUM Desa "Mekar Mandiri"',
  skNumber: "141/34/DS/SK/X/2024",
  period: "2024 – 2029",
  summary:
    "Badan Usaha Milik Desa yang didirikan dan dikelola Pemerintah Desa bersama masyarakat Desa Muncang untuk mengembangkan potensi ekonomi desa, mendukung kegiatan usaha warga, serta mendorong kemandirian dan Pendapatan Asli Desa.",
  units: [
    {
      title: "Penjualan ATK",
      description:
        "Menyediakan alat tulis dan perlengkapan kantor bagi masyarakat, lembaga pendidikan, pemerintah desa, dan kebutuhan administrasi lainnya.",
    },
    {
      title: "Penyewaan Alat Molen Cor",
      description:
        "Jasa sewa alat molen cor untuk mendukung pembangunan rumah warga, fasilitas umum, dan kebutuhan konstruksi di Desa Muncang dan sekitarnya.",
    },
    {
      title: "Pembesaran Ikan dan Sapi",
      description:
        "Pengembangan usaha perikanan dan peternakan berbasis potensi sumber daya lokal masyarakat desa.",
    },
    {
      title: "Penjualan Pupuk",
      description:
        "Penyediaan pupuk untuk memudahkan akses sarana produksi pertanian dan perkebunan warga Desa Muncang.",
    },
  ],
  board: [
    { role: "Penasehat", name: "Drs. Heryanto (Kepala Desa Muncang)" },
    { role: "Direktur", name: "Mulyadi" },
    { role: "Sekretaris", name: "Nelawati Agres" },
    { role: "Bendahara", name: "Dini Nurfatwa" },
    { role: "Kepala Unit Usaha 1", name: "I Dimas Yanuar Rachmatillah" },
    { role: "Kepala Unit Usaha 2", name: "Muhamad Yamin" },
    { role: "Pengawas", name: "Herlan" },
  ],
};

export const OFFICIAL_POTENTIALS = [
  {
    title: 'Sentra Kerajinan Alas Kaki & Sepatu "Zeintin"',
    sector: "Kerajinan & Wisata Edukasi",
    description:
      "Aset ekonomi unggulan Desa Muncang yang diarahkan menjadi pusat kerajinan alas kaki sekaligus wisata edukasi pembuatan sepatu—mulai dari pemilihan bahan, pola, pemotongan, perakitan hingga finishing—disertai penguatan kemasan dan pemasaran digital.",
  },
  {
    title: "Kesenian Tradisional: Lais, Gamelan & Pencak Silat",
    sector: "Budaya & Wisata Edukasi",
    description:
      "Kekayaan seni tradisional Desa Muncang yang berpotensi dikembangkan melalui sanggar seni, pertunjukan budaya, pelatihan singkat, dan festival desa agar tetap lestari sekaligus memberi nilai ekonomi bagi pelaku seni.",
  },
  {
    title: "Wisata Air & Alam: Sungai Cilongan & Curug Epot",
    sector: "Pariwisata Alam",
    description:
      "Destinasi wisata berbasis air dan alam pedesaan yang diarahkan dengan prinsip kelestarian lingkungan, jalur wisata, papan informasi, kuliner lokal, serta edukasi konservasi alam.",
  },
];

export const OFFICIAL_ECONOMIC_SECTORS = [
  { sector: "Peternakan", units: "–", workers: 156 },
  { sector: "Warung", units: "48 unit", workers: 88 },
  { sector: "Perkebunan Teh", units: "–", workers: 56 },
  { sector: "Buah-buahan (a.l. Manggis)", units: "–", workers: 37 },
  { sector: "Industri Meubelair", units: "6 unit", workers: 24 },
  { sector: "Pedagang Hasil Bumi", units: "–", workers: 23 },
  { sector: "Perikanan", units: "–", workers: 22 },
  { sector: "Jasa", units: "–", workers: 18 },
  { sector: "Pertambangan", units: "–", workers: 0 },
];

export const OFFICIAL_ROADS = [
  { route: "SMPN 2 – Citiwu", lengthM: 3650, construction: "Rabat beton" },
  { route: "Parakantilu – Manglid", lengthM: 3200, construction: "Aspal / batu" },
  { route: "Citiwu – Nagrog", lengthM: 2780, construction: "Aspal" },
  { route: "Cipeureu – Pasirsalam", lengthM: 2350, construction: "Aspal" },
  { route: "Nagrog – Cihaseum – Parakantilu", lengthM: 2350, construction: "Aspal" },
  { route: "Pasirsalam – Manglid – Pakalongan", lengthM: 2345, construction: "Rabat beton / aspal" },
  { route: "Cipende – Kaduagung", lengthM: 2235, construction: "Aspal" },
  { route: "Cininda – Cilangkap", lengthM: 1650, construction: "Rabat beton" },
  { route: "Cihaseum – Ciakar", lengthM: 1200, construction: "Aspal" },
  { route: "Rancabungur – Ciroyom", lengthM: 1100, construction: "Rabat beton / aspal" },
  { route: "Nagrog – Pencut", lengthM: 900, construction: "Aspal / batu" },
  { route: "Godang – Cipende", lengthM: 565, construction: "Aspal" },
];

export const OFFICIAL_BRIDGES = [
  { name: "Parakantilu Peuntas", lengthM: 66, construction: "Permanen" },
  { name: "Tonjong Parakantilu", lengthM: 24, construction: "Permanen" },
  { name: "Cipicung", lengthM: 14, construction: "Permanen" },
  { name: "Bebedahan Parakantilu", lengthM: 13, construction: "Permanen" },
  { name: "Cikuya Muncang", lengthM: 12, construction: "Permanen" },
  { name: "Cipager Cininda", lengthM: 12, construction: "Permanen" },
  { name: "Sawo Cisindang", lengthM: 9, construction: "Permanen" },
  { name: "Cihaseum", lengthM: 6, construction: "Permanen" },
  { name: "Karamat Ciroyom", lengthM: 5, construction: "Permanen" },
];

export const OFFICIAL_DAMS = [
  { name: "Batubelah", widthM: 15, construction: "Batu-batu" },
  { name: "Cipager", widthM: 14, construction: "Permanen" },
  { name: "Curug", widthM: 6, construction: "Permanen" },
  { name: "Ciruum", widthM: 6, construction: "Permanen" },
  { name: "Cipicung 2", widthM: 6, construction: "Permanen" },
  { name: "Subah", widthM: 5, construction: "Permanen" },
  { name: "Cikuya 1", widthM: 5, construction: "Permanen" },
  { name: "Cikuya 2", widthM: 5, construction: "Permanen" },
  { name: "Ciroyom", widthM: 5, construction: "Permanen" },
  { name: "Cipicung 1", widthM: 5, construction: "Permanen" },
  { name: "Jolok", widthM: 4, construction: "Permanen" },
  { name: "Cininda", widthM: 4, construction: "Permanen" },
  { name: "Curug Cikuya", widthM: 4, construction: "Permanen" },
];

export const DUSUN_SHORT_COLUMNS = [
  "Muncang",
  "Cipende",
  "Sindangjaya",
  "Ciroyom",
  "Parakantilu",
  "Cininda",
  "Cipicung",
  "Nagrog",
  "Cihaseum",
] as const;

export const OFFICIAL_EDUCATION_MATRIX: {
  level: string;
  counts: [number, number, number, number, number, number, number, number, number];
}[] = [
  { level: "PAUD / RA", counts: [0, 1, 1, 1, 1, 0, 0, 1, 0] },
  { level: "MDA / TKA", counts: [1, 0, 0, 0, 0, 1, 0, 0, 0] },
  { level: "SD / MI", counts: [1, 2, 0, 1, 0, 1, 0, 1, 0] },
  { level: "SLTP / MTs", counts: [0, 1, 0, 0, 0, 0, 0, 0, 0] },
  { level: "SMK", counts: [0, 0, 1, 0, 0, 0, 0, 0, 0] },
  { level: "SLTA / MA & PT", counts: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
];

export const OFFICIAL_HEALTH_MATRIX: {
  facility: string;
  counts: [number, number, number, number, number, number, number, number, number];
}[] = [
  { facility: "Posyandu", counts: [1, 1, 1, 1, 1, 1, 0, 1, 0] },
  { facility: "Puskesmas Pembantu (Pustu)", counts: [1, 0, 0, 0, 0, 0, 0, 0, 0] },
  { facility: "Bidan Desa", counts: [1, 0, 0, 0, 0, 0, 0, 0, 0] },
  { facility: "Paraji", counts: [1, 1, 1, 1, 1, 1, 0, 1, 0] },
];

export const OFFICIAL_PEMDES_STAFF: {
  no: number;
  name: string;
  gender: "L" | "P";
  role: string;
  group: "Pimpinan & Sekretariat" | "Kasi Pelaksana" | "Kepala Wilayah (Kawil)" | "Operator & Staf";
}[] = [
  { no: 1, name: "Drs. Heryanto", gender: "L", role: "Kepala Desa", group: "Pimpinan & Sekretariat" },
  { no: 2, name: "Cuncun Riswanto", gender: "L", role: "Sekretaris Desa", group: "Pimpinan & Sekretariat" },
  { no: 3, name: "Dini Agustina", gender: "P", role: "Kaur TU dan Umum", group: "Pimpinan & Sekretariat" },
  { no: 4, name: "Asep Kurniawan", gender: "L", role: "Kaur Keuangan", group: "Pimpinan & Sekretariat" },
  { no: 5, name: "Muhammad Iqbal Yasir", gender: "L", role: "Kaur Perencanaan", group: "Pimpinan & Sekretariat" },
  { no: 6, name: "Andri Andiansah", gender: "L", role: "Kasi Pemerintahan", group: "Kasi Pelaksana" },
  { no: 7, name: "Rinta Rikarda", gender: "L", role: "Kasi Kesejahteraan", group: "Kasi Pelaksana" },
  { no: 8, name: "Rani Handayani", gender: "P", role: "Kasi Pelayanan", group: "Kasi Pelaksana" },
  { no: 9, name: "Kusnadi", gender: "L", role: "Kawil Muncang", group: "Kepala Wilayah (Kawil)" },
  { no: 10, name: "Davi Jangga Mario", gender: "L", role: "Kawil Cipende", group: "Kepala Wilayah (Kawil)" },
  { no: 11, name: "Reni Lestari", gender: "P", role: "Kawil Sindangjaya", group: "Kepala Wilayah (Kawil)" },
  { no: 12, name: "Roby Nursyam P.", gender: "L", role: "Kawil Ciroyom", group: "Kepala Wilayah (Kawil)" },
  { no: 13, name: "Pajar Aprian", gender: "L", role: "Kawil Parakantilu", group: "Kepala Wilayah (Kawil)" },
  { no: 14, name: "Ateng", gender: "L", role: "Kawil Cininda", group: "Kepala Wilayah (Kawil)" },
  { no: 15, name: "Wisnu Gunawan", gender: "L", role: "Kawil Cipicung", group: "Kepala Wilayah (Kawil)" },
  { no: 16, name: "Doni", gender: "L", role: "Kawil Nagrog", group: "Kepala Wilayah (Kawil)" },
  { no: 17, name: "Ayu Nurmalasari", gender: "P", role: "Kawil Cihaseum", group: "Kepala Wilayah (Kawil)" },
  { no: 18, name: "Lia Nurlianti", gender: "P", role: "Operator Desa", group: "Operator & Staf" },
  { no: 19, name: "Wulan Sari", gender: "P", role: "Staf", group: "Operator & Staf" },
  { no: 20, name: "Sobihat", gender: "L", role: "Staf", group: "Operator & Staf" },
];

export const OFFICIAL_BPD_MEMBERS: {
  no: number;
  name: string;
  gender: "L" | "P";
  role: string;
}[] = [
  { no: 1, name: "Ade Hadiana, S.IP.", gender: "L", role: "Ketua" },
  { no: 2, name: "Dede Sutisna", gender: "L", role: "Wakil Ketua" },
  { no: 3, name: "Tantan Tajul Aripin", gender: "L", role: "Sekretaris" },
  { no: 4, name: "Nasrudin Latif, S.H.", gender: "L", role: "Anggota" },
  { no: 5, name: "Nana Supriatna", gender: "L", role: "Anggota" },
  { no: 6, name: "Hasan Maolana", gender: "L", role: "Anggota" },
  { no: 7, name: "Hasanudin", gender: "L", role: "Anggota" },
  { no: 8, name: "Tita Nurfarida", gender: "P", role: "Anggota" },
  { no: 9, name: "Riskawati", gender: "P", role: "Anggota" },
];

export const OFFICIAL_STRATEGY = {
  missions: [
    "Mengembangkan pertanian bidang agribisnis terutama produksi tanaman (padi, manggis, dan perkebunan).",
    "Membuka peningkatan pemasaran hasil produksi pertanian dan menjalin kerja sama dengan desa-desa tetangga terutama Kecamatan Puspahiang.",
    "Meningkatkan fasilitas dan sarana ekonomi masyarakat.",
    "Memfasilitasi segala kegiatan dalam upaya peningkatan kesehatan, pendidikan, ekonomi, dan ketenteraman masyarakat secara fisik material dan mental spiritual.",
  ],
  priorities: [
    "Pembinaan peningkatan kemampuan aparatur desa untuk berperan melayani masyarakat secara profesional.",
    "Optimalisasi infrastruktur desa.",
    "Pembangunan sarana dan prasarana pendukung pemasaran.",
    "Pembinaan generasi muda dengan kesiapan keterampilan untuk berdaya saing dalam pemasaran.",
    "Pemerataan sarana prasarana yang berkaitan dengan pemanfaatan hasil pembangunan nasional atau pemerintah dengan sarana pelengkap.",
  ],
};
