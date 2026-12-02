"use client";

import * as XLSX from "xlsx";
import type { PurchaseRequisition, PurchaseOrder, BrandOrigin } from "./types";
import { PETRINDO_CONFIG, classifyBrandOrigin, calculateAchievement, calculateAging } from "./config";

interface RawMonitoringRow {
  prNumber: string;
  company: string;
  businessJustification: string;
  requester: string;
  prStatus: string;
  prCreatedDate: string;
  prApprovalDate: string | null;
  poCreatedDate: string | null;
  leadTime: number | null;
  prLineNumber: number;
  prProductName: string;
  prLineAmount: number;
  poLineNumber: number;
  poProductName: string;
  poLineAmount: number;
  poNumber: string;
  poStatus: string;
  poOrderer: string;
  contractType: string;
  vendorId: string;
  vendorName: string;
}

interface RawAllCompanyRow {
  prNumber: string;
  name: string;
  preparer: string;
  projectId: string;
  dataArea: string;
  status: string;
  createdDate: string;
  submittedDate: string | null;
  requisitionPurpose: string;
  costCenter: string;
  totalAmountUsd: number;
  totalAmountIdr: number;
  pendingApproveDisplay: string;
  pendingApprover: string;
  pendingApproverDueDate: string | null;
}

function getCell(row: Record<string, any>, keys: string[]): any {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && row[k] !== "") return row[k];
  }
  return undefined;
}

function parseExcelDate(value: any): string | null {
  if (!value) return null;
  if (typeof value === "number") {
    // Excel serial date (days since 1900-01-01)
    const d = XLSX.SSF.parse_date_code(value);
    if (!d) return null;
    const date = new Date(Date.UTC(d.y, d.m - 1, d.d, d.H || 0, d.M || 0));
    return date.toISOString().slice(0, 10);
  }
  if (typeof value === "string") {
    const d = new Date(value);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return null;
}

function parseNumber(value: any): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^\d.-]/g, "");
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

/** Parse uploaded Monitoring PR-PO file. */
function parseMonitoringSheet(ws: XLSX.WorkSheet): RawMonitoringRow[] {
  const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
  return json.map((row) => ({
    prNumber: String(getCell(row, ["Purchase requisition number", "PR Number", "pr_number", "PR Number"]) ?? "").trim(),
    company: String(getCell(row, ["Purchase requisition company", "Company"]) ?? "").trim(),
    businessJustification: String(getCell(row, ["Purchase requisition business justification", "Business Justification"]) ?? "").trim(),
    requester: String(getCell(row, ["Purchase requisition requester", "Requester"]) ?? "").trim(),
    prStatus: String(getCell(row, ["Purchase requisition status", "PR Status"]) ?? "").trim(),
    prCreatedDate: parseExcelDate(getCell(row, ["Purchase requisition created date", "PR Created Date", "Created Date"])) ?? "",
    prApprovalDate: parseExcelDate(getCell(row, ["Purchase requisition approval date", "Approval Date"])),
    poCreatedDate: parseExcelDate(getCell(row, ["Purchase order created date", "PO Created Date"])),
    leadTime: getCell(row, ["Lead Time"]) ?? null,
    prLineNumber: getCell(row, ["Purchase requisition line number", "PR Line Number"]) ?? 1,
    prProductName: String(getCell(row, ["Purchase requisition product name", "PR Product Name", "Name"]) ?? "").trim(),
    prLineAmount: parseNumber(getCell(row, ["Purchase requisition line amount", "PR Line Amount"])),
    poLineNumber: getCell(row, ["Purchase order line number", "PO Line Number"]) ?? 0,
    poProductName: String(getCell(row, ["Purchase order product name", "PO Product Name"]) ?? "").trim(),
    poLineAmount: parseNumber(getCell(row, ["Purchase order line amount", "PO Line Amount"])),
    poNumber: String(getCell(row, ["Purchase order number", "PO Number"]) ?? "").trim(),
    poStatus: String(getCell(row, ["Purchase order status", "PO Status"]) ?? "").trim(),
    poOrderer: String(getCell(row, ["Purchase order orderer", "PO Orderer"]) ?? "").trim(),
    contractType: String(getCell(row, ["Purchase order contract type", "Contract Type"]) ?? "").trim(),
    vendorId: String(getCell(row, ["Vendor id", "Vendor ID"]) ?? "").trim(),
    vendorName: String(getCell(row, ["Vendor name", "Vendor Name"]) ?? "").trim(),
  }));
}

