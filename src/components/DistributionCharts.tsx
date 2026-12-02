"use client";

import { Card } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useAgingDistribution, useEntitySummary } from "@/lib/store";
import { formatNumber } from "@/lib/config";

export function AgingDistributionChart() {
  const data = useAgingDistribution().filter((d) => d.total > 0);

  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold">Aging Distribution per Entity (SCM Standard)</h3>
          <p className="text-[11px] text-muted-foreground">
            Hanya PR Outstanding (no PO) · Aging = Cut-off − PR Created
          </p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -20 }} barGap={2}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
          <XAxis dataKey="entity" tick={{ fill: "#94a3b8", fontSize: 11 }} stroke="#475569" />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} stroke="#475569" />
          <Tooltip
            contentStyle={{
              backgroundColor: "oklch(0.22 0.025 250)",
              border: "1px solid oklch(0.32 0.02 250)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#e2e8f0" }}
            cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 11, color: "#cbd5e1" }}
            formatter={(v) => <span style={{ color: "#cbd5e1" }}>{v}</span>}
          />
          <Bar dataKey="normal" name="<30 Normal" stackId="a" fill="#10b981" />
          <Bar dataKey="warning" name="30-60 Warning" stackId="a" fill="#f59e0b" />
          <Bar dataKey="critical" name="60-90 Critical" stackId="a" fill="#f97316" />
          <Bar dataKey="overdue" name=">90 Overdue" stackId="a" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function EntityDistributionChart() {
  const data = useEntitySummary();

  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold">Distribusi PR per Entity</h3>
          <p className="text-[11px] text-muted-foreground">PR with PO vs Outstanding</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -20 }} barGap={2}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
          <XAxis dataKey="entity" tick={{ fill: "#94a3b8", fontSize: 11 }} stroke="#475569" />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} stroke="#475569" />
          <Tooltip
            contentStyle={{
              backgroundColor: "oklch(0.22 0.025 250)",
              border: "1px solid oklch(0.32 0.02 250)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#e2e8f0" }}
            cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 11, color: "#cbd5e1" }}
            formatter={(v) => <span style={{ color: "#cbd5e1" }}>{v}</span>}
          />
          <Bar dataKey="prWithPo" name="Sudah PO" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
          <Bar dataKey="prOutstanding" name="Outstanding" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function EntitySummaryTable() {
  const data = useEntitySummary().filter((d) => d.totalPr > 0);
  return (
    <Card className="glass-card p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-border/40">
        <h3 className="text-sm font-semibold">Detail Distribusi per Entity</h3>
        <p className="text-[11px] text-muted-foreground">Outstanding % per entity (target: low)</p>
      </div>
      <div className="overflow-x-auto max-h-80 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
            <tr className="text-muted-foreground border-b border-border/40">
              <th className="text-left font-medium px-3 py-2.5">Entity</th>
              <th className="text-right font-medium px-3 py-2.5">Total PR</th>
              <th className="text-right font-medium px-3 py-2.5">Sudah PO</th>
              <th className="text-right font-medium px-3 py-2.5">Outstanding</th>
              <th className="text-right font-medium px-3 py-2.5">Out %</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.entity} className="border-b border-border/20 hover:bg-secondary/30">
                <td className="px-3 py-2 font-medium">{row.entity}</td>
                <td className="px-3 py-2 text-right">{formatNumber(row.totalPr)}</td>
                <td className="px-3 py-2 text-right text-brand-600 dark:text-brand-400">{formatNumber(row.prWithPo)}</td>
                <td className="px-3 py-2 text-right text-rose-400">{formatNumber(row.prOutstanding)}</td>
                <td className="px-3 py-2 text-right">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      row.outstandingPct > 90
                        ? "bg-rose-500/15 text-rose-400"
                        : row.outstandingPct > 80
                          ? "bg-amber-500/15 text-amber-400"
                          : "bg-brand-500/15 text-brand-600 dark:text-brand-400"
                    }`}
                  >
                    {row.outstandingPct.toFixed(1)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
