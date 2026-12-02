// Core types for Petrindo — PR Monitoring Dashboard

export type BrandOrigin = "CHINA" | "NON_CHINA";

export type LeadTimeStatus =
  | "BELUM_JATEM" // within SLA, belum PO — aman, dikecualikan dari Service Ratio
  | "BELUM_PO" // sudah lewat SLA, belum PO — achievement 0%
  | "ON_TRACK" // sudah PO, commitment belum lewat
  | "OVERDUE" // sudah PO tapi commitment lewat
  | "DELIVERED"; // sudah diterima

export type AchievementLevel = 100 | 75 | 50 | 25 | 0;

export type AgingCategory = "<30 Normal" | "30-60 Warning" | "60-90 Critical" | ">90 Overdue";

export type PrStatus = "Approved" | "Draft" | "In Review" | "Rejected" | "Completed";

export type PoStatus = "Confirmed" | "Pending" | "Received" | "Cancelled" | "";

export interface PurchaseOrder {
  poNumber: string;
  poLineNumber: number;
  poProductName: string;
  poLineAmount: number; // IDR
  poStatus: PoStatus;
  poCreatedDate: string | null; // ISO date
  poOrderer: string;
  vendorId: string;
  vendorName: string;
  contractType: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string; // ISO datetime
  author: string;
  type: "remark" | "reassignment" | "status_change" | "po_added";
  message: string;
}

/** Single PR record (merged from All Company PR + Monitoring PR-PO). */
export interface PurchaseRequisition {
  // From All Company PR
  prNumber: string;
  name: string; // item description (short text)
  preparer: string; // requestor
  projectId: string; // entity code (AMP, BBB, ...)
  dataArea: string; // entity name
  status: PrStatus;
  createdDate: string; // ISO date — PR created
  submittedDate: string | null;
  requisitionPurpose: string;
  costCenter: string;
  totalAmountUsd: number;
  totalAmountIdr: number;
  pendingApproveDisplay: string;
  pendingApprover: string;
  pendingApproverDueDate: string | null;

  // Derived / enriched
  pic: string; // assigned PIC (procurement staff)
  brandOrigin: BrandOrigin; // China vs Non-China (derived from short text heuristic)
  hasPo: boolean;
  leadTimeDays: number | null; // hari antara PR created → PO created (null jika belum PO)
  leadTimeStatus: LeadTimeStatus;
  achievement: AchievementLevel | null; // null untuk BELUM_JATEM
  agingDays: number; // cut-off date − PR created date
  agingCategory: AgingCategory;

  // From Monitoring PR-PO (if has PO)
  businessJustification: string;
  poLinked: PurchaseOrder[];
  poNumbers: string[]; // flat list for quick lookup

  // Activity log (chatter)
  activities: ActivityEntry[];

  // Reassignment metadata (override)
  originalPic: string;
  reassignedBy: string | null;
  reassignedAt: string | null;
  reassignmentReason: string | null;
}

export interface ReassignmentLog {
  id: string;
  prNumber: string;
  itemName: string;
  fromPic: string;
  toPic: string;
  reason: string;
  reassignedBy: string;
  timestamp: string;
}

/** Entity yang dicakup oleh procurement — dikelola lewat menu Settings. */
export interface EntityConfig {
  code: string; // kode entity (AMP, BBB, ...)
  name: string; // nama lengkap entity
}

/** Orang yang diberi akses assignment & reassignment PR (dikelola Super Admin lewat Settings). */
export interface ReassignmentUser {
  id: string;
  name: string;
  password: string;
}

export interface Filters {
  dateFrom: string | null; // ISO date
  dateTo: string | null; // ISO date
  entity: string; // 'all' or entity code
  pic: string; // 'all' or pic name
  search: string; // PR number / item name substring
  status: "all" | "with_po" | "outstanding";
}

export interface Config {
  cutOffDate: string; // ISO date
  reportTitle: string;
  currency: string;
  entities: string[]; // codes
  entityNames: Record<string, string>;
  picList: string[]; // 15 PICs
  slaChina: number; // 7 days
  slaNonChina: number; // 2 days
  agingCategories: { label: AgingCategory; min: number; max: number; cssClass: string }[];
}

export interface KpiSummary {
  totalPr: number;
  uniquePr: number;
  prWithPo: number;
  prOutstanding: number;
  outstandingValueIdr: number;
  serviceRatio: number; // 0..100
  avgLeadTimeDays: number | null;
  avgAgingDays: number;
  totalPoValueIdr: number;
}

export interface PicPerformance {
  pic: string;
  totalPr: number;
  prWithPo: number;
  prOutstanding: number;
  outstandingValueIdr: number;
  outstandingPct: number;
  avgAgingDays: number;
  reassignCount: number;
}

export interface EntitySummary {
  entity: string;
  totalPr: number;
  prWithPo: number;
  prOutstanding: number;
  outstandingValueIdr: number;
  outstandingPct: number;
}

/** Baris analisa bottleneck per PIC (berdasarkan update chatter). */
export interface BottleneckPicRow {
  pic: string;
  totalPr: number;
  prOutstanding: number;
  chatterCount: number; // jumlah update chatter yang dibuat PIC
  prWithoutUpdate: number; // PR outstanding tanpa chatter sama sekali
  avgDaysSinceUpdate: number | null; // rata-rata hari sejak chatter terakhir
  lastActivityAt: string | null;
  outstandingValueIdr: number;
}

/** Baris analisa bottleneck per PR. */
export interface BottleneckPrRow {
  prNumber: string;
  itemName: string;
  entity: string;
  pic: string;
  status: LeadTimeStatus;
  agingDays: number;
  agingCategory: AgingCategory;
  chatterCount: number;
  daysSinceLastUpdate: number | null;
  lastActivityMessage: string | null;
  reasons: string[];
  severity: "critical" | "warning" | "watch";
  amountIdr: number;
}

/** Hasil analisa bottleneck. */
export interface BottleneckSummary {
  pics: BottleneckPicRow[];
  prs: BottleneckPrRow[];
  totalBottleneck: number;
  prWithoutAnyUpdate: number;
  overdueCount: number;
  avgChatterPerPr: number;
}
