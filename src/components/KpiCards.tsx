"use client";

import { Card } from "@/components/ui/card";
import { TrendingUp, AlertTriangle, CheckCircle2, Clock, Activity, FileText, DollarSign } from "lucide-react";
import { useKpi } from "@/lib/store";
import { formatIDR, formatNumber } from "@/lib/config";
import { Progress } from "@/components/ui/progress";

interface KpiCardProps {
  title: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  variant: "emerald" | "amber" | "rose" | "blue" | "purple" | "cyan";
  progress?: number;
  trend?: string;
}

function KpiCard({ title, value, sub, icon, variant, progress, trend }: KpiCardProps) {
  const glowMap: Record<string, string> = {
    emerald: "kpi-glow-brand",
    amber: "kpi-glow-orange",
    rose: "kpi-glow-rose",
    blue: "kpi-glow-blue",
    purple: "kpi-glow-orange",
    cyan: "kpi-glow-blue",
  };
  const iconColorMap: Record<string, string> = {
    emerald: "text-brand-600 dark:text-brand-400",
    amber: "text-amber-400",
    rose: "text-rose-400",
    blue: "text-brand-600 dark:text-brand-400",
    purple: "text-accent2-600 dark:text-accent2-400",
    cyan: "text-cyan-400",
  };
  return (
    <Card className={`glass-card relative overflow-hidden p-4 ${glowMap[variant]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium truncate">{title}</p>
          <p className="text-2xl font-bold mt-1 tracking-tight truncate">{value}</p>
          {sub && <p className="text-[11px] text-muted-foreground mt-1">{sub}</p>}
          {progress !== undefined && (
            <div className="mt-2">
              <Progress value={progress} className="h-1.5" />
            </div>
          )}
          {trend && (
            <p className="text-[11px] mt-1.5 flex items-center gap-1 text-brand-600 dark:text-brand-400">
              <TrendingUp className="h-3 w-3" />
              {trend}
            </p>
          )}
        </div>
        <div className={`shrink-0 rounded-lg bg-secondary/50 p-2 ${iconColorMap[variant]}`}>{icon}</div>
      </div>
    </Card>
  );
}

export function KpiCards() {
  const kpi = useKpi();
  const srProgress = Math.min(100, kpi.serviceRatio);
  const srColor = kpi.serviceRatio >= 80 ? "emerald" : kpi.serviceRatio >= 70 ? "amber" : "rose";

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      <KpiCard
        title="Total Item PR"
        value={formatNumber(kpi.totalPr)}
        sub={`${formatNumber(kpi.uniquePr)} unique PR`}
        icon={<FileText className="h-5 w-5" />}
        variant="blue"
      />
      <KpiCard
        title="PR Sudah PO"
        value={formatNumber(kpi.prWithPo)}
        sub={`${((kpi.prWithPo / (kpi.totalPr || 1)) * 100).toFixed(1)}% dari total`}
        icon={<CheckCircle2 className="h-5 w-5" />}
        variant="emerald"
      />
      <KpiCard
        title="PR Outstanding"
        value={formatNumber(kpi.prOutstanding)}
        sub={`${((kpi.prOutstanding / (kpi.totalPr || 1)) * 100).toFixed(1)}% belum PO`}
        icon={<AlertTriangle className="h-5 w-5" />}
        variant="rose"
      />
      <KpiCard
        title="Outstanding Value"
        value={formatIDR(kpi.outstandingValueIdr, true)}
        sub={`PO Value: ${formatIDR(kpi.totalPoValueIdr, true)}`}
        icon={<DollarSign className="h-5 w-5" />}
        variant="amber"
      />
      <KpiCard
        title="Service Ratio"
        value={`${kpi.serviceRatio.toFixed(1)}%`}
        sub={kpi.serviceRatio >= 80 ? "Sudah capai target ≥ 80%" : `Gap ${(80 - kpi.serviceRatio).toFixed(1)}% ke target 80%`}
        icon={<Activity className="h-5 w-5" />}
        variant={srColor as any}
        progress={srProgress}
      />
      <KpiCard
        title="Avg Lead Time"
        value={kpi.avgLeadTimeDays !== null ? `${kpi.avgLeadTimeDays.toFixed(1)} hari` : "-"}
        sub={`Avg Aging ${Math.round(kpi.avgAgingDays)} hari`}
        icon={<Clock className="h-5 w-5" />}
        variant="purple"
      />
    </div>
  );
}