/** Parse uploaded All Company PR file. */
function parseAllCompanySheet(ws: XLSX.WorkSheet): RawAllCompanyRow[] {
  const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
  return json.map((row) => ({
    prNumber: String(getCell(row, ["Purchase requisition", "PR Number", "PR Number"]) ?? "").trim(),
    name: String(getCell(row, ["Name", "Item Description"]) ?? "").trim(),
    preparer: String(getCell(row, ["Preparer"]) ?? "").trim(),
    projectId: String(getCell(row, ["Project ID", "Entity", "Data area"]) ?? "").trim(),
    dataArea: String(getCell(row, ["Data area", "Project ID", "Entity"]) ?? "").trim(),
    status: String(getCell(row, ["Status", "PR Status"]) ?? "").trim(),
    createdDate: parseExcelDate(getCell(row, ["Created date", "Created Date"])) ?? "",
    submittedDate: parseExcelDate(getCell(row, ["Submitted date", "Submitted Date"])),
    requisitionPurpose: String(getCell(row, ["Requisition purpose", "Purpose"]) ?? "").trim(),
    costCenter: String(getCell(row, ["Cost center", "Cost Center"]) ?? "").trim(),
    totalAmountUsd: parseNumber(getCell(row, ["Total amount (USD)", "Total USD"])),
    totalAmountIdr: parseNumber(getCell(row, ["Total amount (IDR)", "Total IDR"])),
    pendingApproveDisplay: String(getCell(row, ["Pending approve display", "Pending Approve Display"]) ?? "").trim(),
    pendingApprover: String(getCell(row, ["Pending approver", "Pending Approver"]) ?? "").trim(),
    pendingApproverDueDate: parseExcelDate(getCell(row, ["Pending Approvar Due Date", "Pending Approver Due Date"])),
  }));
}

