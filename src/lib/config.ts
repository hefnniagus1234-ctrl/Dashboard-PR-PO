import type { Config } from "./types";

// 14 entities dari Excel + 15 PIC Petrindo (mengikuti struktur sebenarnya)
export const PETRINDO_CONFIG: Config = {
  cutOffDate: "2026-11-30",
  reportTitle: "Laporan Distribusi PIC Procurement",
  currency: "IDR",
  entities: [
    "AMP",
    "BBB",
    "BI",
    "DBK",
    "IBP",
    "INT",
    "MP",
    "MUTU",
    "PJK",
    "PMI",
    "SSJ",
    "TP",
    "ESE",
    "TGX",
  ],
  entityNames: {
    AMP: "AMP",
    BBB: "BBB",
    BI: "BI",
    DBK: "DBK",
    IBP: "IBP",
    INT: "INT",
    MP: "MP",
    MUTU: "MUTU",
    PJK: "PJK",
    PMI: "PMI",
    SSJ: "SSJ",
    TP: "TP",
    ESE: "ESE",
    TGX: "TGX",
  },
  picList: [
    "Dessi Marwati",
    "Johanes Widiantoro",
    "Mery Fridayani",
    "Elfie Fransiska",
    "Andika Pradana",
    "Arie Adriadie Wibowo",
    "Halimudin",
    "Lifi Suhendi",
    "admin.procurement",
    "Baroy Rohadianto",
    "admin.intam",
    "Thirafi Syifa Yusrina",
    "Lianna Loekman",
    "Rudi Harijanto",
    "Aditya Teja Laksana",
  ],
  slaChina: 7,
  slaNonChina: 2,
  agingCategories: [
    { label: "<30 Normal", min: 0, max: 29, cssClass: "status-normal" },
    { label: "30-60 Warning", min: 30, max: 59, cssClass: "status-warning" },
    { label: "60-90 Critical", min: 60, max: 89, cssClass: "status-critical" },
    { label: ">90 Overdue", min: 90, max: Number.POSITIVE_INFINITY, cssClass: "status-overdue" },
  ],
};

// Item-name heuristik untuk klasifikasi origin.
// Daftar brand / kata kunci China yang umum di procurement tambang batu bara.
const CHINA_KEYWORDS = [
  "liugong",
  "xcmg",
  "sany",
  "shantui",
  "SDLG",
  "chery",
  "lonking",
  "chenggong",
  "foton",
  "dongfeng",
  "weichai",
  "yantai",
  "shanghai",
  "hubei",
  "hebei",
  "shandong",
  "zhejiang",
  "jiangsu",
  "hunan",
  "chongqing",
  "guangxi",
  "hengtong",
  "tongli",
  "sunward",
  "kamatsu", // ❗ misleading — akan dilewati
  "pengpu",
  "ketai",
  "guangxi liugong",
];

const NON_CHINA_KEYWORDS = [
  "caterpillar",
  "cat ",
  "komatsu",
  "hitachi",
  "kobelco",
  "volvo",
  "hyundai",
  "doosan",
  "daewoo",
  "scania",
  "man diesel",
  "perkins",
  "cummins",
  "john deere",
  "liebherr",
  "atlas copco",
  "sandvik",
  "ebohr",
  "kenworth",
  "freightliner",
  "eaton",
  "parker",
  "bosch",
  "siemens",
  "schneider",
  "abb",
  "omron",
  "mitsubishi",
  "yaskawa",
  "festo",
  "skf",
  "ina",
  "timken",
  "nachi",
  "ntn",
  "koyo",
  "ndur",
  "ford",
  "toyota",
  "isuzu",
  "hino",
];

export function classifyBrandOrigin(shortText: string): "CHINA" | "NON_CHINA" {
  const text = shortText.toLowerCase();
  // Cek China keywords dulu
  for (const kw of CHINA_KEYWORDS) {
    if (text.includes(kw.toLowerCase())) return "CHINA";
  }
  for (const kw of NON_CHINA_KEYWORDS) {
    if (text.includes(kw.toLowerCase())) return "NON_CHINA";
  }
  // Heuristik: jika ada pola "China" eksplisit
  if (/\b(china|cn|prc)\b/i.test(text)) return "CHINA";
  if (/\b(jp|us|eu|de|usa|germany|japan)\b/i.test(text)) return "NON_CHINA";
  // Default: 60% Non-China, 40% China (asumsi sparepart tambang didominasi import non-China)
  // Pseudo-random deterministic dari hash string
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash % 100 < 60 ? "NON_CHINA" : "CHINA";
}

/** Hitung achievement % berdasarkan lead time & origin (EQUIP logic tree). */
export function calculateAchievement(
  leadTimeDays: number | null,
  origin: "CHINA" | "NON_CHINA",
  slaChina: number,
  slaNonChina: number,
): { achievement: 100 | 75 | 50 | 25 | 0 | null; status: import("./types").LeadTimeStatus } {
  const sla = origin === "CHINA" ? slaChina : slaNonChina;
  if (leadTimeDays === null) {
    return { achievement: null, status: "BELUM_JATEM" };
  }
  if (leadTimeDays <= sla) return { achievement: 100, status: "ON_TRACK" };
  if (leadTimeDays <= sla * 1.5) return { achievement: 75, status: "ON_TRACK" };
  if (leadTimeDays <= sla * 2) return { achievement: 50, status: "ON_TRACK" };
  if (leadTimeDays <= sla * 3) return { achievement: 25, status: "OVERDUE" };
  return { achievement: 0, status: "OVERDUE" };
}

/** Hitung aging berdasarkan cut-off date & PR created date. */
export function calculateAging(
  createdDate: string,
  cutOffDate: string,
): { days: number; category: import("./types").AgingCategory } {
  const created = new Date(createdDate);
  const cutoff = new Date(cutOffDate);
  if (isNaN(created.getTime()) || isNaN(cutoff.getTime())) {
    return { days: 0, category: "<30 Normal" };
  }
  const diffMs = cutoff.getTime() - created.getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  let category: import("./types").AgingCategory = "<30 Normal";
  if (days >= 90) category = ">90 Overdue";
  else if (days >= 60) category = "60-90 Critical";
  else if (days >= 30) category = "30-60 Warning";
  return { days, category };
}

/** Format IDR ribuan (juta/M). */
export function formatIDR(value: number, compact = false): string {
  if (compact) {
    if (Math.abs(value) >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(2)} M`;
    if (Math.abs(value) >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1)} jt`;
    if (Math.abs(value) >= 1_000) return `Rp ${(value / 1_000).toFixed(0)} rb`;
    return `Rp ${value.toFixed(0)}`;
  }
  return `Rp ${formatNumber(value)}`;
}

export function formatNumber(value: number): string {
  // Deterministic Indonesian thousands separator (.) — avoids Intl locale differences server vs client
  const parts = Math.round(Math.abs(value)).toString().split(".");
  const intPart = parts[0];
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = value < 0 ? "-" : "";
  return sign + grouped;
}

const ID_MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const ID_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return `${d.getDate().toString().padStart(2, "0")} ${ID_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateLong(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return `${d.getDate().toString().padStart(2, "0")} ${ID_MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return `${d.getDate().toString().padStart(2, "0")} ${ID_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}
