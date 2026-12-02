"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  PurchaseRequisition,
  ReassignmentLog,
  Filters,
  EntityConfig,
  ReassignmentUser,
} from "./types";
import { generateDemoData } from "./demo-data";
import { PETRINDO_CONFIG } from "./config";

interface DashboardState {
  // Data
  prs: PurchaseRequisition[];
  isDemoData: boolean;
  dataSourceLabel: string;
  cutOffDate: string;
  loaded: boolean;

  // Reassignment log
  reassignmentLog: ReassignmentLog[];

  // Filters
  filters: Filters;

  // Settings — dikelola lewat menu Settings (kode sandi)
  entities: EntityConfig[]; // entity yang dicakup procurement
  picList: string[]; // daftar PIC procurement
  reassignmentUsers: ReassignmentUser[]; // orang yang diberi akses assignment/reassignment
  settingsPasscode: string; // kode sandi akses menu Settings
  reassignmentSession: string | null; // nama user yg sedang login untuk reassignment

  // Actions
  loadDemoData: () => void;
  loadData: (prs: PurchaseRequisition[], label: string) => void;
  resetToDemo: () => void;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  resetFilters: () => void;
  reassignPr: (prNumber: string, toPic: string, reason: string, by: string) => void;
  addRemark: (prNumber: string, message: string, author: string) => void;
  setReassignmentLog: (log: ReassignmentLog[]) => void;
  setFilters: (f: Filters) => void;

  // Settings actions
  addEntity: (code: string, name: string) => string | null;
  updateEntity: (code: string, patch: { code?: string; name?: string }) => string | null;
  deleteEntity: (code: string) => void;
  addPic: (name: string) => string | null;
  updatePic: (oldName: string, newName: string) => string | null;
  deletePic: (name: string) => void;
  addReassignmentUser: (name: string, password: string) => string | null;
  updateReassignmentUser: (id: string, patch: { name?: string; password?: string }) => string | null;
  deleteReassignmentUser: (id: string) => void;
  setSettingsPasscode: (pass: string) => void;
  verifySettingsPasscode: (pass: string) => boolean;
  verifyAssignor: (name: string, password: string) => boolean;
  loginReassignment: (name: string, password: string) => boolean;
  logoutReassignment: () => void;
}

const defaultFilters: Filters = {
  dateFrom: null,
  dateTo: null,
  entity: "all",
  pic: "all",
  search: "",
  status: "all",
};

const defaultEntities: EntityConfig[] = PETRINDO_CONFIG.entities.map((code) => ({
  code,
  name: PETRINDO_CONFIG.entityNames[code] ?? code,
}));

const defaultReassignmentUsers: ReassignmentUser[] = [
  { id: "ru-1", name: "Superadmin", password: "admin123" },
];

/** Normalisasi nomor PR agar "PR/00011712" dan "PR-00011712" dianggap sama. */
function normalizePrNumber(prNumber: string): string {
  return prNumber.toUpperCase().replace(/[\s/-]+/g, "");
}

/**
 * Gabungkan chatter: chatter lama (historical) utuh; chatter baru yang belum
 * ada di history ditambahkan, lalu diurutkan berdasarkan timestamp.
 */
