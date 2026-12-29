// ============================================================
// Data Terverifikasi & Helper Penyimpanan — Desa Panancangan
// Kecamatan Cibadak, Kabupaten Lebak, Provinsi Banten
// ============================================================
// Sumber data publik terverifikasi:
// - Wikipedia / Kemendagri / SatuPeta / Kemendikdasmen (SDN 1 Panancangan)
// Data yang belum terkonfirmasi secara terbuka diberi label jelas
// agar dapat diperbarui langsung oleh perangkat desa / tim KKM.

const STORAGE_KEYS = {
  NEWS: "panancangan_news_v3",
  UMKM: "panancangan_umkm_v2",
  INFO: "panancangan_info_v1",
  STRUKTUR: "panancangan_struktur_v1",
  AUTH: "panancangan_admin_auth_v1",
  MESSAGES: "panancangan_messages_v1",
  ASPIRASI: "panancangan_aspirasi_v1",
  SURAT: "panancangan_surat_v1",
};

const VILLAGE_INFO = {
  name: "Desa Panancangan",
  district: "Kecamatan Cibadak",
  regency: "Kabupaten Lebak",
  province: "Banten",
  kemendagriCode: "36.02.18.2003",
  postalCode: "42357",
  coordinates: "6°18′51″S, 106°14′46″E (-6.3142, 106.2461)",
  mapEmbedUrl: "https://www.google.com/maps?q=-6.3142,106.2461&z=15&output=embed",
  mapLinkUrl: "https://www.google.com/maps?q=-6.3142,106.2461",
  knownKampung: [
    "Kp. Panancangan",
    "Kp. Talun",
    "Kp. Galih Nangtung",
    "Kp. Ciparay",
  ],
  populationNote: {
    total: "±3.838 Jiwa",
    male: "2.069 Jiwa",
    female: "1.769 Jiwa",
    status: "Data arsip monografi publik — perlu verifikasi ulang ke Dukcapil/Kantor Desa terbaru",
  },
  facilities: [
    {
      name: "SDN 1 Panancangan",
      type: "Pendidikan (Negeri)",
      detail: "NPSN: 20601594 • Akreditasi B • Jl. AMD XVIII, Kp. Talun, Desa Panancangan, Kec. Cibadak, Kab. Lebak 42357",
    },
    {
      name: "Puskesmas Cibadak",
      type: "Kesehatan",
      detail: "Fasilitas kesehatan induk di wilayah Kecamatan Cibadak yang berlokasi di Desa Panancangan, didukung layanan Posyandu.",
    },
    {
      name: "Kantor Desa Panancangan",
      type: "Pemerintahan",
      detail: "Pusat layanan administrasi masyarakat (surat pengantar, kependudukan, koordinasi RT/RW & BPD).",
    },
  ],
  whatsappAdmin: "6281200000000",
  emailAdmin: "panancanganofficial@gmail.com",
  serviceHours: "Senin–Jumat, 08.00–15.00 WIB (Konfirmasi jam resmi di kantor desa)",
  adminDemoPassword: "panancangan2026",
};

const DEFAULT_CONFIG = {
  villageName: VILLAGE_INFO.name,
  regency: `${VILLAGE_INFO.district}, ${VILLAGE_INFO.regency}`,
  whatsappAdmin: VILLAGE_INFO.whatsappAdmin,
  adminDemoPassword: VILLAGE_INFO.adminDemoPassword,
};

