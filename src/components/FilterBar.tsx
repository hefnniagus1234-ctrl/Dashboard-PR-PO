"use client";

import { Calendar, Search, X, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDashboardStore, useFilteredPrs } from "@/lib/store";

export function FilterBar() {
  const filters = useDashboardStore((s) => s.filters);
  const setFilter = useDashboardStore((s) => s.setFilter);
  const resetFilters = useDashboardStore((s) => s.resetFilters);
  const totalPrs = useDashboardStore((s) => s.prs.length);
  const entities = useDashboardStore((s) => s.entities);
  const picList = useDashboardStore((s) => s.picList);
  const filteredPrs = useFilteredPrs();
  const filteredCount = filteredPrs.length;

  return (
    <div className="flex flex-col gap-3 px-4 md:px-6 py-3 border-b border-border/40 bg-card/40 backdrop-blur-sm">
      <div className="flex flex-wrap items-end gap-3">
        {/* Date range */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Dari
          </label>
          <Input
            type="date"
            value={filters.dateFrom ?? ""}
            onChange={(e) => setFilter("dateFrom", e.target.value || null)}
            className="w-38 h-9 bg-background/60"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Sampai
          </label>
          <Input
            type="date"
            value={filters.dateTo ?? ""}
            onChange={(e) => setFilter("dateTo", e.target.value || null)}
            className="w-38 h-9 bg-background/60"
          />
        </div>

        {/* Entity */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Entity</label>
          <Select value={filters.entity} onValueChange={(v) => setFilter("entity", v)}>
            <SelectTrigger className="w-32 h-9 bg-background/60">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="all">Semua Entity</SelectItem>
              {entities.map((e) => (
                <SelectItem key={e.code} value={e.code}>{e.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* PIC */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">PIC Procurement</label>
          <Select value={filters.pic} onValueChange={(v) => setFilter("pic", v)}>
            <SelectTrigger className="w-44 h-9 bg-background/60">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="all">Semua PIC</SelectItem>
              {picList.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Status PR</label>
          <Select value={filters.status} onValueChange={(v) => setFilter("status", v as any)}>
            <SelectTrigger className="w-36 h-9 bg-background/60">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua</SelectItem>
              <SelectItem value="with_po">Sudah PO</SelectItem>
              <SelectItem value="outstanding">Outstanding</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Search */}
        <div className="flex flex-col gap-1 flex-1 min-w-44">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Cari PR / Item / Preparer</label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={filters.search}
              onChange={(e) => setFilter("search", e.target.value)}
              placeholder="PR-2026-1234 / Hydraulic / Ade..."
              className="pl-8 h-9 bg-background/60"
            />
          </div>
        </div>

        {/* Reset */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">&nbsp;</span>
          <Button
            size="sm"
            variant="outline"
            onClick={resetFilters}
            className="h-9 bg-background/60 hover:bg-secondary/60"
          >
            <X className="h-4 w-4 mr-1" /> Reset
          </Button>
        </div>
      </div>

      {/* Filter result summary */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Filter className="h-3 w-3" />
        <span>
          Menampilkan <strong className="text-foreground">{filteredCount.toLocaleString("id-ID")}</strong> PR dari total{" "}
          <strong className="text-foreground">{totalPrs.toLocaleString("id-ID")}</strong> record
        </span>
        {(filters.dateFrom || filters.dateTo || filters.entity !== "all" || filters.pic !== "all" || filters.status !== "all" || filters.search) && (
          <Badge variant="secondary" className="ml-1">Active filters</Badge>
        )}
      </div>
    </div>
  );
}
