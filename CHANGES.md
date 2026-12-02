# Perubahan Petrindo — PR Monitoring Dashboard

Dokumen ini merangkum permintaan perbaikan yang telah diimplementasikan beserta lokasi kodenya.

---

# RONDE 2 — Historical, Bottleneck, Author Chatter, Export Excel

## 1. Historical — upload baru tidak mengulangi pengisian dari awal
Implementasi di `loadData()` pada `src/lib/store.ts`:
- **Activity Chatter**: chatter lama pada PR yang sama tidak hilang saat upload baru. Contoh: PR/00011712 yang sudah punya chatter tetap menyimpan seluruh history-nya (chatter bawaan file baru digabungkan tanpa duplikat).
- **Agent (PIC)**: PIC yang di-tunjuk/di-reassign pada data sebelumnya **tidak berubah** — assignment mengacu pada data Monitoring PR-PO & All Company PR sebelumnya (termasuk metadata `originalPic`, `reassignedBy`, `reassignedAt`, `reassignmentReason`).
- Pencocokan PR memakai normalisasi nomor (`PR/00011712` ≡ `PR-00011712`).
- Audit trail reassignment (log) juga dipertahankan.
- Diuji via skrip: chatter (2 entri) + PIC hasil reassignment tetap utuh setelah upload baru. Skrip: `scripts/test-export.ts`.

## 2. Analisa Bottleneck (menu baru di sidebar)
- Hook/pure-fn: `useBottleneck` + `computeBottleneck` di `src/lib/store.ts`; panel: `src/components/BottleneckPanel.tsx`.
- Basis analisa: **update chatter dari PIC procurement** (activity bertipe "remark").
- KPI: jumlah PR bottleneck, PR belum pernah di-update chatter, lewat SLA/overdue, rata-rata chatter per PR.
- Tabel per PIC: PR ditangani, outstanding, chatter dibuat, PR tanpa update, rata-rata hari sejak update, nilai outstanding, waktu update terakhir.
- Tabel per PR: severity (critical/warning/watch), status, aging, jumlah chatter, hari tanpa update, alasan bottleneck (lewat SLA belum PO, tertahan approval, commitment PO overdue, belum ada update chatter, tanpa update ≥ 14 hari, aging ≥ 90 hari), isi chatter terakhir.

## 3. Author Activity Chatter = PIC PR
- `WorkspacePanel`: input author bebas dihapus; author otomatis = **PIC PR yang di-assignment** (badge terkunci di samping kolom remark), `addRemark(prNumber, message, pic)`.

## 4. Tombol Export Excel (1 file, 4 sheet)
- Tombol **Export Excel** di Header (`src/components/Header.tsx`) + lib `src/lib/export-excel.ts` (SheetJS).
- Sheet yang dihasilkan: **Dashboard** (KPI, achievement, trend bulanan, audit reassignment), **Distribusi PR** (ringkasan entity, aging distribution, performa PIC), **Bottleneck** (ringkasan + per PIC + detail PR), **PR Outstanding Detail**.
- Export mengikuti filter global yang sedang aktif; nama file `Petrindo-PR-Report-<cut-off>.xlsx`.

## 5. Sheet PR Outstanding Detail
- Struktur dipelajari dari `upload/Draft Laporan Distribusi PIC Procurement.xlsx` (template VLOOKUP): kolom **PR Number, Entity, PIC, PR Date, Status, Amount (IDR), Name/Item, Preparer, PO Number, PO Status, Has PO?, Aging (Days), Aging Category, Business Justification, Keterangan Progress**.
- Diisi dari data PR outstanding (belum PO); kolom Keterangan Progress berisi chatter terakhir (`[tanggal] author: pesan`) atau keterangan reassignment / "Belum ada update dari PIC".
- File export terverifikasi: 4 sheet, 2.476 baris outstanding pada demo data.

## 6. Preview Z.AI
- Seluruh project (package.json, src/, public/, prisma/, db/, .zscripts/, dll.) dipasang di root `/home/z/my-project/` sehingga preview Z.AI dapat menjalankan `bun install && bun run dev/build` langsung dari root. `tsconfig.json` root meng-exclude `skills/`, `workspace/`, `scripts/`, `download/`, `upload/`.

---

# RONDE 1 — Sidebar, Settings, Keamanan, Tema

## 1. Pelajaran kode lampiran
Kode workspace Next.js 16 (App Router) + React 19 + Tailwind 4 + shadcn/ui + Zustand dipelajari sebelum perubahan:
- `src/app/page.tsx` — halaman utama dengan Tabs horizontal (dashboard, distribusi, workspace, outstanding, reassignment)
- `src/lib/store.ts` — Zustand store + persist localStorage (reassignmentLog, filters)
- `src/lib/config.ts` — konfigurasi entity (14) & PIC (15), logika SLA/achievement
- `src/components/*` — Header, FilterBar, Charts, WorkspacePanel (Change Agent), ReassignmentPanel

