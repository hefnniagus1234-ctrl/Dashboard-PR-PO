"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { FilterBar } from "@/components/FilterBar";
import { KpiCards } from "@/components/KpiCards";
import { AgentPerformanceTable } from "@/components/AgentPerformanceTable";
import {
  LeadTimeChart,
  AchievementDonut,
  ServiceRatioGauge,
  MonthlyTrendChart,
} from "@/components/Charts";
import {
  AgingDistributionChart,
  EntityDistributionChart,
  EntitySummaryTable,
} from "@/components/DistributionCharts";
import { WorkspacePanel } from "@/components/WorkspacePanel";
import { OutstandingByItemPanel } from "@/components/OutstandingByItemPanel";
import { ReassignmentPanel } from "@/components/ReassignmentPanel";
import { BottleneckPanel } from "@/components/BottleneckPanel";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SidebarNav, type MainView } from "@/components/Sidebar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useDashboardStore } from "@/lib/store";
import { Database } from "lucide-react";

export default function Home() {
  const [activeView, setActiveView] = useState<MainView>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [presetPic, setPresetPic] = useState<string | undefined>(undefined);
  const loadDemoData = useDashboardStore((s) => s.loadDemoData);
  const cutOffDate = useDashboardStore((s) => s.cutOffDate);

  // Hydrate persisted state + load demo data on mount (after hydration to avoid SSR mismatch)
  useEffect(() => {
    if (typeof window !== "undefined") {
      // Hydrate persisted state first (reassignmentLog + filters + pengaturan Settings)
      const persisted = useDashboardStore.persist?.getOptions?.()?.storage?.getItem?.("petrindo-erp-storage");
      if (typeof persisted === "string") {
        try {
          const parsed = JSON.parse(persisted);
          const patch: Record<string, unknown> = {};
          if (parsed?.state?.reassignmentLog) patch.reassignmentLog = parsed.state.reassignmentLog;
          if (parsed?.state?.filters) patch.filters = parsed.state.filters;
          if (Array.isArray(parsed?.state?.entities) && parsed.state.entities.length > 0) {
            patch.entities = parsed.state.entities;
          }
          if (Array.isArray(parsed?.state?.picList) && parsed.state.picList.length > 0) {
            patch.picList = parsed.state.picList;
          }
          if (Array.isArray(parsed?.state?.reassignmentUsers)) {
            patch.reassignmentUsers = parsed.state.reassignmentUsers;
          }
          if (typeof parsed?.state?.settingsPasscode === "string" && parsed.state.settingsPasscode) {
            patch.settingsPasscode = parsed.state.settingsPasscode;
          }
          if (typeof parsed?.state?.reassignmentSession === "string" || parsed?.state?.reassignmentSession === null) {
            patch.reassignmentSession = parsed.state.reassignmentSession;
          }
          useDashboardStore.setState(patch as Partial<typeof useDashboardStore.getState>);
        } catch {}
      }
      // Then load demo data
      loadDemoData();
    }
  }, [loadDemoData]);

  function handleNavigate(view: MainView) {
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  function handleSelectPic(pic: string) {
    setPresetPic(pic);
    setActiveView("workspace");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header onOpenMenu={() => setMobileMenuOpen(true)} />

      <div className="flex flex-1">
        {/* Sidebar kiri — desktop */}
        <aside className="hidden lg:flex sticky top-16 h-[calc(100vh-4rem)] w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 backdrop-blur-sm">
          <SidebarNav active={activeView} onNavigate={handleNavigate} />
          <div className="mt-auto p-3 text-[10px] text-muted-foreground border-t border-sidebar-border">
            <p className="font-semibold text-foreground/70">Petrindo</p>
            <p className="mt-0.5">Procurement Department</p>
          </div>
        </aside>

        {/* Sidebar — mobile (drawer) */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger className="hidden" />
          <SheetContent side="left" className="w-64 p-0 bg-sidebar">
            <SheetHeader className="px-4 py-3 border-b border-sidebar-border">
              <SheetTitle className="text-sm text-left">Petrindo · Menu</SheetTitle>
            </SheetHeader>
            <SidebarNav active={activeView} onNavigate={handleNavigate} />
          </SheetContent>
        </Sheet>

        {/* Konten utama */}
        <main className="flex-1 min-w-0 flex flex-col">
          <FilterBar />

          <div className="flex-1 px-4 md:px-6 py-4">
            {activeView === "dashboard" && (
              <div className="space-y-4">
                <KpiCards />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <LeadTimeChart />
                  <ServiceRatioGauge />
                  <AchievementDonut />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <MonthlyTrendChart />
                  <EntitySummaryTable />
                </div>
                <AgentPerformanceTable onSelectPic={handleSelectPic} />
              </div>
            )}

            {activeView === "distribusi" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <AgingDistributionChart />
                  <EntityDistributionChart />
                </div>
                <EntitySummaryTable />
                <AgentPerformanceTable onSelectPic={handleSelectPic} />
              </div>
            )}

            {activeView === "workspace" && (
              <div className="space-y-4">
                <div className="bg-secondary/20 border border-border/40 rounded-md px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-brand-500 dark:text-brand-400" />
                    <span className="text-xs text-muted-foreground">
                      {presetPic
                        ? <>Workspace preset untuk <strong className="text-foreground">{presetPic}</strong>. Filter global tetap aktif di atas.</>
                        : <>Workspace menampilkan PR sesuai filter global. Pilih PR untuk lihat detail & lakukan reassignment.</>}
                    </span>
                  </div>
                  {presetPic && (
                    <button
                      onClick={() => setPresetPic(undefined)}
                      className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      Reset preset PIC
                    </button>
                  )}
                </div>
                <WorkspacePanel presetPic={presetPic} />
              </div>
            )}

            {activeView === "outstanding" && <OutstandingByItemPanel />}

            {activeView === "bottleneck" && <BottleneckPanel />}

            {activeView === "reassignment" && <ReassignmentPanel />}

            {activeView === "settings" && <SettingsPanel />}
          </div>

          <footer className="mt-auto border-t border-border/40 bg-card/40 backdrop-blur-sm py-3 px-4 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>
                <strong className="text-foreground/80">Petrindo</strong> — PR Monitoring Dashboard · Procurement Department
              </span>
              <span className="flex items-center gap-3">
                <span>v2.2 · Cut-off {cutOffDate}</span>
                <span>SLA: China 7 hari · Non-China 2 hari</span>
                <span>Aging SCM: &lt;30 / 30-60 / 60-90 / &gt;90</span>
              </span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
