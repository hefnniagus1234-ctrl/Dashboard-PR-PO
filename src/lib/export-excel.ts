import * as XLSX from "xlsx";
import type {
  PurchaseRequisition,
  ReassignmentLog,
  EntityConfig,
  Filters,
  BottleneckSummary,
} from "./types";
import { computeBottleneck } from "./store";

/** Format tanggal ISO (yyyy-mm-dd) → dd/mm/yyyy agar sesuai laporan Excel manual. */
function idDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

function idDateTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

function fmtNumber(n: number): number {
  return Math.round(n * 100) / 100;
}

const STATUS_LABEL: Record<string, string> = {
  BELUM_JATEM: "Belum Jatem",
  BELUM_PO: "Belum PO",
  ON_TRACK: "On Track",
  OVERDUE: "Overdue",
  DELIVERED: "Delivered",
};

function filterLabel(filters: Filters): string {
  const parts: string[] = [];
  if (filters.dateFrom) parts.push(`dari ${filters.dateFrom}`);
  if (filters.dateTo) parts.push(`sampai ${filters.dateTo}`);
  if (filters.entity !== "all") parts.push(`entity ${filters.entity}`);
  if (filters.pic !== "all") parts.push(`PIC ${filters.pic}`);
  if (filters.status !== "all") parts.push(filters.status === "with_po" ? "sudah PO" : "outstanding");
  if (filters.search) parts.push(`cari "${filters.search}"`);
  return parts.length > 0 ? `Filter aktif: ${parts.join(", ")}` : "Tanpa filter (semua data)";
}

function setColWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws["!cols"] = widths.map((wch) => ({ wch }));
}

/** Keterangan progress dari chatter terakhir PR (untuk sheet PR Outstanding Detail). */
function progressNote(p: PurchaseRequisition): string {
  const remarks = p.activities.filter((a) => a.type === "remark");
  const last = remarks[remarks.length - 1];
  if (last) return `[${idDateTime(last.timestamp)}] ${last.author}: ${last.message}`;
  if (p.reassignedBy) {
    return `Di-reassign oleh ${p.reassignedBy} ke ${p.pic}${p.reassignmentReason ? ` (${p.reassignmentReason})` : ""} — belum ada update chatter`;
  }
  return "Belum ada update dari PIC";
}

export interface ExportArgs {
  prs: PurchaseRequisition[];
  entities: EntityConfig[];
  picList: string[];
  reassignmentLog: ReassignmentLog[];
  cutOffDate: string;
  dataSourceLabel: string;
  filters: Filters;
}

/**
 * Export laporan lengkap ke satu file Excel dengan 4 sheet:
 * 1. Dashboard — KPI + achievement + trend bulanan
 * 2. Distribusi PR — ringkasan entity, aging distribution, performa PIC
 * 3. Bottleneck — ringkasan, per PIC, dan detail PR bottleneck (berbasis chatter)
 * 4. PR Outstanding Detail — mengikuti struktur sheet pada "Draft Laporan Distribusi PIC Procurement"
 */
