"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Gauge,
  MessageSquare,
  AlertTriangle,
  TimerOff,
  TrendingDown,
  CircleAlert,
} from "lucide-react";
import { useDashboardStore, useBottleneck } from "@/lib/store";
import { formatIDR, formatDateTime } from "@/lib/config";

const SEVERITY_BADGE: Record<string, { label: string; cls: string }> = {
  critical: { label: "Critical", cls: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
  warning: { label: "Warning", cls: "bg-accent2-500/15 text-accent2-600 dark:text-accent2-400 border-accent2-500/30" },
  watch: { label: "Watch", cls: "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30" },
};

const STATUS_LABEL: Record<string, string> = {
  BELUM_JATEM: "Belum Jatem",
  BELUM_PO: "Belum PO",
  ON_TRACK: "On Track",
  OVERDUE: "Overdue",
  DELIVERED: "Delivered",
};

/** Menu analisa Bottleneck berdasarkan update chatter dari PIC procurement. */
export function BottleneckPanel() {
  const bn = useBottleneck();
  const cutOffDate = useDashboardStore((s) => s.cutOffDate);

  return (
    <div className="space-y-4">
      {/* Info metode */}
      <Card className="glass-card p-3">
        <div className="flex items-start gap-2.5">
          <Gauge className="h-4.5 w-4.5 text-brand-500 dark:text-brand-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold">Analisa Bottleneck Procurement</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Analisa berbasis <strong>update chatter dari PIC procurement</strong> pada Activity Chatter setiap PR
              (cut-off {cutOffDate}). PR dianggap bottleneck bila: lewat SLA belum PO, tertahan approval, commitment PO
              overdue, belum pernah di-update chatter, tanpa update ≥ 14 hari, atau aging ≥ 90 hari.
            </p>
          </div>
        </div>
      </Card>

      {/* KPI ringkasan */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="glass-card p-3 kpi-glow-rose">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">PR Bottleneck</p>
          <p className="text-2xl font-bold mt-1">{bn.totalBottleneck.toLocaleString("id-ID")}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PR dengan minimal 1 indikasi</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-orange">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Belum Ada Update Chatter</p>
          <p className="text-2xl font-bold mt-1">{bn.prWithoutAnyUpdate.toLocaleString("id-ID")}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PR belum pernah di-update PIC</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-blue">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Lewat SLA / Overdue</p>
          <p className="text-2xl font-bold mt-1">{bn.overdueCount.toLocaleString("id-ID")}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Belum PO lewat SLA + PO overdue</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-brand">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Rata-rata Chatter / PR</p>
          <p className="text-2xl font-bold mt-1">{bn.avgChatterPerPr.toFixed(2)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">Update chatter per PR</p>
        </Card>
      </div>

      {/* Per PIC */}
      <Card className="glass-card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-brand-500 dark:text-brand-400" />
          <div>
            <h3 className="text-sm font-semibold">Bottleneck per PIC Procurement</h3>
            <p className="text-[11px] text-muted-foreground">
              Frekuensi update chatter vs PR stagnant — PIC dengan PR tanpa update terbanyak berada di atas.
            </p>
          </div>
        </div>
        <ScrollArea className="max-h-[360px]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
              <tr className="text-muted-foreground border-b border-border/40">
                <th className="text-left font-medium px-3 py-2.5">PIC Procurement</th>
                <th className="text-right font-medium px-3 py-2.5">PR Ditangani</th>
                <th className="text-right font-medium px-3 py-2.5">PR Outstanding</th>
                <th className="text-right font-medium px-3 py-2.5">Chatter Dibuat</th>
                <th className="text-right font-medium px-3 py-2.5">PR Tanpa Update</th>
                <th className="text-right font-medium px-3 py-2.5">Rata² Hari Sejak Update</th>
                <th className="text-right font-medium px-3 py-2.5">Nilai Outstanding</th>
                <th className="text-left font-medium px-3 py-2.5">Update Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {bn.pics.map((row) => (
                <tr key={row.pic} className="border-b border-border/20 hover:bg-secondary/30">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="h-5 w-5 bg-secondary/60">
                        <AvatarFallback className="text-[8px]">
                          {row.pic.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{row.pic}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">{row.totalPr.toLocaleString("id-ID")}</td>
                  <td className="px-3 py-2 text-right">{row.prOutstanding.toLocaleString("id-ID")}</td>
                  <td className="px-3 py-2 text-right text-brand-600 dark:text-brand-400 font-medium">{row.chatterCount}</td>
                  <td className="px-3 py-2 text-right">
                    {row.prWithoutUpdate > 0 ? (
                      <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/30">
                        {row.prWithoutUpdate}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">{row.avgDaysSinceUpdate ?? "—"}</td>
                  <td className="px-3 py-2 text-right">{formatIDR(row.outstandingValueIdr)}</td>
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                    {row.lastActivityAt ? formatDateTime(row.lastActivityAt) : "Belum pernah"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </Card>

      {/* Detail PR bottleneck */}
      <Card className="glass-card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <CircleAlert className="h-4 w-4 text-brand-500 dark:text-brand-400" />
            <div>
              <h3 className="text-sm font-semibold">Daftar PR Bottleneck ({bn.prs.length.toLocaleString("id-ID")})</h3>
              <p className="text-[11px] text-muted-foreground">
                Diurutkan dari severity tertinggi — lihat kolom alasan & update chatter terakhir.
              </p>
            </div>
          </div>
        </div>
        {bn.prs.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">
            <Gauge className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Tidak ada PR bottleneck sesuai filter saat ini</p>
            <p className="text-xs mt-1">Reset filter atau tambahkan update chatter di Workspace Staff.</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[520px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="text-left font-medium px-3 py-2.5">Severity</th>
                  <th className="text-left font-medium px-3 py-2.5">PR Number</th>
                  <th className="text-left font-medium px-3 py-2.5">Item</th>
                  <th className="text-left font-medium px-3 py-2.5">PIC</th>
                  <th className="text-left font-medium px-3 py-2.5">Status</th>
                  <th className="text-right font-medium px-3 py-2.5">Aging</th>
                  <th className="text-right font-medium px-3 py-2.5">Chatter</th>
                  <th className="text-right font-medium px-3 py-2.5">Hari Tanpa Update</th>
                  <th className="text-left font-medium px-3 py-2.5">Alasan Bottleneck</th>
                  <th className="text-right font-medium px-3 py-2.5">Amount</th>
                </tr>
              </thead>
              <tbody>
                {bn.prs.slice(0, 300).map((r) => (
                  <tr key={r.prNumber} className="border-b border-border/20 hover:bg-secondary/30">
                    <td className="px-3 py-2">
                      <Badge variant="outline" className={SEVERITY_BADGE[r.severity].cls}>
                        {SEVERITY_BADGE[r.severity].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold whitespace-nowrap">{r.prNumber}</td>
                    <td className="px-3 py-2 max-w-[220px]">
                      <span className="line-clamp-1 text-foreground/90">{r.itemName}</span>
                    </td>
                    <td className="px-3 py-2">{r.pic}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{STATUS_LABEL[r.status] ?? r.status}</td>
                    <td className="px-3 py-2 text-right">
                      {r.agingDays} hari
                      <span className="block text-[10px] text-muted-foreground">{r.agingCategory}</span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-muted-foreground" />
                        {r.chatterCount}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {r.daysSinceLastUpdate === null ? (
                        <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/30">
                          <TimerOff className="h-3 w-3 mr-1" /> Belum pernah
                        </Badge>
                      ) : (
                        `${r.daysSinceLastUpdate} hari`
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1 max-w-[320px]">
                        {r.reasons.map((reason) => (
                          <Badge key={reason} variant="outline" className="text-[10px] bg-secondary/40 border-border/50 text-foreground/80">
                            <AlertTriangle className="h-2.5 w-2.5 mr-1 text-accent2-500" />
                            {reason}
                          </Badge>
                        ))}
                        {r.lastActivityMessage && (
                          <span className="block w-full text-[10px] text-muted-foreground mt-1 line-clamp-1">
                            Update terakhir: &quot;{r.lastActivityMessage}&quot;
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">{formatIDR(r.amountIdr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </Card>
    </div>
  );
}
