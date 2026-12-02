"use client";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, AlertTriangle, Database } from "lucide-react";
import { useState, useMemo } from "react";
import { useDashboardStore } from "@/lib/store";
import { formatIDR, formatDate } from "@/lib/config";

export function OutstandingByItemPanel() {
  const allPrs = useDashboardStore((s) => s.prs);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const results = useMemo(() => {
    if (!submitted) return [];
    const q = submitted.toLowerCase();
    return allPrs
      .filter((p) => !p.hasPo) // Hanya PR Outstanding
      .filter(
        (p) =>
          p.prNumber.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.preparer.toLowerCase().includes(q),
      )
      .slice(0, 100);
  }, [submitted, allPrs]);

  const outstandingTotal = useMemo(() => {
    return allPrs.filter((p) => !p.hasPo).length;
  }, [allPrs]);

  function handleSearch() {
    setSubmitted(query.trim());
  }

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <Card className="glass-card p-4">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h2 className="text-base font-semibold">Outstanding by Item PR — Auto Lookup</h2>
            <p className="text-[11px] text-muted-foreground">
              Masukkan PR Number / Item / Preparer untuk lookup VLOOKUP-style dari raw data All Company PR & Monitoring PR-PO.
              Hanya PR Outstanding (tanpa PO) yang ditampilkan.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/40 border border-border/50">
            <Database className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            <span className="text-xs text-muted-foreground">Total Outstanding:</span>
            <span className="text-sm font-semibold text-rose-400">
              {outstandingTotal.toLocaleString("id-ID")}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
              placeholder="Contoh: PR-2026-1234-0042 / LiuGong / Ade Sutrisna"
              className="pl-8 bg-background/60"
            />
          </div>
          <Button onClick={handleSearch} className="bg-brand-600 hover:bg-brand-700 text-white">
            <Search className="h-4 w-4 mr-1.5" /> Lookup
          </Button>
        </div>
      </Card>

      {/* Results */}
      {submitted && (
        <Card className="glass-card p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Hasil Lookup untuk &quot;{submitted}&quot;</h3>
              <p className="text-[11px] text-muted-foreground">{results.length} PR ditemukan</p>
            </div>
          </div>
          {results.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <AlertTriangle className="h-10 w-10 mx-auto mb-2 opacity-30" />
              Tidak ada PR Outstanding yang cocok. Coba kata kunci lain, atau PR sudah ada PO-nya.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
                  <tr className="text-muted-foreground border-b border-border/40">
                    <th className="text-left font-medium px-3 py-2.5">PR Number</th>
                    <th className="text-left font-medium px-3 py-2.5">Entity</th>
                    <th className="text-left font-medium px-3 py-2.5">PIC</th>
                    <th className="text-left font-medium px-3 py-2.5">Item Description</th>
                    <th className="text-right font-medium px-3 py-2.5">Amount (IDR)</th>
                    <th className="text-left font-medium px-3 py-2.5">PR Date</th>
                    <th className="text-right font-medium px-3 py-2.5">Aging</th>
                    <th className="text-left font-medium px-3 py-2.5">Aging Category</th>
                    <th className="text-left font-medium px-3 py-2.5">Preparer</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((p) => (
                    <tr key={p.prNumber} className="border-b border-border/20 hover:bg-secondary/30">
                      <td className="px-3 py-2 font-mono font-semibold">{p.prNumber}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className="bg-secondary/40">{p.projectId}</Badge>
                      </td>
                      <td className="px-3 py-2">{p.pic}</td>
                      <td className="px-3 py-2 max-w-[280px]">
                        <span className="line-clamp-2 text-foreground/90">{p.name}</span>
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-amber-400">
                        {formatIDR(p.totalAmountIdr, true)}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{formatDate(p.createdDate)}</td>
                      <td className="px-3 py-2 text-right font-medium">{p.agingDays}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className={agingCls(p.agingCategory)}>
                          {p.agingCategory}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{p.preparer}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function agingCls(cat: string) {
  switch (cat) {
    case "<30 Normal":
      return "bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30";
    case "30-60 Warning":
      return "bg-amber-500/10 text-amber-400 border-amber-500/30";
    case "60-90 Critical":
      return "bg-orange-500/10 text-orange-400 border-orange-500/30";
    case ">90 Overdue":
      return "bg-rose-500/10 text-rose-400 border-rose-500/30";
    default:
      return "bg-secondary/40";
  }
}