export function exportDashboardExcel(args: ExportArgs): string {
  const { prs, entities, picList, reassignmentLog, cutOffDate, dataSourceLabel, filters } = args;
  const bn = computeBottleneck(prs, picList, cutOffDate);
  const now = new Date();
  const exportedAt = idDateTime(now.toISOString());

  const wb = XLSX.utils.book_new();

  // ===== 1. Dashboard =====
  const uniquePr = new Set(prs.map((p) => p.prNumber.split("-").slice(0, 3).join("-"))).size;
  const prWithPo = prs.filter((p) => p.hasPo).length;
  const prOutstanding = prs.filter((p) => !p.hasPo).length;
  const outstandingValueIdr = prs.filter((p) => !p.hasPo).reduce((s, p) => s + p.totalAmountIdr, 0);
  const totalPoValueIdr = prs
    .filter((p) => p.hasPo)
    .reduce((s, p) => s + p.poLinked.reduce((a, b) => a + b.poLineAmount, 0), 0);
  const consideredForSr = prs.filter((p) => p.leadTimeStatus !== "BELUM_JATEM");
  const serviceRatio =
    consideredForSr.length === 0
      ? 0
      : (consideredForSr.reduce((s, p) => s + (p.achievement ?? 0), 0) / consideredForSr.length);
  const leadTimeList = prs.filter((p) => p.leadTimeDays !== null).map((p) => p.leadTimeDays as number);
  const avgLeadTime = leadTimeList.length === 0 ? null : leadTimeList.reduce((a, b) => a + b, 0) / leadTimeList.length;
  const avgAging = prs.length === 0 ? 0 : prs.reduce((s, p) => s + p.agingDays, 0) / prs.length;

  const ID_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthly: Record<string, number> = {};
  for (let m = 0; m < 12; m++) monthly[ID_MONTHS_SHORT[m]] = 0;
  for (const p of prs) {
    const d = new Date(p.createdDate);
    if (d.getFullYear() === 2026) monthly[ID_MONTHS_SHORT[d.getMonth()]] += 1;
  }
  const achievement: Record<string, number> = { "100%": 0, "75%": 0, "50%": 0, "25%": 0, "0%": 0 };
  for (const p of consideredForSr) {
    const key = String(p.achievement ?? 0) + "%";
    achievement[key] = (achievement[key] ?? 0) + 1;
  }

  const dashAoa: (string | number)[][] = [
    ["PETRINDO — DASHBOARD PR MONITORING"],
    [`Sumber data: ${dataSourceLabel} · Cut-off: ${cutOffDate} · Di-export: ${exportedAt}`],
    [filterLabel(filters)],
    [],
    ["KPI", "Nilai"],
    ["Total PR", prs.length],
    ["PR unik (tanpa nomor line)", uniquePr],
    ["PR sudah PO", prWithPo],
    ["PR outstanding (belum PO)", prOutstanding],
    ["Nilai outstanding (IDR)", outstandingValueIdr],
    ["Nilai PO (IDR)", totalPoValueIdr],
    ["Service Ratio (%)", fmtNumber(serviceRatio)],
    ["Rata-rata lead time PR→PO (hari)", avgLeadTime === null ? "" : fmtNumber(avgLeadTime)],
    ["Rata-rata aging PR (hari)", fmtNumber(avgAging)],
    [],
    ["Distribusi Achievement %", "Jumlah PR"],
    ...Object.entries(achievement).map(([lvl, c]) => [lvl, c] as [string, number]),
    [],
    ["Trend Pembuatan PR 2026", "Jumlah PR"],
    ...ID_MONTHS_SHORT.map((m) => [m, monthly[m]] as [string, number]),
    [],
    ["Audit Reassignment Terakhir", "PR", "Dari PIC", "Ke PIC", "Oleh", "Waktu", "Alasan"],
    ...reassignmentLog
      .slice(0, 100)
      .map((l) => [l.prNumber, l.itemName, l.fromPic, l.toPic, l.reassignedBy, idDateTime(l.timestamp), l.reason]),
  ];
  const wsDash = XLSX.utils.aoa_to_sheet(dashAoa);
  setColWidths(wsDash, [34, 44, 20, 20, 22, 20, 60]);
  XLSX.utils.book_append_sheet(wb, wsDash, "Dashboard");

  // ===== 2. Distribusi PR =====
  const distAoa: (string | number)[][] = [
    ["PETRINDO — DISTRIBUSI PR"],
    [`Cut-off: ${cutOffDate} · Di-export: ${exportedAt}`],
    [filterLabel(filters)],
    [],
    ["Ringkasan per Entity"],
    ["Entity", "Total PR", "Sudah PO", "Outstanding", "Nilai Outstanding (IDR)", "Out %"],
  ];
  for (const e of entities) {
    const own = prs.filter((p) => p.projectId === e.code);
    const withPo = own.filter((p) => p.hasPo).length;
    const out = own.filter((p) => !p.hasPo);
    distAoa.push([
      `${e.code} — ${e.name}`,
      own.length,
      withPo,
      out.length,
      out.reduce((s, p) => s + p.totalAmountIdr, 0),
      own.length === 0 ? 0 : fmtNumber((out.length / own.length) * 100),
    ]);
  }
  distAoa.push([]);
  distAoa.push(["Aging Distribution per Entity (PR outstanding)"]);
  distAoa.push(["Entity", "<30 Normal", "30-60 Warning", "60-90 Critical", ">90 Overdue", "Total"]);
  for (const e of entities) {
    const own = prs.filter((p) => !p.hasPo && p.projectId === e.code);
    const n = own.filter((p) => p.agingCategory === "<30 Normal").length;
    const w = own.filter((p) => p.agingCategory === "30-60 Warning").length;
    const c = own.filter((p) => p.agingCategory === "60-90 Critical").length;
    const o = own.filter((p) => p.agingCategory === ">90 Overdue").length;
    distAoa.push([e.code, n, w, c, o, n + w + c + o]);
  }
  distAoa.push([]);
  distAoa.push(["Performa per PIC Procurement"]);
  distAoa.push([
    "PIC",
    "Total PR",
    "Sudah PO",
    "Outstanding",
    "Nilai Outstanding (IDR)",
    "Out %",
    "Rata² Aging (hari)",
    "Diterima Reassignment",
  ]);
  for (const pic of picList) {
    const own = prs.filter((p) => p.pic === pic);
    const withPo = own.filter((p) => p.hasPo).length;
    const out = own.filter((p) => !p.hasPo);
    const avgAgingPic = own.length === 0 ? 0 : own.reduce((s, p) => s + p.agingDays, 0) / own.length;
    distAoa.push([
      pic,
      own.length,
      withPo,
      out.length,
      out.reduce((s, p) => s + p.totalAmountIdr, 0),
      own.length === 0 ? 0 : fmtNumber((out.length / own.length) * 100),
      fmtNumber(avgAgingPic),
      reassignmentLog.filter((l) => l.toPic === pic).length,
    ]);
  }
  const wsDist = XLSX.utils.aoa_to_sheet(distAoa);
  setColWidths(wsDist, [30, 12, 12, 14, 24, 10, 18, 22]);
  XLSX.utils.book_append_sheet(wb, wsDist, "Distribusi PR");

  // ===== 3. Bottleneck =====
  const bnAoa: (string | number)[][] = [
    ["PETRINDO — ANALISA BOTTLENECK (berdasarkan update chatter dari PIC procurement)"],
    [`Cut-off: ${cutOffDate} · Di-export: ${exportedAt}`],
    [filterLabel(filters)],
    [],
    ["Ringkasan", "Nilai"],
    ["PR dengan indikasi bottleneck", bn.totalBottleneck],
    ["PR belum pernah di-update chatter", bn.prWithoutAnyUpdate],
    ["PR lewat SLA belum PO + PO overdue", bn.overdueCount],
    ["Rata-rata chatter per PR", fmtNumber(bn.avgChatterPerPr)],
    [],
    ["Bottleneck per PIC Procurement"],
    ["PIC", "PR Ditangani", "PR Outstanding", "Chatter Dibuat", "PR Tanpa Update", "Rata² Hari Sejak Update", "Nilai Outstanding (IDR)"],
    ...bn.pics.map((row) => [
      row.pic,
      row.totalPr,
      row.prOutstanding,
      row.chatterCount,
      row.prWithoutUpdate,
      row.avgDaysSinceUpdate ?? "",
      row.outstandingValueIdr,
    ]),
    [],
    ["Detail PR Bottleneck"],
    [
      "Severity",
      "PR Number",
      "Item",
      "Entity",
      "PIC",
      "Status",
      "Aging (hari)",
      "Aging Category",
      "Chatter",
      "Hari Tanpa Update",
      "Alasan Bottleneck",
      "Update Chatter Terakhir",
      "Amount (IDR)",
    ],
    ...bn.prs.map((r) => [
      r.severity,
      r.prNumber,
      r.itemName,
      r.entity,
      r.pic,
      STATUS_LABEL[r.status] ?? r.status,
      r.agingDays,
      r.agingCategory,
      r.chatterCount,
      r.daysSinceLastUpdate === null ? "Belum pernah" : r.daysSinceLastUpdate,
      r.reasons.join("; "),
      r.lastActivityMessage ?? "",
      r.amountIdr,
    ]),
  ];
  const wsBn = XLSX.utils.aoa_to_sheet(bnAoa);
  setColWidths(wsBn, [12, 22, 42, 10, 22, 14, 12, 16, 10, 18, 48, 52, 18]);
  XLSX.utils.book_append_sheet(wb, wsBn, "Bottleneck");

  // ===== 4. PR Outstanding Detail =====
  // Struktur mengikuti sheet "PR Outstanding Detail" pada
  // "Draft Laporan Distribusi PIC Procurement.xlsx":
  // PR Number | Entity | PIC | PR Date | Status | Amount (IDR) | Name/Item | Preparer |
  // PO Number | PO Status | Has PO? | Aging (Days) | Aging Category | Business Justification | Keterangan Progress
  const outs = prs.filter((p) => !p.hasPo);
  const outAoa: (string | number)[][] = [
    ["PR OUTSTANDING DETAIL (AUTO-GENERATED)"],
    [
      `Seluruh PR outstanding (belum PO) dari data Monitoring PR-PO & All Company PR · Cut-off: ${cutOffDate} · Di-export: ${exportedAt}`,
    ],
    [filterLabel(filters)],
    [],
    [
      "PR Number",
      "Entity",
      "PIC",
      "PR Date",
      "Status",
      "Amount (IDR)",
      "Name/Item",
      "Preparer",
      "PO Number",
      "PO Status",
      "Has PO?",
      "Aging (Days)",
      "Aging Category",
      "Business Justification",
      "Keterangan Progress",
    ],
    ...outs.map((p) => [
      p.prNumber,
      p.projectId,
      p.pic,
      idDate(p.createdDate),
      p.status,
      p.totalAmountIdr,
      p.name,
      p.preparer,
      "",
      "",
      "NO PO",
      p.agingDays,
      p.agingCategory,
      p.businessJustification,
      progressNote(p),
    ]),
  ];
  const wsOut = XLSX.utils.aoa_to_sheet(outAoa);
  setColWidths(wsOut, [24, 10, 22, 12, 12, 16, 44, 22, 14, 12, 10, 12, 16, 44, 56]);
  XLSX.utils.book_append_sheet(wb, wsOut, "PR Outstanding Detail");

  const filename = `Petrindo-PR-Report-${cutOffDate}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}
