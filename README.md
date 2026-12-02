# Petrindo Mini ERP — PR Monitoring & Reassignment

Aplikasi web internal Petrindo (Petrindo Jaya Kreasi) untuk **monitoring PR–PO berbasis SLA**, distribusi PIC procurement, aging distribution SCM standard, analisis **Bottleneck**, dan **manual reassignment** PIC.

## Fitur Utama

- **Monitoring PR–PO & ALL Company PR** — upload file Excel (Monitoring PR - PO dan ALL Company PR) dengan parser kolom fleksibel.
- **Historical merge per nomor PR** — upload data baru TIDAK menghapus riwayat: Activity Chatter per PR dan Agent yang sudah ditetapkan tetap dipertahankan; data reassignment mengacu pada data Monitoring PR - PO dan ALL Company PR sebelumnya.
- **Activity Chatter per PR** — komentar/audit aktivitas per PR; **Author Name chatter otomatis memakai nama PIC PR yang sudah di-assign**.
- **Reassignment Agent** — hanya bisa diakses personel berwenang (gate password), semua perubahan tercatat (audit operator + timestamp).
- **Bottleneck Analysis** — identifikasi hambatan berdasarkan update chatter PIC procurement.
- **Dashboard** — KPI, distribusi status, aging, performa agent.
- **Export Excel (1 file, multi-sheet)**: Dashboard, Distribusi PR, Bottleneck Analysis, PR Outstanding Detail (mengikuti format "Draft Laporan Distribusi PIC Procurement").
- **Settings** (gate password) — kelola Entity/Company, personel berwenang reassignment, ganti password.
- **UI** — menu di sidebar kiri, tema gelap/terang, warna tema Petrindo Jaya Kreasi, judul "Petrindo".

## Teknologi

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Recharts (visualisasi)
- Prisma + SQLite (db/custom.db, dibuat saat runtime)
- SheetJS (xlsx) untuk parsing & export Excel

## Menjalankan

```bash
bun install        # atau npm install
bunx prisma db push
bun dev            # http://localhost:3000
```

> **Catatan:** folder `src/components/ui/` berisi primitif shadcn/ui standar. Jika folder tersebut belum ada (misal setelah clone), regenerasi dengan:
> ```bash
> bunx shadcn@latest add button card badge table tabs dialog alert-dialog input label select switch separator skeleton scroll-area tooltip avatar progress dropdown-menu sheet popover command sonner
> ```

## Struktur

```
src/
  app/            # halaman & API route Next.js
  components/     # panel fitur (Workspace, Reassignment, Bottleneck, Settings, dst.)
  lib/            # store, parser Excel, export Excel, tipe data, konfigurasi
prisma/schema.prisma
```

## Upload Data & Keamanan

- Menu **Settings** dan **Reassignment** dilindungi password (dikelola di Settings).
- Data chatter & assignment tersimpan persisten; mengganti file Excel tidak mereset riwayat PR yang sudah ada.

## Lisensi

Penggunaan internal Petrindo.
