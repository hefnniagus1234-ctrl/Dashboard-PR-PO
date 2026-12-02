"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowRight, AlertCircle } from "lucide-react";
import { usePicPerformance } from "@/lib/store";
import { formatIDR, formatNumber } from "@/lib/config";
import type { PicPerformance } from "@/lib/types";

interface Props {
  onSelectPic?: (pic: string) => void;
  maxRows?: number;
}

export function AgentPerformanceTable({ onSelectPic, maxRows }: Props) {
  const perf = usePicPerformance();
  const display = maxRows ? perf.slice(0, maxRows) : perf;

  return (
    <Card className="glass-card p-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40">
        <div>
          <h3 className="text-sm font-semibold">Agent Performance — Workload per PIC</h3>
          <p className="text-[11px] text-muted-foreground">
            Diurutkan desc by Outstanding · klik PIC untuk filter workspace
          </p>
        </div>
        <Badge variant="secondary" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
          {perf.length} PIC aktif
        </Badge>
      </div>
      <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
            <tr className="text-muted-foreground border-b border-border/40">
              <th className="text-left font-medium px-3 py-2.5">PIC</th>
              <th className="text-right font-medium px-3 py-2.5">Total PR</th>
              <th className="text-right font-medium px-3 py-2.5">Sudah PO</th>
              <th className="text-right font-medium px-3 py-2.5">Outstanding</th>
              <th className="text-right font-medium px-3 py-2.5">Outstanding Value</th>
              <th className="text-right font-medium px-3 py-2.5">Outstanding %</th>
              <th className="text-right font-medium px-3 py-2.5">Avg Aging</th>
              <th className="text-right font-medium px-3 py-2.5">Reassign</th>
              <th className="text-center font-medium px-3 py-2.5">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {display.map((p: PicPerformance, idx) => (
              <tr
                key={p.pic}
                className={`border-b border-border/20 hover:bg-secondary/30 transition-colors ${
                  idx === 0 ? "bg-rose-500/5" : ""
                }`}
              >
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7 bg-secondary/60 border border-border/40">
                      <AvatarFallback className="text-[10px] bg-secondary/60">
                        {p.pic.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground truncate max-w-[160px]">{p.pic}</span>
                      {p.prOutstanding > 200 && (
                        <span className="text-[10px] text-rose-400 flex items-center gap-0.5">
                          <AlertCircle className="h-2.5 w-2.5" /> Overload
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="text-right px-3 py-2.5 font-medium">{formatNumber(p.totalPr)}</td>
                <td className="text-right px-3 py-2.5 text-brand-600 dark:text-brand-400 font-medium">{formatNumber(p.prWithPo)}</td>
                <td className="text-right px-3 py-2.5 text-rose-400 font-semibold">{formatNumber(p.prOutstanding)}</td>
                <td className="text-right px-3 py-2.5 text-amber-400">{formatIDR(p.outstandingValueIdr, true)}</td>
                <td className="text-right px-3 py-2.5">
                  <Badge
                    variant="outline"
                    className={
                      p.outstandingPct > 90
                        ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                        : p.outstandingPct > 80
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30"
                    }
                  >
                    {p.outstandingPct.toFixed(1)}%
                  </Badge>
                </td>
                <td className="text-right px-3 py-2.5 text-muted-foreground">{p.avgAgingDays} hari</td>
                <td className="text-right px-3 py-2.5">
                  {p.reassignCount > 0 ? (
                    <Badge variant="secondary" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
                      {p.reassignCount}x
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground/60">-</span>
                  )}
                </td>
                <td className="text-center px-3 py-2.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[11px] hover:bg-brand-500/10 hover:text-brand-600 dark:text-brand-400"
                    onClick={() => onSelectPic?.(p.pic)}
                  >
                    Lihat PR <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                </td>
              </tr>
            ))}
            {display.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                  Tidak ada data PIC pada filter ini
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="sticky bottom-0 bg-card/95 backdrop-blur-sm border-t border-border/40">
            <tr className="font-semibold text-foreground">
              <td className="px-3 py-2.5">TOTAL TEAM</td>
              <td className="text-right px-3 py-2.5">
                {formatNumber(perf.reduce((s, p) => s + p.totalPr, 0))}
              </td>
              <td className="text-right px-3 py-2.5 text-brand-600 dark:text-brand-400">
                {formatNumber(perf.reduce((s, p) => s + p.prWithPo, 0))}
              </td>
              <td className="text-right px-3 py-2.5 text-rose-400">
                {formatNumber(perf.reduce((s, p) => s + p.prOutstanding, 0))}
              </td>
              <td className="text-right px-3 py-2.5 text-amber-400">
                {formatIDR(perf.reduce((s, p) => s + p.outstandingValueIdr, 0), true)}
              </td>
              <td className="text-right px-3 py-2.5 text-muted-foreground">-</td>
              <td className="text-right px-3 py-2.5 text-muted-foreground">
                {Math.round(
                  perf.reduce((s, p) => s + p.avgAgingDays * p.totalPr, 0) /
                    Math.max(1, perf.reduce((s, p) => s + p.totalPr, 0)),
                )}{" "}
                hari
              </td>
              <td className="text-right px-3 py-2.5 text-brand-600 dark:text-brand-400">
                {perf.reduce((s, p) => s + p.reassignCount, 0)}x
              </td>
              <td className="text-center px-3 py-2.5">-</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