/** Merge raw monitoring + all company → PurchaseRequisition[] */
function mergeToPurchaseRequisitions(
  allCompany: RawAllCompanyRow[],
  monitoring: RawMonitoringRow[],
): PurchaseRequisition[] {
  // Build map: prNumber → monitoring POs (multi-PO)
  const monitoringByPr = new Map<string, RawMonitoringRow[]>();
  for (const m of monitoring) {
    if (!m.prNumber) continue;
    if (!monitoringByPr.has(m.prNumber)) monitoringByPr.set(m.prNumber, []);
    monitoringByPr.get(m.prNumber)!.push(m);
  }

  // PIC assignment: round-robin dari config.picList jika tidak ada di data
  const prs: PurchaseRequisition[] = [];
  let picIdx = 0;

  for (const ac of allCompany) {
    if (!ac.prNumber) continue;
    const monitoringRows = monitoringByPr.get(ac.prNumber) ?? [];
    const hasPo = monitoringRows.length > 0;

    // Brand origin via heuristic
    const shortText = ac.name;
    const brandOrigin: BrandOrigin = classifyBrandOrigin(shortText);

    // POs
    const poLinked: PurchaseOrder[] = monitoringRows.map((m, idx) => ({
      poNumber: m.poNumber,
      poLineNumber: m.poLineNumber || idx + 1,
      poProductName: m.poProductName || m.prProductName,
      poLineAmount: m.poLineAmount || m.prLineAmount || ac.totalAmountIdr,
      poStatus: (m.poStatus || "Confirmed") as PurchaseOrder["poStatus"],
      poCreatedDate: m.poCreatedDate,
      poOrderer: m.poOrderer || "",
      vendorId: m.vendorId,
      vendorName: m.vendorName,
      contractType: m.contractType,
    }));

    // Lead time
    let leadTimeDays: number | null = null;
    if (hasPo && ac.createdDate) {
      const firstPoDate = monitoringRows
        .map((m) => m.poCreatedDate)
        .filter(Boolean)
        .sort()[0];
      if (firstPoDate) {
        const diff = new Date(firstPoDate).getTime() - new Date(ac.createdDate).getTime();
        leadTimeDays = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
      }
    }

    // Achievement
    let achievement: 100 | 75 | 50 | 25 | 0 | null = null;
    let leadTimeStatus: PurchaseRequisition["leadTimeStatus"];
    if (hasPo && leadTimeDays !== null) {
      const r = calculateAchievement(leadTimeDays, brandOrigin, PETRINDO_CONFIG.slaChina, PETRINDO_CONFIG.slaNonChina);
      achievement = r.achievement;
      leadTimeStatus = r.status;
    } else {
      const sla = brandOrigin === "CHINA" ? PETRINDO_CONFIG.slaChina : PETRINDO_CONFIG.slaNonChina;
      const agingDays = ac.createdDate
        ? Math.floor((new Date(PETRINDO_CONFIG.cutOffDate).getTime() - new Date(ac.createdDate).getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      if (agingDays <= sla) {
        leadTimeStatus = "BELUM_JATEM";
      } else {
        leadTimeStatus = "BELUM_PO";
        achievement = 0;
      }
    }

    // Aging
    const aging = calculateAging(ac.createdDate || PETRINDO_CONFIG.cutOffDate, PETRINDO_CONFIG.cutOffDate);

    // PIC: gunakan monitoring.requester jika ada, jika tidak round-robin
    let pic = PETRINDO_CONFIG.picList[picIdx % PETRINDO_CONFIG.picList.length];
    picIdx += 1;
    // Override: jika monitoring ada requester, pakai requester jika ada di PIC list
    const firstMonitoring = monitoringRows[0];
    if (firstMonitoring && firstMonitoring.requester) {
      const matched = PETRINDO_CONFIG.picList.find((p) =>
        p.toLowerCase().includes(firstMonitoring.requester.toLowerCase().split(" ")[0]),
      );
      if (matched) pic = matched;
    }

    const pr: PurchaseRequisition = {
      prNumber: ac.prNumber,
      name: ac.name,
      preparer: ac.preparer,
      projectId: ac.projectId || ac.dataArea || "UNK",
      dataArea: ac.dataArea || ac.projectId,
      status: (ac.status || "Approved") as PurchaseRequisition["status"],
      createdDate: ac.createdDate || PETRINDO_CONFIG.cutOffDate,
      submittedDate: ac.submittedDate,
      requisitionPurpose: ac.requisitionPurpose || "Stock",
      costCenter: ac.costCenter,
      totalAmountUsd: ac.totalAmountUsd,
      totalAmountIdr: ac.totalAmountIdr,
      pendingApproveDisplay: ac.pendingApproveDisplay,
      pendingApprover: ac.pendingApprover,
      pendingApproverDueDate: ac.pendingApproverDueDate,
      pic,
      brandOrigin,
      hasPo,
      leadTimeDays,
      leadTimeStatus,
      achievement,
      agingDays: aging.days,
      agingCategory: aging.category,
      businessJustification: firstMonitoring?.businessJustification ?? "",
      poLinked,
      poNumbers: poLinked.map((p) => p.poNumber),
      activities: [],
      originalPic: pic,
      reassignedBy: null,
      reassignedAt: null,
      reassignmentReason: null,
    };
    prs.push(pr);
  }

  return prs;
}

export async function parseExcelFiles(
  monitoringFile: ArrayBuffer,
  allCompanyFile: ArrayBuffer,
  monitoringFileName: string,
  allCompanyFileName: string,
): Promise<{ prs: PurchaseRequisition[]; label: string; monitoringCount: number; allCompanyCount: number }> {
  const wbM = XLSX.read(monitoringFile, { type: "array" });
  const wbA = XLSX.read(allCompanyFile, { type: "array" });

  // Try to find the right sheet
  const monitoringSheetName = wbM.SheetNames.find((n) => n.toLowerCase().includes("monitoring")) ?? wbM.SheetNames[0];
  const allCompanySheetName = wbA.SheetNames.find((n) => n.toLowerCase().includes("all company") || n.toLowerCase().includes("all_company") || n.toLowerCase().includes("allcompany")) ?? wbA.SheetNames[0];

  const monitoringWs = wbM.Sheets[monitoringSheetName];
  const allCompanyWs = wbA.Sheets[allCompanySheetName];

  const monitoring = parseMonitoringSheet(monitoringWs);
  const allCompany = parseAllCompanySheet(allCompanyWs);

  const prs = mergeToPurchaseRequisitions(allCompany, monitoring);
  return {
    prs,
    label: `Uploaded: ${monitoringFileName} + ${allCompanyFileName}`,
    monitoringCount: monitoring.length,
    allCompanyCount: allCompany.length,
  };
}
