import type {
  PurchaseRequisition,
  PurchaseOrder,
  BrandOrigin,
  LeadTimeStatus,
  AchievementLevel,
  AgingCategory,
  ActivityEntry,
} from "./types";
import { PETRINDO_CONFIG, classifyBrandOrigin, calculateAchievement, calculateAging } from "./config";

// Deterministic PRNG agar data stabil antara render
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261130);

function randInt(min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function pickWeighted<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function prNumber(): string {
  // Format PR number — PR-YYYY-NNNNNN
  const year = 2025 + randInt(0, 1);
  const seq = randInt(1000, 99999);
  return `PR-${year}-${seq}`;
}

function poNumber(): string {
  return `PO-${randInt(100000, 999999)}`;
}

// Item pool — Sparepart & service tambang batu bara
const ITEM_POOL: { name: string; origin: BrandOrigin; priceMin: number; priceMax: number }[] = [
  // China brands
  { name: "LiuGong Loader LG855N Sparepart Hydraulic Pump", origin: "CHINA", priceMin: 45_000_000, priceMax: 180_000_000 },
  { name: "XCMG Excavator XE215C Engine Filter Set", origin: "CHINA", priceMin: 8_000_000, priceMax: 25_000_000 },
  { name: "SANY Excavator SY215C Hydraulic Cylinder", origin: "CHINA", priceMin: 35_000_000, priceMax: 95_000_000 },
  { name: "Shantui Bulldozer SD16 Track Shoe Assembly", origin: "CHINA", priceMin: 22_000_000, priceMax: 65_000_000 },
  { name: "SDLG Loader L956F Transmission Filter", origin: "CHINA", priceMin: 4_500_000, priceMax: 12_000_000 },
  { name: "Liugong Clutch Plate Set LG855", origin: "CHINA", priceMin: 6_000_000, priceMax: 18_000_000 },
  { name: "Shantui Steering Control Valve SD22", origin: "CHINA", priceMin: 28_000_000, priceMax: 75_000_000 },
  { name: "XCMG Swing Motor XE490", origin: "CHINA", priceMin: 55_000_000, priceMax: 140_000_000 },
  { name: "Sany Travel Motor SY750", origin: "CHINA", priceMin: 65_000_000, priceMax: 220_000_000 },
  { name: "LiuGong Wheel Loader Bucket Tooth", origin: "CHINA", priceMin: 1_500_000, priceMax: 4_500_000 },
  { name: "Dongfeng Truck Brake Lining Set", origin: "CHINA", priceMin: 2_500_000, priceMax: 8_000_000 },
  { name: "Weichai Diesel Engine Piston WD615", origin: "CHINA", priceMin: 9_000_000, priceMax: 28_000_000 },
  { name: "Yantai Bearing Assembly Mining Grade", origin: "CHINA", priceMin: 12_000_000, priceMax: 45_000_000 },
  { name: "Hebei Hydraulic Hose SAE 100R12", origin: "CHINA", priceMin: 800_000, priceMax: 2_500_000 },
  { name: "Hubei Steel Wire Rope 28mm", origin: "CHINA", priceMin: 3_500_000, priceMax: 11_000_000 },
  // Non-China brands
  { name: "Caterpillar 988K Loader Torque Converter", origin: "NON_CHINA", priceMin: 120_000_000, priceMax: 450_000_000 },
  { name: "Komatsu PC400 Excavator Engine Assembly", origin: "NON_CHINA", priceMin: 280_000_000, priceMax: 850_000_000 },
  { name: "Hitachi ZX470 Final Drive", origin: "NON_CHINA", priceMin: 145_000_000, priceMax: 380_000_000 },
  { name: "Caterpillar D11T Track Roller", origin: "NON_CHINA", priceMin: 38_000_000, priceMax: 95_000_000 },
  { name: "Volvo A40G Dump Truck Suspension Cylinder", origin: "NON_CHINA", priceMin: 78_000_000, priceMax: 215_000_000 },
  { name: "Kobelco SK500 Hydraulic Pump", origin: "NON_CHINA", priceMin: 165_000_000, priceMax: 420_000_000 },
  { name: "Hyundai HL940 Loader Transmission", origin: "NON_CHINA", priceMin: 95_000_000, priceMax: 280_000_000 },
  { name: "Doosan DX380 Excavator Swing Gear", origin: "NON_CHINA", priceMin: 48_000_000, priceMax: 135_000_000 },
  { name: "Cummins QSK60 Engine overhaul kit", origin: "NON_CHINA", priceMin: 320_000_000, priceMax: 980_000_000 },
  { name: "Perkins 1104 Engine Injector Set", origin: "NON_CHINA", priceMin: 18_000_000, priceMax: 55_000_000 },
  { name: "Scania P410 Truck Clutch Assembly", origin: "NON_CHINA", priceMin: 42_000_000, priceMax: 115_000_000 },
  { name: "Atlas Copco Air Compressor GA75", origin: "NON_CHINA", priceMin: 185_000_000, priceMax: 520_000_000 },
  { name: "Sandvik Drill Bit RH572 451mm", origin: "NON_CHINA", priceMin: 25_000_000, priceMax: 75_000_000 },
  { name: "Liebherr R9400 Bucket Tooth Set", origin: "NON_CHINA", priceMin: 35_000_000, priceMax: 110_000_000 },
  { name: "Eaton Hydraulic Pump PVWS", origin: "NON_CHINA", priceMin: 28_000_000, priceMax: 85_000_000 },
  { name: "Parker Hydraulic Valve D31FB", origin: "NON_CHINA", priceMin: 12_000_000, priceMax: 38_000_000 },
  { name: "Bosch Rexroth Axial Piston Pump A4VSO", origin: "NON_CHINA", priceMin: 55_000_000, priceMax: 165_000_000 },
  { name: "Siemens Motor 1LA7 132kW", origin: "NON_CHINA", priceMin: 65_000_000, priceMax: 185_000_000 },
  { name: "ABB Inverter ACS880-01", origin: "NON_CHINA", priceMin: 78_000_000, priceMax: 245_000_000 },
  { name: "SKF Bearing 23256CC/W33", origin: "NON_CHINA", priceMin: 4_500_000, priceMax: 14_000_000 },
  { name: "Timken Tapered Roller Bearing 32216", origin: "NON_CHINA", priceMin: 1_200_000, priceMax: 4_500_000 },
  { name: "Festo Pneumatic Cylinder DSBC", origin: "NON_CHINA", priceMin: 2_800_000, priceMax: 9_500_000 },
  { name: "Mitsubishi PLC Module Q02CPU", origin: "NON_CHINA", priceMin: 15_000_000, priceMax: 48_000_000 },
  { name: "Omron Safety Relay G9SX", origin: "NON_CHINA", priceMin: 1_800_000, priceMax: 6_500_000 },
  { name: "Yaskawa Servo Drive SGDV", origin: "NON_CHINA", priceMin: 22_000_000, priceMax: 75_000_000 },
  // Service & general
  { name: "Service Contract Excavator Major Overhaul", origin: "NON_CHINA", priceMin: 280_000_000, priceMax: 1_200_000_000 },
  { name: "Workshop Consumables Multi-brand", origin: "CHINA", priceMin: 1_000_000, priceMax: 8_000_000 },
  { name: "Welding Rod E7018 4mm 100kg", origin: "NON_CHINA", priceMin: 4_500_000, priceMax: 12_000_000 },
  { name: "Safety Helmet MSA V-Gard 100pcs", origin: "NON_CHINA", priceMin: 18_000_000, priceMax: 42_000_000 },
  { name: "Cable NYY 4x70mm 100m", origin: "NON_CHINA", priceMin: 28_000_000, priceMax: 75_000_000 },
  { name: "Sparepart Konsol Sistem PR-PO", origin: "CHINA", priceMin: 5_000_000, priceMax: 22_000_000 },
];

const PREPARERS = [
  "Ade Sutrisna",
  "Budi Santoso",
  "Cahyo Wibowo",
  "Dewi Anggraini",
  "Eko Prasetyo",
  "Fajar Ramadhan",
  "Gita Lestari",
  "Hendra Wijaya",
  "Indah Permatasari",
  "Joko Susilo",
  "Kurnia Yuda",
  "Lina Marlina",
  "Maman Suryaman",
  "Nia Kurniati",
  "Oki Setiawan",
  "Putra Mahendra",
  "Qori Andini",
  "Rizal Anshari",
  "Siti Aminah",
  "Teguh Budiyanto",
  "Umar Bakri",
  "Vina Safitri",
  "Wawan Setiawan",
  "Yoga Pratama",
  "Zaki Maulana",
];

const VENDORS_CHINA = [
  { id: "V-CN-001", name: "Guangxi Liugong Machinery Co Ltd" },
  { id: "V-CN-002", name: "XCMG Construction Machinery" },
  { id: "V-CN-003", name: "Sany Group Co Ltd" },
  { id: "V-CN-004", name: "Shantui Construction Machinery" },
  { id: "V-CN-005", name: "SDLG (Shandong Lingong)" },
  { id: "V-CN-006", name: "Dongfeng Commercial Vehicle" },
  { id: "V-CN-007", name: "Weichai Power Co Ltd" },
  { id: "V-CN-008", name: "Shanghai Pneumatic Co" },
  { id: "V-CN-009", name: "Hengtong Cable Group" },
  { id: "V-CN-010", name: "China National Erzhong Group" },
];

const VENDORS_NON_CHINA = [
  { id: "V-NC-001", name: "PT Trakindo Utama (Caterpillar)" },
  { id: "V-NC-002", name: "PT United Tractors (Komatsu)" },
  { id: "V-NC-003", name: "PT Hexindo Adiperkasa (Hitachi)" },
  { id: "V-NC-004", name: "PT Intraco Penta (Volvo)" },
  { id: "V-NC-005", name: "PT Daya Adici Mustika (Hyundai)" },
  { id: "V-NC-006", name: "PT Doosan Heavy Industries" },
  { id: "V-NC-007", name: "PT Cummins Indonesia" },
  { id: "V-NC-008", name: "PT Sandvik Mining & Construction" },
  { id: "V-NC-009", name: "PT Atlas Copco Indonesia" },
  { id: "V-NC-010", name: "PT Siemens Indonesia" },
  { id: "V-NC-011", name: "PT ABB Indonesia" },
  { id: "V-NC-012", name: "PT SKF Indonesia" },
  { id: "V-NC-013", name: "PT Bosch Rexroth Indonesia" },
];

const COST_CENTERS_BY_ENTITY: Record<string, string[]> = {
  AMP: ["CC-AMP-MAINT-01", "CC-AMP-OPS-02"],
  BBB: ["CC-BBB-MAINT-01", "CC-BBB-OPS-02", "CC-BBB-LOG-03"],
  BI: ["CC-BI-MAINT-01"],
  DBK: ["CC-DBK-MAINT-01", "CC-DBK-OPS-02"],
  IBP: ["CC-IBP-MAINT-01"],
  INT: ["CC-INT-OPS-01", "CC-INT-LOG-02"],
  MP: ["CC-MP-MAINT-01"],
  MUTU: ["CC-MUTU-QA-01"],
  PJK: ["CC-PJK-MAINT-01", "CC-PJK-OPS-02"],
  PMI: ["CC-PMI-MAINT-01"],
  SSJ: ["CC-SSJ-MAINT-01"],
  TP: ["CC-TP-MAINT-01", "CC-TP-OPS-02"],
  ESE: ["CC-ESE-MAINT-01"],
  TGX: ["CC-TGX-MAINT-01", "CC-TGX-LOG-02"],
};

const BUSINESS_JUSTIFICATIONS = [
  "Sparepart untuk maintenance rutin preventif bulanan",
  "Kebutuhan urgent mengatasi breakdown unit produksi",
  "Persediaan stok safety sparepart kritikal",
  "Penggantian komponen aus berdasarkan kondisi monitor",
  "Pendukung operasional site tambang aktif",
  "Kebutuhan overhaul major sesuai jadwal PM",
  "Penunjang perbaikan unit bermasalah",
  "Sparepart untuk major repair project",
  "Komponen pengganti warranty claim",
  "Pengadaan rutin quarter 4 2026",
];

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Generate dataset PR Petrindo — 2738 records. Entity & PIC bisa diatur lewat menu Settings. */
export function generateDemoData(
  entities: string[] = PETRINDO_CONFIG.entities,
  picList: string[] = PETRINDO_CONFIG.picList,
): PurchaseRequisition[] {
  const data: PurchaseRequisition[] = [];
  const cutOff = new Date(PETRINDO_CONFIG.cutOffDate);

  // Generate 2738 PR records
  // Distribusi: 263 dengan PO (~9.6%), 2475 outstanding (~90.4%)
  const TOTAL = 2738;
  const WITH_PO_COUNT = 263;

  // Pre-decide which PR numbers get PO (untuk reproducibility)
  const prWillGetPo = new Set<number>();
  while (prWillGetPo.size < WITH_PO_COUNT) {
    prWillGetPo.add(randInt(0, TOTAL - 1));
  }

  for (let i = 0; i < TOTAL; i++) {
    const prNum = prNumber();
    // Untuk menghindari duplikat prNumber, tambahkan index
    const prNumberWithIdx = `${prNum}-${String(i).padStart(4, "0")}`;

    const entity = pick(entities.length > 0 ? entities : PETRINDO_CONFIG.entities);
    const item = pick(ITEM_POOL);
    const itemPriceIdr = randInt(item.priceMin, item.priceMax);
    const itemPriceUsd = Math.round(itemPriceIdr / 15800); // asumsi kurs 15800

    // PR created date: 1 Jan 2026 s/d 30 Nov 2026 (cut-off)
    const daysRange = 330; // Jan-Nov 2026
    const createdOffset = randInt(0, daysRange);
    const createdDate = new Date(2026, 0, 1);
    createdDate.setDate(createdDate.getDate() + createdOffset);

    const preparer = pick(PREPARERS);
    const costCenter = pick(COST_CENTERS_BY_ENTITY[entity] || ["CC-DEFAULT-01"]);

    // PIC: assigned berdasarkan hash deterministik agar distribusi terdistribusi
    // Buat beberapa PIC punya beban lebih tinggi untuk simulasi workload imbalance
    const pics = picList.length > 0 ? picList : PETRINDO_CONFIG.picList;
    const picWeights = pics.map((_, idx) => Math.max(2, 18 - idx * 1.2));
    const pic = pickWeighted(pics, picWeights);

    const brandOrigin = item.origin;

    const hasPo = prWillGetPo.has(i);
    let leadTimeDays: number | null = null;
    let poLinked: PurchaseOrder[] = [];
    let poCreatedDate: string | null = null;

    if (hasPo) {
      // PO created 1-30 hari setelah PR created
      // Distribusi lead time: lebih banyak yang cepat (SLA-compliant)
      // Tapi tetap ada outlier untuk variasi achievement
      const sla = brandOrigin === "CHINA" ? PETRINDO_CONFIG.slaChina : PETRINDO_CONFIG.slaNonChina;
      // 60% <= SLA, 20% SLA+1 to SLA*1.5, 10% SLA*1.5 to SLA*2, 10% di luar
      const bucket = rng();
      let lt: number;
      if (bucket < 0.6) {
        lt = randInt(1, sla);
      } else if (bucket < 0.8) {
        lt = randInt(sla + 1, Math.floor(sla * 1.5));
      } else if (bucket < 0.9) {
        lt = randInt(Math.floor(sla * 1.5) + 1, Math.floor(sla * 2));
      } else {
        lt = randInt(Math.floor(sla * 2) + 1, sla * 4);
      }
      leadTimeDays = lt;

      const poDate = new Date(createdDate);
      poDate.setDate(poDate.getDate() + lt);
      // PO date tidak boleh melebihi cut-off
      if (poDate > cutOff) {
        // Jika PO date melebihi cut-off, kembali ke hasPo = false
        leadTimeDays = null;
      } else {
        poCreatedDate = isoDate(poDate);
        // 1 PR bisa punya multi-PO (1-3 PO)
        const poCount = rng() < 0.85 ? 1 : rng() < 0.5 ? 2 : 3;
        // Split harga ke multiple PO
        const remaining = itemPriceIdr;
        for (let p = 0; p < poCount; p++) {
          const share = p === poCount - 1 ? remaining : Math.round((remaining / (poCount - p)) * (0.4 + rng() * 0.4));
          const vendor = brandOrigin === "CHINA" ? pick(VENDORS_CHINA) : pick(VENDORS_NON_CHINA);
          poLinked.push({
            poNumber: poNumber(),
            poLineNumber: p + 1,
            poProductName: `${item.name} (Lot ${p + 1})`,
            poLineAmount: share,
            poStatus: pick(["Confirmed", "Pending", "Received"]) as PurchaseOrder["poStatus"],
            poCreatedDate: poCreatedDate,
            poOrderer: pick(PETRINDO_CONFIG.picList),
            vendorId: vendor.id,
            vendorName: vendor.name,
            contractType: pick(["Standard PO", "Contract PO", "Subcontracting"]),
          });
        }
      }
    }

    // Recalculate hasPo based on poCreatedDate validation
    const effectiveHasPo = poLinked.length > 0;

    // Achievement & status
    let achievement: AchievementLevel | null = null;
    let leadTimeStatus: LeadTimeStatus;
    if (effectiveHasPo && leadTimeDays !== null) {
      const result = calculateAchievement(
        leadTimeDays,
        brandOrigin,
        PETRINDO_CONFIG.slaChina,
        PETRINDO_CONFIG.slaNonChina,
      );
      achievement = result.achievement;
      leadTimeStatus = result.status;
      // Convert to DELIVERED if PO status = Received
      if (poLinked.every((po) => po.poStatus === "Received")) {
        leadTimeStatus = "DELIVERED";
      }
    } else {
      // Outstanding: jika masih dalam SLA → BELUM_JATEM, jika lewat → BELUM_PO
      const sla = brandOrigin === "CHINA" ? PETRINDO_CONFIG.slaChina : PETRINDO_CONFIG.slaNonChina;
      const agingDays = Math.floor(
        (cutOff.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (agingDays <= sla) {
        leadTimeStatus = "BELUM_JATEM";
        achievement = null;
      } else {
        leadTimeStatus = "BELUM_PO";
        achievement = 0;
      }
    }

    // Aging
    const aging = calculateAging(isoDate(createdDate), PETRINDO_CONFIG.cutOffDate);

    // Pending approver
    const pendingApprover = rng() < 0.4 ? pick([" procurement.manager", "site.operations.lead", "finance.director"]) : "";

    // Activities — minimal kosong di awal, diisi saat reassignment/remark
    const activities: ActivityEntry[] = [];

    const record: PurchaseRequisition = {
      prNumber: prNumberWithIdx,
      name: item.name,
      preparer: preparer,
      projectId: entity,
      dataArea: entity,
      status: effectiveHasPo ? "Completed" : pick(["Approved", "Approved", "Approved", "In Review"]),
      createdDate: isoDate(createdDate),
      submittedDate: isoDate(new Date(createdDate.getTime() + 86400000)),
      requisitionPurpose: pick(["Stock", "Direct Consumption", "Project", "Capital"]),
      costCenter: costCenter,
      totalAmountUsd: itemPriceUsd,
      totalAmountIdr: itemPriceIdr,
      pendingApproveDisplay: pendingApprover ? "Awaiting Approval" : "Approved",
      pendingApprover: pendingApprover,
      pendingApproverDueDate: pendingApprover ? isoDate(new Date(createdDate.getTime() + 3 * 86400000)) : null,
      pic: pic,
      brandOrigin: brandOrigin,
      hasPo: effectiveHasPo,
      leadTimeDays: leadTimeDays,
      leadTimeStatus: leadTimeStatus,
      achievement: achievement,
      agingDays: aging.days,
      agingCategory: aging.category,
      businessJustification: pick(BUSINESS_JUSTIFICATIONS),
      poLinked: poLinked,
      poNumbers: poLinked.map((p) => p.poNumber),
      activities: activities,
      originalPic: pic,
      reassignedBy: null,
      reassignedAt: null,
      reassignmentReason: null,
    };
    data.push(record);
  }

  return data;
}
