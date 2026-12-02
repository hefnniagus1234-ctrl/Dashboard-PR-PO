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
  PieChart,
  Pie,
  Cell,
  Legend,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  AreaChart,
  Area,
} from "recharts";
import { useFilteredPrs, useKpi, useAchievementDistribution, useLeadTimeTrend } from "@/lib/store";

const AGING_COLORS_LOCAL: Record<string, string> = {
  "100%": "#4d9e2f",
  "75%": "#84cc16",
  "50%": "#e0a000",
  "25%": "#e08000",
  "0%": "#e06020",
};

const AGING_COLORS: Record<string, string> = {
  normal: "#4d9e2f",
  warning: "#e0a000",
  critical: "#e06020",
  overdue: "#d43a2a",
};

/* Style chart mengikuti tema (terang/gelap) via CSS variable */
const TOOLTIP_STYLE = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  fontSize: "12px",
  color: "var(--card-foreground)",
} as const;
const TOOLTIP_LABEL_STYLE = { color: "var(--foreground)" } as const;
const AXIS_TICK = { fill: "#64748b", fontSize: 11 };

export function LeadTimeChart() {
  const prs = useFilteredPrs().filter((p) => p.leadTimeDays !== null);

  // Bucket: 0-2, 3-4, 5-7, 8-10, 11-14, 15-21, 22+
  const buckets = [
    { label: "0-2", min: 0, max: 2 },
    { label: "3-4", min: 3, max: 4 },
    { label: "5-7", min: 5, max: 7 },
    { label: "8-10", min: 8, max: 10 },
    { label: "11-14", min: 11, max: 14 },
    { label: "15-21", min: 15, max: 21 },
    { label: "22+", min: 22, max: 9999 },
  ];
  const data = buckets.map((b) => ({
    label: b.label,
    count: prs.filter((p) => (p.leadTimeDays as number) >= b.min && (p.leadTimeDays as number) <= b.max).length,
  }));

  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold">Distribusi Lead Time PR → PO</h3>
          <p className="text-[11px] text-muted-foreground">Total {prs.length} PR sudah punya PO</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
          <defs>
            <linearGradient id="leadGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e9bc4" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#0e9bc4" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.3} />
          <XAxis dataKey="label" tick={AXIS_TICK} stroke="#94a3b8" />
          <YAxis tick={AXIS_TICK} stroke="#94a3b8" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
          />
          <Area type="monotone" dataKey="count" stroke="#0e9bc4" strokeWidth={2} fill="url(#leadGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function AchievementDonut() {
  const data = useAchievementDistribution();
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold">Distribusi Achievement % (SLA)</h3>
          <p className="text-[11px] text-muted-foreground">
            SLA: China 7 hari · Non-China 2 hari
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
          <Pie
            data={data.filter((d) => d.count > 0)}
            dataKey="count"
            nameKey="level"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            stroke="transparent"
            strokeWidth={1}
          >
            {data.map((entry, idx) => (
              <Cell key={`cell-${idx}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 11 }}
            formatter={(value) => <span style={{ color: "var(--foreground)" }}>{value}</span>}
          />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center -mt-4">
        <p className="text-xs text-muted-foreground">Total PR dalam scope Service Ratio</p>
        <p className="text-lg font-bold">{total.toLocaleString("id-ID")}</p>
      </div>
    </Card>
  );
}

export function ServiceRatioGauge() {
  const kpi = useKpi();
  const data = [
    {
      name: "Service Ratio",
      value: kpi.serviceRatio,
      fill: kpi.serviceRatio >= 80 ? "#4d9e2f" : kpi.serviceRatio >= 70 ? "#e0a000" : "#d43a2a",
    },
  ];

  return (
    <Card className="glass-card p-4">
      <h3 className="text-sm font-semibold mb-1">Service Ratio Gauge</h3>
      <p className="text-[11px] text-muted-foreground mb-2">Target ≥ 80% (scope: sudah PO + BELUM_PO)</p>
      <ResponsiveContainer width="100%" height={200}>
        <RadialBarChart
          innerRadius="65%"
          outerRadius="100%"
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background={{ fill: "#94a3b8", fillOpacity: 0.35 }} dataKey="value" cornerRadius={10} />
          <text
            x="50%"
            y="50%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-foreground"
            style={{ fontSize: "28px", fontWeight: 700 }}
          >
            {kpi.serviceRatio.toFixed(1)}%
          </text>
        </RadialBarChart>
      </ResponsiveContainer>
      <p className="text-center text-[11px] text-muted-foreground -mt-2">
        Gap ke target 80%: <span className="font-semibold text-foreground">{Math.max(0, 80 - kpi.serviceRatio).toFixed(1)}%</span>
      </p>
    </Card>
  );
}

export function MonthlyTrendChart() {
  const data = useLeadTimeTrend();
  return (
    <Card className="glass-card p-4">
      <h3 className="text-sm font-semibold mb-1">Trend Pembuatan PR 2026 (Bulanan)</h3>
      <p className="text-[11px] text-muted-foreground mb-2">Jumlah PR dibuat per bulan (filter aktif)</p>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.3} />
          <XAxis dataKey="bucket" tick={AXIS_TICK} stroke="#94a3b8" />
          <YAxis tick={AXIS_TICK} stroke="#94a3b8" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
          />
          <Bar dataKey="count" fill="#0e9bc4" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