const DEFAULT_NEWS = [
  {
    id: "news-1",
    category: "KKM 2026",
    date: "2026-12-24",
    title: "Sosialisasi Pemasaran Digital untuk Petani Jamur",
    excerpt:
      "Mahasiswa KKM mendampingi pelaku UMKM jamur membuat foto produk yang menarik dan katalog pemesanan langsung via WhatsApp.",
    content:
      "Dalam rangka mendukung perkembangan ekonomi warga Desa Panancangan, Kecamatan Cibadak, kelompok KKM 2026 mengadakan kegiatan sosialisasi pemasaran digital bersama para pelaku usaha budidaya dan olahan jamur.\n\nMateri yang dibahas meliputi cara memotret produk menggunakan kamera HP dengan pencahayaan alami, menulis deskripsi produk yang menarik, serta memanfaatkan katalog WhatsApp Business agar pembeli luar desa dapat memesan dengan mudah.\n\nDiharapkan langkah sederhana ini membantu meningkatkan jangkauan pemasaran UMKM Jamur Desa Panancangan tanpa biaya tambahan.",
    imageUrl: "assets/berita-digital.jpg",
  },
  {
    id: "news-2",
    category: "Pemerintahan",
    date: "2026-12-19",
    title: "Kerja Bakti Bersama Bersihkan Saluran Air Warga",
    excerpt:
      "Warga antusias bergotong royong menjaga kebersihan lingkungan dan kelancaran saluran air menjelang puncak musim hujan.",
    content:
      "Sejak pagi pukul 07.00 WIB, warga bersama perangkat Desa Panancangan turun langsung membersihkan saluran air dan bahu jalan lingkungan di sekitar kampung.\n\nKegiatan kerja bakti rutin ini bertujuan mencegah genangan air saat hujan deras serta menjaga kenyamanan dan kebersihan area permukiman warga.",
    imageUrl: "assets/berita-kerjabakti.jpg",
  },
  {
    id: "news-3",
    category: "Pengumuman",
    date: "2026-12-12",
    title: "Jadwal Pelayanan Posyandu Bulan Desember",
    excerpt:
      "Pelayanan kesehatan balita, ibu hamil, dan lansia dilaksanakan di wilayah desa mulai pukul 08.30 WIB hingga selesai.",
    content:
      "Diberitahukan kepada seluruh warga Desa Panancangan bahwa kegiatan Posyandu rutin bulan Desember dilaksanakan mulai pukul 08.30 WIB.\n\nMohon membawa buku KIA / KMS bagi orang tua balita dan menjaga ketertiban antrean selama pemeriksaan berlangsung. Informasi lanjutan dapat dikoordinasikan bersama kader Posyandu dan Puskesmas Cibadak.",
    imageUrl: "assets/berita-posyandu.jpg",
  },
  {
    id: "news-4",
    category: "UMKM",
    date: "2026-12-05",
    title: "Pendampingan Pengemasan Keripik Jamur Crispy",
    excerpt:
      "Pelatihan sederhana tentang kemasan kedap udara dan label produk agar olahan jamur warga lebih tahan lama dan siap jual.",
    content:
      "Salah satu tantangan produk olahan jamur rumahan adalah daya tahan kerenyahan setelah digoreng. Bersama warga pelaku UMKM, tim KKM mencoba beberapa teknik pengemasan rapat serta desain stiker label sederhana.\n\nDengan kemasan yang rapi dan pencantuman nomor WhatsApp pemesanan, produk olahan jamur Desa Panancangan diharapkan lebih siap masuk ke pasar lokal Kecamatan Cibadak dan Kabupaten Lebak.",
    imageUrl: "assets/berita-digital.jpg",
  },
];

const DEFAULT_UMKM = [
  {
    id: "umkm-1",
    category: "Panen Segar",
    name: "Jamur Tiram Segar 500g",
    price: 15000,
    unit: "",
    desc: "Dipanen langsung setiap pagi dari kumbung warga. Bersih, segar, cocok untuk tumis, sup, atau jamur krispi rumahan.",
    whatsapp: "62895330283972",
    imageUrl: "",
  },
  {
    id: "umkm-2",
    category: "Olahan Renyah",
    name: "Keripik Jamur Crispy",
    price: 12000,
    unit: "",
    desc: "Camilan renyah dari jamur tiram pilihan dengan varian rasa original, balado, dan keju. Tanpa pengawet tambahan.",
    whatsapp: "62895330283972",
    imageUrl: "",
  },
  {
    id: "umkm-3",
    category: "Budidaya",
    name: "Baglog Jamur Siap Tanam",
    price: 3500,
    unit: "/ pcs",
    desc: "Media tanam jamur tiram kualitas bagus untuk pemula maupun pelaku usaha budidaya rumahan di Lebak dan sekitarnya.",
    whatsapp: "62895330283972",
    imageUrl: "",
  },
  {
    id: "umkm-4",
    category: "Olahan Siap Saji",
    name: "Sate Jamur Tiram Bumbu Kacang",
    price: 15000,
    unit: "/ porsi",
    desc: "Olahan sate jamur tiram gurih dengan bumbu kacang rumahan. Tersedia sistem pre-order (PO) untuk acara warga & pesanan harian.",
    whatsapp: "62895330283972",
    imageUrl: "",
  },
];