## 2. Menu Dashboard s/d Reassignment pindah ke sidebar kiri
- Baru: `src/components/Sidebar.tsx` (`SidebarNav` + tipe `MainView`) — Dashboard, Distribusi PR, Workspace Staff, Outstanding by Item, Reassignment, Settings.
- `src/app/page.tsx` ditulis ulang: layout `<Header/> <aside kiri> <main>`, tanpa Tabs atas.
- Responsif: di layar < lg sidebar menjadi drawer (Sheet) lewat tombol "Buka menu" di Header.

## 3. Menu Settings (baru)
- Baru: `src/components/SettingsPanel.tsx` dengan 4 kartu:
  1. **List Procurement (PIC)** — add / edit / delete PIC (`addPic`, `updatePic`, `deletePic` di `src/lib/store.ts`).
  2. **Entity yang di-cover Procurement** — add / edit / delete entity dengan kode + nama (`addEntity`, `updateEntity`, `deleteEntity`). Daftar ini langsung dipakai FilterBar, ringkasan entity, distribusi aging, dan demo data.
  3. **Akses Assignment & Reassignment PR** — Super admin menambah/mengedit/menghapus nama berikut kata sandinya (`addReassignmentUser`, `updateReassignmentUser`, `deleteReassignmentUser`).
  4. **Ganti Kode Sandi Settings** — mengganti kode sandi akses menu Settings.
- State baru di store: `entities`, `picList`, `reassignmentUsers`, `settingsPasscode`, `reassignmentSession` (semua di-persist).

## 4. Settings hanya bisa diakses dengan kode sandi
- Gate kode sandi di `SettingsPanel` (salah → pesan error). **Kode sandi default: `admin123`**, dapat diganti pada kartu "Ganti Kode Sandi Settings".

## 5. Change Agent hanya oleh orang yang diatur
- Dialog Change Agent di `WorkspacePanel` kini wajib memilih nama dari daftar akses + memasukkan kata sandi; diverifikasi `verifyAssignor()` sebelum reassign diproses. Sandi salah → ditolak. Jika belum ada orang yang diatur, dialog menampilkan instruksi untuk menambahkannya di Settings.

## 6. Menu Reassignment hanya dengan kata sandi
- Gate login di `ReassignmentPanel`: pilih nama + kata sandi (`loginReassignment`). Sesi tersimpan (`reassignmentSession`) dan bisa ditutup dengan tombol "Keluar".

## 7. Info siapa yang mereassign PR
- `reassignPr` mencatat `reassignedBy` = nama pemilik sandi yang dipakai. Kolom **Reassigned By** pada Audit Trail menampilkannya; baris milik user yang sedang login ditandai "(Anda)". Banner identitas juga ditampilkan di atas panel.

## 8. Origin Brand dihilangkan
- Filter "Origin Brand" dihapus dari `FilterBar`, chart "Distribusi Origin Brand" (`OriginPieChart`) dihapus, badge CN/Non-CN dan info "Brand Origin" dihapus dari WorkspacePanel.
- Klasifikasi internal tetap ada hanya sebagai dasar perhitungan SLA (China 7 hari / Non-China 2 hari) — tidak tampil di UI.

## 9. Judul "Petrindo"
- `layout.tsx` (metadata), `Header.tsx`, footer di `page.tsx`, komentar CSS: "PETRINDO MINI ERP" → "Petrindo".

## 10. Tombol mode gelap / terang
- Baru: `src/components/ThemeToggle.tsx` di Header. Tema tersimpan di localStorage (`petrindo-theme`), script anti-flash di `layout.tsx`. Default: gelap.

## 11. Tema warna Petrindo Jaya Kreasi
- `globals.css` ditulis ulang: palet teal/petrol blue `#006080` (utama), oranye `#e08000`, hijau `#60a020` (diambil dari logo `public/petrindo-logo.png`).
- Skala utilitas baru `brand-*` (teal) dan `accent2-*` (oranye); seluruh kelas emerald/purple/sky diganti ke warna brand.
- Keduanya tersedia untuk mode terang dan gelap; chart (recharts) memakai CSS variable agar ikut tema.

## Perbaikan teknis tambahan
- Tipe `Filters.origin` dihapus; `RawMonitoringRow`/`RawAllCompanyRow` (excel-parser) diperbaiki agar `string | null`.
- `tsconfig.json`: `examples/` di-exclude (kode contoh bawaan, socket.io tidak terpakai).
- `demo-data.ts` menerima daftar entity/PIC dinamis dari Settings.
- Verifikasi: `tsc --noEmit` bersih, `eslint src/` bersih, `next build` sukses, dan alur UI diuji di browser (sidebar, tema, gate Settings/Reassignment, Change Agent salah/benar, audit trail, drawer mobile).

## Kredensial awal (ganti setelah deploy)
| Akses | Nilai default |
| --- | --- |
| Kode sandi menu Settings | `admin123` |
| User reassignment bawaan | `Superadmin` / sandi `admin123` |
