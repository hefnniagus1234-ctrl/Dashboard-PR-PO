"use client";

import {
  LayoutDashboard,
  PieChart,
  Briefcase,
  Search,
  Repeat,
  Settings,
  Lock,
  LockOpen,
  Gauge,
} from "lucide-react";
import { useDashboardStore } from "@/lib/store";

export type MainView =
  | "dashboard"
  | "distribusi"
  | "workspace"
  | "outstanding"
  | "bottleneck"
  | "reassignment"
  | "settings";

interface NavItem {
  key: MainView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Item hanya bisa diakses setelah memasukkan kode sandi / kata sandi. */
  secured?: boolean;
}

/** Semua menu utama dipindahkan ke sidebar kiri (Dashboard s/d Reassignment + Settings). */
export function SidebarNav({
  active,
  onNavigate,
}: {
  active: MainView;
  onNavigate: (v: MainView) => void;
}) {
  const reassignmentSession = useDashboardStore((s) => s.reassignmentSession);
  const reassignmentCount = useDashboardStore((s) => s.reassignmentLog.length);

  const items: NavItem[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "distribusi", label: "Distribusi PR", icon: PieChart },
    { key: "workspace", label: "Workspace Staff", icon: Briefcase },
    { key: "outstanding", label: "Outstanding by Item", icon: Search },
    { key: "bottleneck", label: "Bottleneck", icon: Gauge },
    {
      key: "reassignment",
      label: "Reassignment",
      icon: Repeat,
      secured: !reassignmentSession,
    },
    { key: "settings", label: "Settings", icon: Settings, secured: true },
  ];

  return (
    <nav className="flex flex-col gap-1 p-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 pb-1.5">
        Menu Utama
      </p>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
              isActive
                ? "bg-brand-500/15 text-brand-500 shadow-[inset_2px_0_0_0_var(--primary)] dark:text-brand-400"
                : "text-foreground/75 hover:bg-sidebar-accent hover:text-foreground"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${isActive ? "text-brand-500 dark:text-brand-400" : "text-muted-foreground group-hover:text-foreground"}`}
            />
            <span className="flex-1 truncate">{item.label}</span>
            {item.key === "reassignment" && reassignmentCount > 0 && (
              <span className="rounded-full bg-brand-500/20 text-brand-500 dark:text-brand-400 text-[10px] px-1.5 py-0.5">
                {reassignmentCount}
              </span>
            )}
            {item.secured && (
              item.key === "reassignment" && reassignmentSession ? (
                <span title="Akses reassignment aktif">
                  <LockOpen className="h-3 w-3 shrink-0 text-brand-500 dark:text-brand-400" />
                </span>
              ) : (
                <Lock className="h-3 w-3 shrink-0 text-muted-foreground" />
              )
            )}
          </button>
        );
      })}
    </nav>
  );
}