// ============================================================
// Konfigurasi Google Sheets (Rp0 — Publish to Web format CSV)
// ============================================================
// Setelah Google Form + Google Sheets selesai dibuat, tempel
// link CSV publik dari menu File -> Share -> Publish to web -> CSV.
// Biarkan kosong ("") selama masih pakai data dummy lokal.
const GOOGLE_SHEETS_CONFIG = {
  newsCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7um10t2gkWlAGn7TN-8qsP-T5FrAcdLvT95o4iwSjX2yGzt2Qc4ddfdiWF6PUEeUMgfRp8Jhzhc5S/pub?gid=1226256043&single=true&output=csv",
  umkmCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7um10t2gkWlAGn7TN-8qsP-T5FrAcdLvT95o4iwSjX2yGzt2Qc4ddfdiWF6PUEeUMgfRp8Jhzhc5S/pub?gid=1397255630&single=true&output=csv",
  infoCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7um10t2gkWlAGn7TN-8qsP-T5FrAcdLvT95o4iwSjX2yGzt2Qc4ddfdiWF6PUEeUMgfRp8Jhzhc5S/pub?gid=989260777&single=true&output=csv",
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbzvvbL2TJ13VOJEWgmB-vgR_8NK96E1gCsoV0iu59yxB17-4D5jYToAvwJZQR66BDS6/exec",
};

const DEFAULT_STRUKTUR = [
  { id: "st-1", level: 1, role: "Kepala Desa", name: "Kepala Desa Panancangan", sub: "Pimpinan Penyelenggaraan Pemerintahan Desa", photo: "", showPhoto: true },
  { id: "st-2", level: 2, role: "Sekretaris Desa", name: "Sekretariat Desa", sub: "Koordinator Pelaksanaan Tugas Perangkat", photo: "", showPhoto: true },
  { id: "st-3", level: 2, role: "Mitra Desa", name: "Ketua BPD", sub: "Badan Permusyawaratan Desa", photo: "", showPhoto: true },
  { id: "st-4", level: 3, role: "Kaur TU & Umum", name: "Kepala Urusan Umum", sub: "Administrasi & Ketatausahaan", photo: "", showPhoto: false },
  { id: "st-5", level: 3, role: "Kaur Keuangan", name: "Kepala Urusan Keuangan", sub: "Pengelolaan Anggaran Desa", photo: "", showPhoto: false },
  { id: "st-6", level: 3, role: "Kaur Perencanaan", name: "Kepala Urusan Perencanaan", sub: "Program & Pembangunan Desa", photo: "", showPhoto: false },
  { id: "st-7", level: 4, role: "Kasi Pemerintahan", name: "Seksi Pemerintahan", sub: "Kependudukan & Ketertiban", photo: "", showPhoto: false },
  { id: "st-8", level: 4, role: "Kasi Kesejahteraan", name: "Seksi Kesejahteraan", sub: "Pemberdayaan & Sosial", photo: "", showPhoto: false },
  { id: "st-9", level: 4, role: "Kasi Pelayanan", name: "Seksi Pelayanan", sub: "Layanan Surat & Masyarakat", photo: "", showPhoto: false },
  { id: "st-10", level: 4, role: "Kewilayahan", name: "Kepala Dusun & RT/RW", sub: "Kp. Panancangan, Talun, Galih Nangtung, Ciparay", photo: "", showPhoto: false },
];

function convertDriveImageUrl(rawUrl) {
  const url = String(rawUrl || "").trim();
  if (!url) return "";

  // Match /file/d/FILE_ID/...
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1000`;
  }

  // Match ?id=FILE_ID (format otomatis dari Google Form File Upload)
  const idMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1000`;
  }

  return url;
}