function mergeActivities(
  oldActs: PurchaseRequisition["activities"],
  newActs: PurchaseRequisition["activities"],
): PurchaseRequisition["activities"] {
  if (newActs.length === 0) return oldActs;
  const seen = new Set(oldActs.map((a) => `${a.id}|${a.timestamp}|${a.message}`));
  const merged = [...oldActs];
  for (const a of newActs) {
    const key = `${a.id}|${a.timestamp}|${a.message}`;
    if (!seen.has(key)) {
      merged.push(a);
      seen.add(key);
    }
  }
  return merged.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      prs: [],
      isDemoData: true,
      dataSourceLabel: "Demo Data (2738 PR)",
      cutOffDate: PETRINDO_CONFIG.cutOffDate,
      loaded: false,
      reassignmentLog: [],
      filters: defaultFilters,
      entities: defaultEntities,
      picList: [...PETRINDO_CONFIG.picList],
      reassignmentUsers: defaultReassignmentUsers,
      settingsPasscode: "admin123",
      reassignmentSession: null,

      loadDemoData: () => {
        if (get().prs.length > 0 && get().isDemoData) return; // already loaded
        const data = generateDemoData(get().entities.map((e) => e.code), get().picList);
        set({ prs: data, isDemoData: true, loaded: true, dataSourceLabel: "Demo Data (2738 PR)" });
      },

      loadData: (prs, label) => {
        const state = get();
        // === Historical merge ===
        // Upload baru Monitoring PR-PO + All Company PR tidak menghapus data historis:
        // 1. Activity Chatter yang sudah diisi pada PR sebelumnya TIDAK hilang.
        // 2. Agent (PIC) yang ditunjuk pada data sebelumnya TIDAK berubah —
        //    assignment/reassignment mengacu pada data sebelumnya.
        const oldByNumber = new Map<string, PurchaseRequisition>();
        for (const p of state.prs) oldByNumber.set(normalizePrNumber(p.prNumber), p);
        const merged = prs.map((p) => {
          const old = oldByNumber.get(normalizePrNumber(p.prNumber));
          if (!old) return p;
          return {
            ...p,
            // Agent dari data sebelumnya dipertahankan
            pic: old.pic || p.pic,
            originalPic: old.originalPic || p.originalPic,
            reassignedBy: old.reassignedBy,
            reassignedAt: old.reassignedAt,
            reassignmentReason: old.reassignmentReason,
            // Chatter lama dipertahankan; chatter bawaan data baru digabungkan bila ada
            activities:
              old.activities.length > 0 || p.activities.length > 0
                ? mergeActivities(old.activities, p.activities)
                : p.activities,
          };
        });
        set({
          prs: merged,
          isDemoData: false,
          dataSourceLabel: label,
          filters: defaultFilters,
          loaded: true,
          // Audit trail reassignment juga dipertahankan sebagai history
        });
      },

      resetToDemo: () => {
        const data = generateDemoData(get().entities.map((e) => e.code), get().picList);
        set({
          prs: data,
          isDemoData: true,
          dataSourceLabel: "Demo Data (2738 PR)",
          reassignmentLog: [],
          filters: defaultFilters,
          loaded: true,
        });
      },

      setFilter: (key, value) =>
        set((state) => ({ filters: { ...state.filters, [key]: value } })),

      resetFilters: () => set({ filters: defaultFilters }),

      reassignPr: (prNumber, toPic, reason, by) => {
        const state = get();
        const pr = state.prs.find((p) => p.prNumber === prNumber);
        if (!pr) return;
        const fromPic = pr.pic;
        const now = new Date().toISOString();
        const updatedPrs = state.prs.map((p) =>
          p.prNumber === prNumber
            ? {
                ...p,
                pic: toPic,
                originalPic: p.originalPic === "" ? fromPic : p.originalPic,
                reassignedBy: by,
                reassignedAt: now,
                reassignmentReason: reason,
                activities: [
                  ...p.activities,
                  {
                    id: `act-${Date.now()}`,
                    timestamp: now,
                    author: by,
                    type: "reassignment" as const,
                    message: `Reassigned dari ${fromPic} → ${toPic}. Alasan: ${reason}`,
                  },
                ],
              }
            : p,
        );
        const log: ReassignmentLog = {
          id: `reassign-${Date.now()}`,
          prNumber: prNumber,
          itemName: pr.name,
          fromPic: fromPic,
          toPic: toPic,
          reason: reason,
          reassignedBy: by,
          timestamp: now,
        };
        set({ prs: updatedPrs, reassignmentLog: [log, ...state.reassignmentLog] });
      },

      addRemark: (prNumber, message, author) => {
        const state = get();
        const now = new Date().toISOString();
        const updatedPrs = state.prs.map((p) =>
          p.prNumber === prNumber
            ? {
                ...p,
                activities: [
                  ...p.activities,
                  {
                    id: `act-${Date.now()}`,
                    timestamp: now,
                    author: author,
                    type: "remark" as const,
                    message: message,
                  },
                ],
              }
            : p,
        );
        set({ prs: updatedPrs });
      },

      setReassignmentLog: (log) => set({ reassignmentLog: log }),
      setFilters: (f) => set({ filters: f }),

      // ===== Settings actions =====
      addEntity: (code, name) => {
        const c = code.trim().toUpperCase();
        if (!c) return "Kode entity tidak boleh kosong";
        if (get().entities.some((e) => e.code === c)) return `Entity "${c}" sudah ada`;
        set({ entities: [...get().entities, { code: c, name: name.trim() || c }] });
        return null;
      },

      updateEntity: (code, patch) => {
        const newCode = patch.code?.trim().toUpperCase();
        if (newCode && newCode !== code && get().entities.some((e) => e.code === newCode)) {
          return `Entity "${newCode}" sudah ada`;
        }
        set({
          entities: get().entities.map((e) =>
            e.code === code
              ? { code: newCode ?? e.code, name: patch.name?.trim() || e.name }
              : e,
          ),
        });
        return null;
      },

      deleteEntity: (code) =>
        set({ entities: get().entities.filter((e) => e.code !== code) }),

      addPic: (name) => {
        const n = name.trim();
        if (!n) return "Nama PIC tidak boleh kosong";
        if (get().picList.some((p) => p.toLowerCase() === n.toLowerCase())) {
          return `PIC "${n}" sudah ada`;
        }
        set({ picList: [...get().picList, n] });
        return null;
      },

      updatePic: (oldName, newName) => {
        const n = newName.trim();
        if (!n) return "Nama PIC tidak boleh kosong";
        if (n.toLowerCase() !== oldName.toLowerCase() &&
            get().picList.some((p) => p.toLowerCase() === n.toLowerCase())) {
          return `PIC "${n}" sudah ada`;
        }
        const updatedPrs = get().prs.map((p) => (p.pic === oldName ? { ...p, pic: n } : p));
        set({ picList: get().picList.map((p) => (p === oldName ? n : p)), prs: updatedPrs });
        return null;
      },

      deletePic: (name) => set({ picList: get().picList.filter((p) => p !== name) }),

      addReassignmentUser: (name, password) => {
        const n = name.trim();
        if (!n) return "Nama tidak boleh kosong";
        if (!password) return "Sandi tidak boleh kosong";
        if (get().reassignmentUsers.some((u) => u.name.toLowerCase() === n.toLowerCase())) {
          return `Nama "${n}" sudah terdaftar`;
        }
        const user: ReassignmentUser = {
          id: `ru-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: n,
          password,
        };
        set({ reassignmentUsers: [...get().reassignmentUsers, user] });
        return null;
      },

      updateReassignmentUser: (id, patch) => {
        const target = get().reassignmentUsers.find((u) => u.id === id);
        if (!target) return "User tidak ditemukan";
        if (patch.name !== undefined) {
          const n = patch.name.trim();
          if (!n) return "Nama tidak boleh kosong";
          if (
            n.toLowerCase() !== target.name.toLowerCase() &&
            get().reassignmentUsers.some((u) => u.name.toLowerCase() === n.toLowerCase())
          ) {
            return `Nama "${n}" sudah terdaftar`;
          }
        }
        if (patch.password !== undefined && !patch.password) {
          return "Sandi tidak boleh kosong";
        }
        set({
          reassignmentUsers: get().reassignmentUsers.map((u) =>
            u.id === id
              ? { ...u, name: patch.name?.trim() || u.name, password: patch.password || u.password }
              : u,
          ),
        });
        // Sinkronkan session bila user yang sedang login diubah namanya
        const session = get().reassignmentSession;
        if (session && session.toLowerCase() === target.name.toLowerCase() && patch.name) {
          set({ reassignmentSession: patch.name.trim() });
        }
        return null;
      },

      deleteReassignmentUser: (id) => {
        const target = get().reassignmentUsers.find((u) => u.id === id);
        set({ reassignmentUsers: get().reassignmentUsers.filter((u) => u.id !== id) });
        if (target && get().reassignmentSession?.toLowerCase() === target.name.toLowerCase()) {
          set({ reassignmentSession: null });
        }
      },

      setSettingsPasscode: (pass) => set({ settingsPasscode: pass }),

      verifySettingsPasscode: (pass) => pass === get().settingsPasscode,

      verifyAssignor: (name, password) => {
        const n = name.trim().toLowerCase();
        return get().reassignmentUsers.some(
          (u) => u.name.toLowerCase() === n && u.password === password,
        );
      },

      loginReassignment: (name, password) => {
        const ok = get().verifyAssignor(name, password);
        if (ok) set({ reassignmentSession: name.trim() });
        return ok;
      },

      logoutReassignment: () => set({ reassignmentSession: null }),
    }),
    {
      name: "petrindo-erp-storage",
      // Persist reassignmentLog, filters & pengaturan Settings (bukan prs agar storage tidak masif)
      partialize: (state) => ({
        reassignmentLog: state.reassignmentLog,
        filters: state.filters,
        entities: state.entities,
        picList: state.picList,
        reassignmentUsers: state.reassignmentUsers,
        settingsPasscode: state.settingsPasscode,
        reassignmentSession: state.reassignmentSession,
      }),
      skipHydration: true,
    },
  ),
);

// Memoized selector helpers — these are pure functions, components use useMemo to call them.
import { useMemo } from "react";
import type {
  KpiSummary,
  PicPerformance,
  EntitySummary,
  BottleneckSummary,
  BottleneckPicRow,
  BottleneckPrRow,
} from "./types";

export function useFilteredPrs(): PurchaseRequisition[] {
  const prs = useDashboardStore((s) => s.prs);
  const filters = useDashboardStore((s) => s.filters);
  return useMemo(() => {
    return prs.filter((p) => {
      if (filters.dateFrom && p.createdDate < filters.dateFrom) return false;
      if (filters.dateTo && p.createdDate > filters.dateTo) return false;
      if (filters.entity !== "all" && p.projectId !== filters.entity) return false;
      if (filters.pic !== "all" && p.pic !== filters.pic) return false;
      if (filters.status === "with_po" && !p.hasPo) return false;
      if (filters.status === "outstanding" && p.hasPo) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !p.prNumber.toLowerCase().includes(q) &&
          !p.name.toLowerCase().includes(q) &&
          !p.preparer.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [prs, filters]);
}

export function useKpi(): KpiSummary {
  const prs = useFilteredPrs();
  return useMemo(() => {
    const uniquePr = new Set(prs.map((p) => p.prNumber.split("-").slice(0, 3).join("-"))).size;
    const prWithPo = prs.filter((p) => p.hasPo).length;
    const prOutstanding = prs.filter((p) => !p.hasPo).length;
    const outstandingValueIdr = prs.filter((p) => !p.hasPo).reduce((s, p) => s + p.totalAmountIdr, 0);
    const totalPoValueIdr = prs
      .filter((p) => p.hasPo)
      .reduce((s, p) => s + p.poLinked.reduce((a, b) => a + b.poLineAmount, 0), 0);
    const consideredForSr = prs.filter((p) => p.leadTimeStatus !== "BELUM_JATEM");
    const sr = consideredForSr.length === 0
      ? 0
      : (consideredForSr.reduce((s, p) => s + (p.achievement ?? 0), 0) / consideredForSr.length);
    const leadTimeList = prs.filter((p) => p.leadTimeDays !== null).map((p) => p.leadTimeDays as number);
    const avgLeadTimeDays =
      leadTimeList.length === 0 ? null : leadTimeList.reduce((a, b) => a + b, 0) / leadTimeList.length;
    const avgAgingDays = prs.length === 0 ? 0 : prs.reduce((s, p) => s + p.agingDays, 0) / prs.length;
    return {
      totalPr: prs.length,
      uniquePr,
      prWithPo,
      prOutstanding,
      outstandingValueIdr,
      serviceRatio: sr,
      avgLeadTimeDays,
      avgAgingDays,
      totalPoValueIdr,
    };
  }, [prs]);
}

export function usePicPerformance(): PicPerformance[] {
  const prs = useFilteredPrs();
  const reassignmentLog = useDashboardStore((s) => s.reassignmentLog);
  const picList = useDashboardStore((s) => s.picList);
  return useMemo(() => {
    const map = new Map<string, PicPerformance>();
    const reassignCountMap = new Map<string, number>();
    reassignmentLog.forEach((r) => {
      reassignCountMap.set(r.toPic, (reassignCountMap.get(r.toPic) ?? 0) + 1);
    });
    for (const pic of picList) {
      map.set(pic, {
        pic,
        totalPr: 0,
        prWithPo: 0,
        prOutstanding: 0,
        outstandingValueIdr: 0,
        outstandingPct: 0,
        avgAgingDays: 0,
        reassignCount: reassignCountMap.get(pic) ?? 0,
      });
    }
    for (const p of prs) {
      const perf = map.get(p.pic) ?? map.get(picList[0])!;
      perf.totalPr += 1;
      if (p.hasPo) perf.prWithPo += 1;
      else {
        perf.prOutstanding += 1;
        perf.outstandingValueIdr += p.totalAmountIdr;
      }
      perf.avgAgingDays += p.agingDays;
    }
    const result = Array.from(map.values());
    for (const perf of result) {
      perf.outstandingPct = perf.totalPr === 0 ? 0 : (perf.prOutstanding / perf.totalPr) * 100;
      perf.avgAgingDays = perf.totalPr === 0 ? 0 : Math.round(perf.avgAgingDays / perf.totalPr);
    }
    return result.sort((a, b) => b.prOutstanding - a.prOutstanding);
  }, [prs, reassignmentLog, picList]);
}

export function useEntitySummary(): EntitySummary[] {
  const prs = useFilteredPrs();
  const entities = useDashboardStore((s) => s.entities);
  return useMemo(() => {
    const map = new Map<string, EntitySummary>();
    for (const e of entities) {
      map.set(e.code, { entity: e.code, totalPr: 0, prWithPo: 0, prOutstanding: 0, outstandingValueIdr: 0, outstandingPct: 0 });
    }
    for (const p of prs) {
      const s = map.get(p.projectId);
      if (!s) continue;
      s.totalPr += 1;
      if (p.hasPo) s.prWithPo += 1;
      else {
        s.prOutstanding += 1;
        s.outstandingValueIdr += p.totalAmountIdr;
      }
    }
    const result = Array.from(map.values());
    for (const s of result) {
      s.outstandingPct = s.totalPr === 0 ? 0 : (s.prOutstanding / s.totalPr) * 100;
    }
    return result.sort((a, b) => b.totalPr - a.totalPr);
  }, [prs, entities]);
}

export function useAgingDistribution() {
  const prs = useFilteredPrs();
  const entities = useDashboardStore((s) => s.entities);
  return useMemo(() => {
    const outstanding = prs.filter((p) => !p.hasPo);
    return entities.map((e) => {
      const entityPrs = outstanding.filter((p) => p.projectId === e.code);
      const normal = entityPrs.filter((p) => p.agingCategory === "<30 Normal").length;
      const warning = entityPrs.filter((p) => p.agingCategory === "30-60 Warning").length;
      const critical = entityPrs.filter((p) => p.agingCategory === "60-90 Critical").length;
      const overdue = entityPrs.filter((p) => p.agingCategory === ">90 Overdue").length;
      return { entity: e.code, normal, warning, critical, overdue, total: normal + warning + critical + overdue };
    });
  }, [prs, entities]);
}

export function useAchievementDistribution() {
  const prs = useFilteredPrs();
  return useMemo(() => {
    const considered = prs.filter((p) => p.leadTimeStatus !== "BELUM_JATEM");
    const counts: Record<string, number> = { "100%": 0, "75%": 0, "50%": 0, "25%": 0, "0%": 0 };
    for (const p of considered) {
      const key = String(p.achievement ?? 0) + "%";
      counts[key] = (counts[key] ?? 0) + 1;
    }
    const colors: Record<string, string> = {
      "100%": "#10b981",
      "75%": "#84cc16",
      "50%": "#f59e0b",
      "25%": "#f97316",
      "0%": "#ef4444",
    };
    return Object.entries(counts).map(([level, count]) => ({ level, count, color: colors[level] ?? "#94a3b8" }));
  }, [prs]);
}

export function useLeadTimeTrend() {
  const prs = useFilteredPrs();
  return useMemo(() => {
    const ID_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const buckets: Record<string, number> = {};
    const months: string[] = [];
    for (let m = 0; m < 11; m++) {
      const key = ID_MONTHS_SHORT[m];
      months.push(key);
      buckets[key] = 0;
    }
    for (const p of prs) {
      const d = new Date(p.createdDate);
      if (d.getFullYear() === 2026) {
        const key = ID_MONTHS_SHORT[d.getMonth()];
        buckets[key] = (buckets[key] ?? 0) + 1;
      }
    }
    return months.map((m) => ({ bucket: m, count: buckets[m] ?? 0 }));
  }, [prs]);
}

/**
 * Analisa bottleneck berdasarkan update chatter dari PIC procurement.
 * - chatter = activity bertipe "remark" pada Activity Chatter PR.
 * - "hari sejak update" = cut-off date − chatter terakhir (null bila belum pernah update).
 * - PR masuk daftar bottleneck bila punya minimal satu indikasi bottleneck.
 */
export function computeBottleneck(
  prs: PurchaseRequisition[],
  picList: string[],
  cutOffDate: string,
): BottleneckSummary {
  const cutoffMs = new Date(cutOffDate + "T00:00:00Z").getTime();
    const DAY_MS = 86_400_000;

    const lastRemarkPerPr = new Map<string, { ts: string; message: string; author: string }>();
    const chatterCountPerPr = new Map<string, number>();
    const chatterCountPerPic = new Map<string, number>();
    for (const p of prs) {
      const remarks = p.activities.filter((a) => a.type === "remark");
      chatterCountPerPr.set(p.prNumber, remarks.length);
      for (const a of remarks) {
        chatterCountPerPic.set(a.author, (chatterCountPerPic.get(a.author) ?? 0) + 1);
      }
      const last = remarks[remarks.length - 1];
      if (last) lastRemarkPerPr.set(p.prNumber, { ts: last.timestamp, message: last.message, author: last.author });
    }

    function daysSince(ts: string | null): number | null {
      if (!ts) return null;
      const ms = cutoffMs - new Date(ts).getTime();
      return Math.max(0, Math.floor(ms / DAY_MS));
    }

    // ===== Per PIC =====
    const picRows: BottleneckPicRow[] = picList.map((pic) => {
      const own = prs.filter((p) => p.pic === pic);
      const outstanding = own.filter((p) => !p.hasPo);
      const withoutUpdate = outstanding.filter((p) => (chatterCountPerPr.get(p.prNumber) ?? 0) === 0);
      const dayList = outstanding
        .map((p) => daysSince(lastRemarkPerPr.get(p.prNumber)?.ts ?? null))
        .filter((d): d is number => d !== null);
      const lastActTs = own
        .flatMap((p) => p.activities.filter((a) => a.type === "remark").map((a) => a.timestamp))
        .sort()
        .pop() ?? null;
      return {
        pic,
        totalPr: own.length,
        prOutstanding: outstanding.length,
        chatterCount: chatterCountPerPic.get(pic) ?? 0,
        prWithoutUpdate: withoutUpdate.length,
        avgDaysSinceUpdate:
          dayList.length === 0
            ? null
            : Math.round(dayList.reduce((a, b) => a + b, 0) / dayList.length),
        lastActivityAt: lastActTs,
        outstandingValueIdr: outstanding.reduce((s, p) => s + p.totalAmountIdr, 0),
      };
    });
    picRows.sort((a, b) => b.prWithoutUpdate - a.prWithoutUpdate || b.prOutstanding - a.prOutstanding);

    // ===== Per PR =====
    const prRows: BottleneckPrRow[] = [];
    for (const p of prs) {
      const reasons: string[] = [];
      const lastRemark = lastRemarkPerPr.get(p.prNumber) ?? null;
      const since = daysSince(lastRemark?.ts ?? null);

      if (!p.hasPo && p.leadTimeStatus === "BELUM_PO") {
        reasons.push("Lewat SLA belum dibuatkan PO");
      }
      if (!p.hasPo && p.pendingApprover) {
        reasons.push(`Tertahan approval (${p.pendingApprover})`);
      }
      if (p.hasPo && p.leadTimeStatus === "OVERDUE") {
        reasons.push("Commitment PO overdue");
      }
      if (since === null && p.agingDays >= 30) {
        reasons.push("Belum ada update chatter dari PIC");
      } else if (since !== null && since >= 14) {
        reasons.push("Tanpa update chatter ≥ 14 hari");
      }
      if (p.agingDays >= 90) {
        reasons.push("Aging PR ≥ 90 hari");
      }

      if (reasons.length === 0) continue;

      const critical = p.agingDays >= 90 || p.leadTimeStatus === "BELUM_PO" || p.leadTimeStatus === "OVERDUE";
      const warning = p.agingDays >= 60 || (since !== null && since >= 14) || (since === null && p.agingDays >= 30);
      prRows.push({
        prNumber: p.prNumber,
        itemName: p.name,
        entity: p.projectId,
        pic: p.pic,
        status: p.leadTimeStatus,
        agingDays: p.agingDays,
        agingCategory: p.agingCategory,
        chatterCount: chatterCountPerPr.get(p.prNumber) ?? 0,
        daysSinceLastUpdate: since,
        lastActivityMessage: lastRemark?.message ?? null,
        reasons,
        severity: critical ? "critical" : warning ? "warning" : "watch",
        amountIdr: p.totalAmountIdr,
      });
    }
    prRows.sort((a, b) => {
      const rank = { critical: 0, warning: 1, watch: 2 } as const;
      if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
      return b.agingDays - a.agingDays;
    });

    const prWithoutAnyUpdate = prs.filter((p) => (chatterCountPerPr.get(p.prNumber) ?? 0) === 0).length;
    const overdueCount = prRows.filter((r) => r.reasons.includes("Commitment PO overdue") || r.reasons.includes("Lewat SLA belum dibuatkan PO")).length;
    const totalChatter = Array.from(chatterCountPerPr.values()).reduce((a, b) => a + b, 0);

    return {
      pics: picRows,
      prs: prRows,
      totalBottleneck: prRows.length,
      prWithoutAnyUpdate,
      overdueCount,
      avgChatterPerPr: prs.length === 0 ? 0 : totalChatter / prs.length,
    };
}

export function useBottleneck(): BottleneckSummary {
  const prs = useFilteredPrs();
  const picList = useDashboardStore((s) => s.picList);
  const cutOffDate = useDashboardStore((s) => s.cutOffDate);
  return useMemo(() => computeBottleneck(prs, picList, cutOffDate), [prs, picList, cutOffDate]);
}
