/**
 * Uji logika historical merge + export Excel di luar browser (bun).
 * Jalankan: bun /home/z/my-project/scripts/test-export.ts
 */
import { useDashboardStore } from "../workspace/src/lib/store";
import { exportDashboardExcel } from "../workspace/src/lib/export-excel";

const s0 = useDashboardStore.getState();
s0.resetToDemo();
const s = useDashboardStore.getState();

// 1. Pilih satu PR, beri chatter + reassignment
const pr0 = s.prs[0];
console.log("PR uji:", pr0.prNumber, "PIC awal:", pr0.pic);
useDashboardStore.getState().addRemark(pr0.prNumber, "Sedang menunggu approval manager", pr0.pic);
useDashboardStore.getState().reassignPr(pr0.prNumber, s.picList[3], "Beban kerja berlebih", "Superadmin");
const afterFirst = useDashboardStore
  .getState()
  .prs.find((p) => p.prNumber === pr0.prNumber)!;
console.log("PASS 1 — PIC setelah reassign:", afterFirst.pic, "| chatter:", afterFirst.activities.length);

// 2. Simulasi upload baru Monitoring PR-PO + All Company PR:
//    PR yang sama (nomor sama) tapi PIC = assignment asli dari Excel & tanpa chatter.
//    Ini meniru kondisi nyata: file Excel baru dengan nomor PR yang sudah ada.
const fresh = useDashboardStore.getState().prs.map((p) => ({
  ...p,
  pic: p.originalPic || p.pic,
  originalPic: p.originalPic || p.pic,
  reassignedBy: null,
  reassignedAt: null,
  reassignmentReason: null,
  activities: [],
}));
useDashboardStore.getState().loadData(fresh, "Upload baru (simulasi)");
const afterUpload = useDashboardStore
  .getState()
  .prs.find((p) => p.prNumber === pr0.prNumber);
const logAfter = useDashboardStore.getState().reassignmentLog;
console.log("PASS 2 — PIC setelah upload baru:", afterUpload?.pic, "| chatter:", afterUpload?.activities.length, "| reassignedBy:", afterUpload?.reassignedBy);
console.log("PASS 2 — audit trail masih ada:", logAfter.length > 0, `(${logAfter.length} entri)`);

const okPic = afterUpload?.pic === s.picList[3];
const okChatter = (afterUpload?.activities.length ?? 0) >= 2;
const okLog = logAfter.length > 0;
console.log(okPic && okChatter && okLog ? "HISTORICAL MERGE: OK ✔" : "HISTORICAL MERGE: GAGAL ✘");

// 3. Export Excel 4 sheet
const st = useDashboardStore.getState();
const fname = exportDashboardExcel({
  prs: st.prs,
  entities: st.entities,
  picList: st.picList,
  reassignmentLog: st.reassignmentLog,
  cutOffDate: st.cutOffDate,
  dataSourceLabel: st.dataSourceLabel,
  filters: st.filters,
});
console.log("EXPORT:", fname);