// Parser CSV RFC-4180 (aman untuk koma & baris baru di dalam tanda kutip)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n") {
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().trim());

  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] !== undefined ? cols[idx] : "";
    });
    return obj;
  });
}

function pickField(row, keys) {
  for (const k of keys) {
    for (const col of Object.keys(row)) {
      if (col.includes(k) && String(row[col]).trim() !== "") {
        return String(row[col]).trim();
      }
    }
  }
  return "";
}

function normalizeDateInput(raw) {
  const s = String(raw || "").trim();
  if (!s) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // Handle Google Form timestamp like "26/12/2026 11:30:00" or "12/26/2026"
  const parts = s.split(" ")[0].split(/[\/\-]/);
  if (parts.length === 3) {
    const [a, b, c] = parts.map((p) => p.padStart(2, "0"));
    if (c.length === 4) {
      // Assume DD/MM/YYYY if first part > 12, else DD/MM/YYYY (Indonesian locale default)
      const day = Number(a) > 12 ? a : a;
      const month = Number(a) > 12 ? b : b;
      return `${c}-${month}-${day}`;
    }
  }
  return s;
}

async function fetchRemoteNews() {
  if (!GOOGLE_SHEETS_CONFIG.newsCsvUrl) return null;
  const sep = GOOGLE_SHEETS_CONFIG.newsCsvUrl.includes("?") ? "&" : "?";
  const url = `${GOOGLE_SHEETS_CONFIG.newsCsvUrl}${sep}_t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal mengambil CSV Berita");
  const csvText = await res.text();
  const rows = parseCSV(csvText);

  // Jika ada kolom "Status" di Google Sheets, aktifkan mode moderasi otomatis:
  // hanya tampilkan berita dengan status Terbit / Publish / Approved / Disetujui / OK / Ya.
  const hasStatusCol =
    rows.length > 0 && Object.keys(rows[0]).some((col) => col.includes("status"));
  const allowedStatuses = ["terbit", "publish", "published", "approved", "disetujui", "ok", "ya"];

  return rows
    .filter((r) => {
      if (!hasStatusCol) return true;
      const st = pickField(r, ["status"]).toLowerCase();
      return allowedStatuses.includes(st);
    })
    .map((r, i) => {
      const title = pickField(r, ["judul", "title"]);
      const content = pickField(r, ["isi", "content", "berita"]);
      const excerpt = pickField(r, ["ringkasan", "excerpt"]) || content.slice(0, 140);
      return {
        id: `sheet-news-${i}`,
        title,
        category: pickField(r, ["kategori", "category"]) || "Informasi",
        date: normalizeDateInput(pickField(r, ["tanggal", "date", "timestamp"])),
        excerpt,
        content: content || excerpt,
        imageUrl: convertDriveImageUrl(pickField(r, ["gambar", "foto", "image", "link foto"])),
      };
    })
    .filter((item) => item.title);
}

async function fetchRemoteUmkm() {
  if (!GOOGLE_SHEETS_CONFIG.umkmCsvUrl) return null;
  const sep = GOOGLE_SHEETS_CONFIG.umkmCsvUrl.includes("?") ? "&" : "?";
  const url = `${GOOGLE_SHEETS_CONFIG.umkmCsvUrl}${sep}_t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal mengambil CSV UMKM");
  const csvText = await res.text();
  const rows = parseCSV(csvText);
  return rows
    .map((r, i) => {
      const name = pickField(r, ["nama", "produk", "name"]);
      const rawPrice = pickField(r, ["harga", "price"]).replace(/[^\d]/g, "");
      return {
        id: `sheet-umkm-${i}`,
        name,
        category: pickField(r, ["kategori", "category"]) || "UMKM Desa",
        price: Number(rawPrice || 0),
        unit: pickField(r, ["satuan", "unit"]),
        desc: pickField(r, ["deskripsi", "desc", "keterangan"]),
        whatsapp: pickField(r, ["whatsapp", "wa", "hp", "telepon"]),
        imageUrl: convertDriveImageUrl(pickField(r, ["gambar", "foto", "image", "link foto"])),
      };
    })
    .filter((item) => item.name);
}

