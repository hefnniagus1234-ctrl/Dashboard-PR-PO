"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowRight,
  History,
  Trash2,
  UserCog,
  Lock,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Repeat,
} from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import { formatDateTime } from "@/lib/config";

export function ReassignmentPanel() {
  const log = useDashboardStore((s) => s.reassignmentLog);
  const prs = useDashboardStore((s) => s.prs);
  const reassignmentUsers = useDashboardStore((s) => s.reassignmentUsers);
  const session = useDashboardStore((s) => s.reassignmentSession);
  const loginReassignment = useDashboardStore((s) => s.loginReassignment);
  const logoutReassignment = useDashboardStore((s) => s.logoutReassignment);
  const setReassignmentLog = useDashboardStore((s) => s.setReassignmentLog);

  // Form login akses reassignment
  const [loginName, setLoginName] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  // ===== Gate: menu hanya bisa diakses setelah memasukkan kata sandi yang diatur di Settings =====
  if (!session) {
    function doLogin() {
      if (loginReassignment(loginName, loginPass)) {
        setLoginError("");
        setLoginPass("");
      } else {
        setLoginError("Kata sandi salah untuk nama yang dipilih.");
      }
    }

    return (
      <Card className="glass-card p-0 overflow-hidden max-w-md mx-auto mt-8">
        <div className="p-8 text-center">
          <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-brand-500/10 border border-brand-500/30 flex items-center justify-center">
            <Lock className="h-6 w-6 text-brand-500 dark:text-brand-400" />
          </div>
          <h3 className="text-sm font-semibold">Menu Reassignment Terkunci</h3>
          <p className="text-xs text-muted-foreground mt-1.5">
            Menu ini hanya dapat diakses oleh orang yang sudah diberi akses reassignment di menu Settings.
            Masukkan nama dan kata sandi yang telah diatur.
          </p>
          {reassignmentUsers.length === 0 ? (
            <div className="mt-5 p-3 bg-amber-500/10 border border-amber-500/30 rounded-md text-xs text-left flex gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Belum ada orang yang diberi akses reassignment. Super admin dapat menambahkannya melalui menu{" "}
                <strong>Settings</strong>.
              </span>
            </div>
          ) : (
            <div className="mt-5 space-y-3 text-left">
              <div>
                <Label className="text-xs mb-1 block">Nama</Label>
                <Select value={loginName} onValueChange={(v) => { setLoginName(v); setLoginError(""); }}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue placeholder="Pilih nama Anda" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {reassignmentUsers.map((u) => (
                      <SelectItem key={u.id} value={u.name}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1 block">Kata Sandi</Label>
                <Input
                  type="password"
                  value={loginPass}
                  onChange={(e) => { setLoginPass(e.target.value); setLoginError(""); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && loginName) doLogin();
                  }}
                  placeholder="Kata sandi reassignment"
                  className="bg-background/60"
                />
              </div>
              {loginError && <p className="text-xs text-destructive">{loginError}</p>}
              <Button
                onClick={doLogin}
                disabled={!loginName || !loginPass}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white"
              >
                <ShieldCheck className="h-4 w-4 mr-1.5" /> Masuk Menu Reassignment
              </Button>
            </div>
          )}
        </div>
      </Card>
    );
  }

  // ===== Konten panel (setelah login) =====
  // Stats
  const totalReassigned = log.length;
  const uniqueTargetPics = new Set(log.map((l) => l.toPic)).size;
  const uniqueSourcePics = new Set(log.map((l) => l.fromPic)).size;

  // Per PIC balance impact
  const balance = new Map<string, { in: number; out: number }>();
  for (const pic of new Set([...log.map((l) => l.fromPic), ...log.map((l) => l.toPic)])) {
    balance.set(pic, { in: 0, out: 0 });
  }
  for (const l of log) {
    balance.get(l.fromPic)!.out += 1;
    balance.get(l.toPic)!.in += 1;
  }

  return (
    <div className="space-y-4">
      {/* Info identitas: siapa yang sedang login & melakukan reassignment */}
      <Card className="glass-card p-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-brand-500/15 border border-brand-500/30 flex items-center justify-center">
            <Avatar className="h-7 w-7 bg-transparent">
              <AvatarFallback className="text-[10px] text-brand-600 dark:text-brand-400">
                {session.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div>
            <p className="text-xs">
              Anda masuk sebagai <strong className="text-brand-600 dark:text-brand-400">{session}</strong>
            </p>
            <p className="text-[11px] text-muted-foreground">
              Setiap reassignment yang Anda lakukan akan tercatat atas nama ini pada kolom &quot;Reassigned By&quot;.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
            <Repeat className="h-3 w-3 mr-1" /> Akses Reassignment Aktif
          </Badge>
          <Button size="sm" variant="outline" onClick={logoutReassignment} className="bg-secondary/40 h-8 text-xs">
            <LogOut className="h-3.5 w-3.5 mr-1.5" /> Keluar
          </Button>
        </div>
      </Card>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="glass-card p-3 kpi-glow-orange">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Total Reassignment</p>
          <p className="text-2xl font-bold mt-1">{totalReassigned}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PR dipindahkan PIC</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-brand">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">PIC Menerima</p>
          <p className="text-2xl font-bold mt-1">{uniqueTargetPics}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PIC target reassignment</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-blue">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">PIC Melepas</p>
          <p className="text-2xl font-bold mt-1">{uniqueSourcePics}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PIC sumber reassignment</p>
        </Card>
        <Card className="glass-card p-3 kpi-glow-green">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Total PR Active</p>
          <p className="text-2xl font-bold mt-1">{prs.length.toLocaleString("id-ID")}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">PR dalam sistem</p>
        </Card>
      </div>

      {/* Balance impact */}
      <Card className="glass-card p-4">
        <h3 className="text-sm font-semibold mb-3">Workload Balance Impact dari Reassignment</h3>
        {balance.size === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            Belum ada reassignment. Lakukan reassignment di menu Workspace (tombol Change Agent) untuk melihat impact balance di sini.
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Array.from(balance.entries()).map(([pic, b]) => (
              <div key={pic} className="bg-secondary/30 rounded p-2 border border-border/30">
                <p className="text-xs font-medium truncate">{pic}</p>
                <div className="flex items-center gap-2 mt-1.5 text-[11px]">
                  <span className="text-rose-400 flex items-center gap-0.5">
                    <ArrowRight className="h-3 w-3 rotate-180" /> {b.out}
                  </span>
                  <span className="text-brand-500 dark:text-brand-400 flex items-center gap-0.5">
                    <ArrowRight className="h-3 w-3" /> {b.in}
                  </span>
                  <span className="ml-auto font-medium">
                    Net: {b.in - b.out > 0 ? "+" : ""}
                    {b.in - b.out}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Reassignment log table */}
      <Card className="glass-card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-brand-500 dark:text-brand-400" />
            <div>
              <h3 className="text-sm font-semibold">Audit Trail — Manual Reassignment Log</h3>
              <p className="text-[11px] text-muted-foreground">
                Kolom <strong>Reassigned By</strong> menampilkan nama pemilik kata sandi yang dipakai saat mengubah PIC PR.
              </p>
            </div>
          </div>
          {log.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px] text-destructive hover:text-destructive bg-secondary/40"
              onClick={() => setReassignmentLog([])}
            >
              <Trash2 className="h-3 w-3 mr-1" /> Bersihkan Log
            </Button>
          )}
        </div>
        {log.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">
            <UserCog className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Belum ada reassignment tercatat</p>
            <p className="text-xs mt-1">
              Buka menu <strong>Workspace Staff</strong> → pilih PR → klik <strong>Change Agent</strong> untuk melakukan reassignment pertama.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-card/95 backdrop-blur-sm">
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="text-left font-medium px-3 py-2.5">Timestamp</th>
                  <th className="text-left font-medium px-3 py-2.5">PR Number</th>
                  <th className="text-left font-medium px-3 py-2.5">Item</th>
                  <th className="text-left font-medium px-3 py-2.5">From PIC</th>
                  <th className="text-left font-medium px-3 py-2.5">To PIC</th>
                  <th className="text-left font-medium px-3 py-2.5">Reason</th>
                  <th className="text-left font-medium px-3 py-2.5">Reassigned By</th>
                </tr>
              </thead>
              <tbody>
                {log.map((l) => (
                  <tr key={l.id} className="border-b border-border/20 hover:bg-secondary/30">
                    <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                      {formatDateTime(l.timestamp)}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold">{l.prNumber}</td>
                    <td className="px-3 py-2 max-w-[200px]">
                      <span className="line-clamp-1 text-foreground/90">{l.itemName}</span>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/30">
                        {l.fromPic}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <ArrowRight className="h-3 w-3 text-brand-500 dark:text-brand-400" />
                        <Badge variant="outline" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
                          {l.toPic}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-3 py-2 max-w-[280px] text-foreground/80">{l.reason}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5 bg-secondary/60">
                          <AvatarFallback className="text-[8px]">
                            {l.reassignedBy.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className={`text-foreground/80 ${l.reassignedBy === session ? "font-semibold text-brand-600 dark:text-brand-400" : ""}`}>
                          {l.reassignedBy}
                          {l.reassignedBy === session && " (Anda)"}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
