"use client";

import Image from "next/image";
import { Upload, RotateCcw, Database, Menu, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDashboardStore, useFilteredPrs } from "@/lib/store";
import { formatDateLong } from "@/lib/config";
import { useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { parseExcelFiles } from "@/lib/excel-parser";
import { exportDashboardExcel } from "@/lib/export-excel";

export function Header({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { dataSourceLabel, isDemoData, resetToDemo, loadData, cutOffDate, entities, picList, reassignmentLog, filters } =
    useDashboardStore();
  const { toast } = useToast();
  const filteredPrs = useFilteredPrs();
  const [exporting, setExporting] = useState(false);
  const monitoringInput = useRef<HTMLInputElement>(null);
  const allCompanyInput = useRef<HTMLInputElement>(null);
  const [pendingMonitoring, setPendingMonitoring] = useState<File | null>(null);

  async function handleMonitoringFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingMonitoring(file);
    toast({
      title: "File Monitoring PR-PO dipilih",
      description: `${file.name} — silakan pilih file All Company PR`,
    });
    setTimeout(() => allCompanyInput.current?.click(), 600);
  }

  async function handleAllCompanyFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !pendingMonitoring) return;
    toast({
      title: "Memproses Excel...",
      description: "Merging Monitoring + All Company PR",
    });
    try {
      const mBuf = await pendingMonitoring.arrayBuffer();
      const aBuf = await file.arrayBuffer();
      const { prs, label, monitoringCount, allCompanyCount } = await parseExcelFiles(
        mBuf,
        aBuf,
        pendingMonitoring.name,
        file.name,
      );
      loadData(prs, label);
      toast({
        title: "Excel berhasil di-load",
        description: `Monitoring: ${monitoringCount} rows · All Company: ${allCompanyCount} rows · Total merged: ${prs.length} PR`,
      });
    } catch (err: any) {
      toast({
        title: "Gagal memproses Excel",
        description: err.message ?? "Unknown error",
        variant: "destructive",
      });
    } finally {
      setPendingMonitoring(null);
      if (monitoringInput.current) monitoringInput.current.value = "";
      if (allCompanyInput.current) allCompanyInput.current.value = "";
    }
  }

  /** Export Dashboard + Distribusi PR + Bottleneck + PR Outstanding Detail ke 1 file Excel. */
  function handleExport() {
    if (filteredPrs.length === 0) {
      toast({
        title: "Tidak ada data untuk di-export",
        description: "Muat data terlebih dahulu atau ubah filter.",
        variant: "destructive",
      });
      return;
    }
    setExporting(true);
    try {
      const filename = exportDashboardExcel({
        prs: filteredPrs,
        entities,
        picList,
        reassignmentLog,
        cutOffDate,
        dataSourceLabel,
        filters,
      });
      toast({
        title: "Export Excel berhasil",
        description: `${filename} — 4 sheet: Dashboard, Distribusi PR, Bottleneck, PR Outstanding Detail.`,
      });
    } catch (err: any) {
      toast({
        title: "Gagal export Excel",
        description: err.message ?? "Unknown error",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-card/70 backdrop-blur-md">
      <div className="flex h-16 items-center gap-4 px-4 md:px-6">
        {/* Tombol menu mobile (sidebar di layar kecil) */}
        <Button
          size="sm"
          variant="outline"
          onClick={onOpenMenu}
          className="lg:hidden bg-secondary/40 border-border/50 hover:bg-secondary/60 px-2"
          title="Buka menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        {/* Logo + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative h-10 w-10 rounded-lg bg-white/95 p-1 shrink-0 shadow-md">
            <Image
              src="/logo.svg"
              alt="Petrindo Logo"
              fill
              className="object-contain p-0.5"
              sizes="40px"
              priority
            />
          </div>
          <div className="hidden sm:block min-w-0">
            <h1 className="text-sm font-semibold tracking-tight text-foreground truncate">
              Petrindo
            </h1>
            <p className="text-[11px] text-muted-foreground truncate">
              PR Monitoring Dashboard · Procurement Department
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Data Source badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/40 border border-border/50">
            <Database className="h-3.5 w-3.5 text-brand-500 dark:text-brand-400" />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Data Source</span>
              <span className="text-xs font-medium">{dataSourceLabel}</span>
            </div>
          </div>

          {/* Cut-off badge */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/40 border border-border/50">
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Cut-off</span>
              <span className="text-xs font-medium">
                {formatDateLong(cutOffDate)}
              </span>
            </div>
          </div>

          {/* Toggle mode gelap / terang */}
          <ThemeToggle />

          {/* Export Excel — Dashboard, Distribusi PR, Bottleneck, PR Outstanding Detail */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleExport}
            disabled={exporting || filteredPrs.length === 0}
            title="Export Dashboard, Distribusi PR, Bottleneck & PR Outstanding Detail ke 1 file Excel"
            className="bg-brand-500/10 border-brand-500/30 text-brand-600 dark:text-brand-400 hover:bg-brand-500/20"
          >
            <FileSpreadsheet className="h-4 w-4 mr-1.5" />
            Export Excel
          </Button>

          {/* Upload dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="bg-secondary/40 border-border/50 hover:bg-secondary/60">
                <Upload className="h-4 w-4 mr-1.5" />
                Upload Excel
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Data Source</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => monitoringInput.current?.click()}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Monitoring PR-PO
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => allCompanyInput.current?.click()}>
                <Upload className="h-4 w-4 mr-2" />
                Upload All Company PR
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => resetToDemo()}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset ke Demo Data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {isDemoData && (
            <Badge variant="outline" className="hidden md:inline-flex bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
              DEMO DATA
            </Badge>
          )}
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        ref={monitoringInput}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={handleMonitoringFile}
      />
      <input
        ref={allCompanyInput}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={handleAllCompanyFile}
      />
    </header>
  );
}