function getStrukturList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STRUKTUR);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.STRUKTUR, JSON.stringify(DEFAULT_STRUKTUR));
      return DEFAULT_STRUKTUR.map((x) => ({ ...x }));
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_STRUKTUR.map((x) => ({ ...x }));
  } catch {
    return DEFAULT_STRUKTUR.map((x) => ({ ...x }));
  }
}

function saveStrukturList(list) {
  localStorage.setItem(STORAGE_KEYS.STRUKTUR, JSON.stringify(list || []));
}

async function fetchRemoteAllFromScript() {
  if (!GOOGLE_SHEETS_CONFIG.appsScriptUrl) return null;
  const url = `${GOOGLE_SHEETS_CONFIG.appsScriptUrl}?action=getAll&_t=${Date.now()}`;
  const res = await fetch(url, { credentials: "omit" });
  if (!res.ok) return null;
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("json")) return null;
  const data = await res.json();
  return data && data.ok ? data : null;
}

async function postToAppsScript(payload) {
  if (!GOOGLE_SHEETS_CONFIG.appsScriptUrl) {
    return { ok: false, error: "URL Apps Script belum diatur." };
  }
  const res = await fetch(GOOGLE_SHEETS_CONFIG.appsScriptUrl, {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { ok: res.ok, raw: text };
  }
}

function getInfoMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INFO);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveInfoMap(map) {
  localStorage.setItem(STORAGE_KEYS.INFO, JSON.stringify(map || {}));
}

async function fetchRemoteInfo() {
  if (!GOOGLE_SHEETS_CONFIG.infoCsvUrl) return null;
  const sep = GOOGLE_SHEETS_CONFIG.infoCsvUrl.includes("?") ? "&" : "?";
  const url = `${GOOGLE_SHEETS_CONFIG.infoCsvUrl}${sep}_t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal mengambil CSV InfoDesa");
  const csvText = await res.text();
  const rows = parseCSV(csvText);
  const map = {};
  rows.forEach((r) => {
    const key = pickField(r, ["kode", "kunci", "bagian", "key"]).toLowerCase().trim();
    const val = pickField(r, ["isi", "nilai", "value"]);
    if (key && val) {
      map[key] = val;
    }
  });
  return map;
}

function getNewsList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NEWS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.NEWS, JSON.stringify(DEFAULT_NEWS));
      return [...DEFAULT_NEWS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_NEWS];
  } catch {
    return [...DEFAULT_NEWS];
  }
}

function saveNewsList(list) {
  localStorage.setItem(STORAGE_KEYS.NEWS, JSON.stringify(list));
}

function getUmkmList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UMKM);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.UMKM, JSON.stringify(DEFAULT_UMKM));
      return [...DEFAULT_UMKM];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_UMKM];
  } catch {
    return [...DEFAULT_UMKM];
  }
}

function saveUmkmList(list) {
  localStorage.setItem(STORAGE_KEYS.UMKM, JSON.stringify(list));
}

function getMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MESSAGES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMessages(list) {
  localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(list));
}

function getAspirasiList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ASPIRASI);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAspirasiList(list) {
  localStorage.setItem(STORAGE_KEYS.ASPIRASI, JSON.stringify(list || []));
}

function getSuratList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SURAT);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSuratList(list) {
  localStorage.setItem(STORAGE_KEYS.SURAT, JSON.stringify(list || []));
}

function formatRupiah(amount) {
  return "Rp" + Number(amount || 0).toLocaleString("id-ID");
}

function formatDateID(isoDate) {
  if (!isoDate) return "-";
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function escapeHTML(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeIndonesiaPhone(phone) {
  let d = String(phone || "").replace(/[^\d]/g, "");
  if (!d) return "";
  if (d.startsWith("620")) {
    d = "62" + d.slice(3);
  } else if (d.startsWith("62")) {
    // sudah format 62...
  } else if (d.startsWith("0")) {
    d = "62" + d.slice(1);
  } else if (d.startsWith("8")) {
    d = "62" + d;
  }
  return d;
}

function buildWaLink(phone, text) {
  const cleanPhone = normalizeIndonesiaPhone(phone) || normalizeIndonesiaPhone(VILLAGE_INFO.whatsappAdmin);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
