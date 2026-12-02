"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import {
  MessageSquare,
  UserCog,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Package,
  Truck,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { useState, useMemo } from "react";
import { useDashboardStore, useFilteredPrs } from "@/lib/store";
import { formatIDR, formatDate, formatDateTime } from "@/lib/config";
import type { PurchaseRequisition } from "@/lib/types";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  BELUM_JATEM: { label: "Belum Jatem", cls: "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30" },
  BELUM_PO: { label: "Belum PO", cls: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
  ON_TRACK: { label: "On Track", cls: "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30" },
  OVERDUE: { label: "Overdue", cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  DELIVERED: { label: "Delivered", cls: "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30" },
};

export function WorkspacePanel({ presetPic }: { presetPic?: string }) {
  const prs = useFilteredPrs();
  const reassignPr = useDashboardStore((s) => s.reassignPr);
  const addRemark = useDashboardStore((s) => s.addRemark);
  const reassignmentUsers = useDashboardStore((s) => s.reassignmentUsers);
  const verifyAssignor = useDashboardStore((s) => s.verifyAssignor);
  const picList = useDashboardStore((s) => s.picList);
  const [selected, setSelected] = useState<string | null>(null);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [remarkText, setRemarkText] = useState("");
  const [reassignTo, setReassignTo] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  // Auth Change Agent: hanya orang yang diatur di Settings + kata sandinya
  const [assignorName, setAssignorName] = useState("");
  const [assignorPass, setAssignorPass] = useState("");
  const [assignorError, setAssignorError] = useState("");

  // Apply preset PIC
  const filtered = useMemo(() => {
    if (!presetPic) return prs;
    return prs.filter((p) => p.pic === presetPic);
  }, [prs, presetPic]);

  const selectedPr = useMemo(
    () => filtered.find((p) => p.prNumber === selected) ?? filtered[0] ?? null,
    [filtered, selected],
  );

  function handleReassign() {
    if (!selectedPr || !reassignTo) return;
    // Wajib: orang yang diatur di Settings + kata sandi yang cocok
    if (!verifyAssignor(assignorName, assignorPass)) {
      setAssignorError("Nama atau kata sandi tidak cocok dengan pengaturan akses assignment.");
      return;
    }
    reassignPr(selectedPr.prNumber, reassignTo, reassignReason || "Reassignment untuk distribusi beban kerja", assignorName.trim());
    setReassignOpen(false);
    setReassignTo("");
    setReassignReason("");
    setAssignorName("");
    setAssignorPass("");
    setAssignorError("");
  }

  function openReassignDialog() {
    setAssignorName("");
    setAssignorPass("");
    setAssignorError("");
    setReassignOpen(true);
  }

  function handleAddRemark() {
    if (!selectedPr || !remarkText.trim()) return;
    // Author chatter otomatis = PIC PR yang telah di-assignment
    addRemark(selectedPr.prNumber, remarkText.trim(), selectedPr.pic);
    setRemarkText("");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      {/* PR List */}
      <Card className="glass-card p-0 lg:col-span-2 overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">PR List</h3>
            <p className="text-[11px] text-muted-foreground">
              {presetPic ? `Workspace ${presetPic}` : `${filtered.length} PR sesuai filter`}
            </p>
          </div>
          {presetPic && (
            <Badge variant="secondary" className="bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30">
              {filtered.length} PR
            </Badge>
          )}
        </div>
        <ScrollArea className="h-[560px]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
              Tidak ada PR pada filter ini
            </div>
          ) : (
            <ul className="divide-y divide-border/20">
              {filtered.slice(0, 200).map((p) => (
                <li
                  key={p.prNumber}
                  onClick={() => setSelected(p.prNumber)}
                  className={`p-3 cursor-pointer hover:bg-secondary/30 transition-colors ${
                    selected === p.prNumber ? "bg-brand-500/10 border-l-2 border-brand-500" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-mono font-semibold truncate">{p.prNumber}</p>
                      <p className="text-[11px] text-foreground/80 line-clamp-2 mt-0.5">{p.name}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-secondary/40">
                          {p.projectId}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] h-5 px-1.5 ${STATUS_BADGE[p.leadTimeStatus].cls}`}>
                          {STATUS_BADGE[p.leadTimeStatus].label}
                        </Badge>
                        {p.reassignedBy && (
                          <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-accent2-500/10 text-accent2-600 dark:text-accent2-400 border-accent2-500/30">
                            Reassigned
                          </Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        PIC: <span className="text-foreground/80">{p.pic}</span> · {formatIDR(p.totalAmountIdr, true)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
              {filtered.length > 200 && (
                <li className="p-2 text-center text-[11px] text-muted-foreground bg-secondary/20">
                  Menampilkan 200 dari {filtered.length}. Gunakan filter untuk mengecilkan scope.
                </li>
              )}
            </ul>
          )}
        </ScrollArea>
      </Card>

      {/* PR Detail */}
      <Card className="glass-card p-0 lg:col-span-3 overflow-hidden">
        {selectedPr ? (
          <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-border/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-mono font-bold text-foreground">{selectedPr.prNumber}</p>
                  <p className="text-xs text-foreground mt-0.5">{selectedPr.name}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <Badge variant="outline" className="bg-secondary/40">{selectedPr.projectId}</Badge>
                    <Badge variant="outline" className={STATUS_BADGE[selectedPr.leadTimeStatus].cls}>
                      {STATUS_BADGE[selectedPr.leadTimeStatus].label}
                    </Badge>
                    {selectedPr.hasPo ? (
                      <Badge variant="outline" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Sudah PO
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/30">
                        <AlertTriangle className="h-3 w-3 mr-1" /> Outstanding
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={openReassignDialog}
                  className="bg-brand-500/10 border-brand-500/30 text-brand-600 dark:text-brand-400 hover:bg-brand-500/20"
                >
                  <UserCog className="h-3.5 w-3.5 mr-1" /> Change Agent
                </Button>
              </div>
            </div>

            <ScrollArea className="flex-1 max-h-[530px]">
              <div className="p-4 space-y-4">
                {/* Info grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <InfoBlock label="PIC Procurement" value={selectedPr.pic} highlight />
                  <InfoBlock label="Preparer" value={selectedPr.preparer} />
                  <InfoBlock label="PR Created" value={formatDate(selectedPr.createdDate)} />
                  <InfoBlock
                    label="Lead Time"
                    value={selectedPr.leadTimeDays !== null ? `${selectedPr.leadTimeDays} hari` : "— (belum PO)"}
                  />
                  <InfoBlock
                    label="SLA Achievement"
                    value={selectedPr.achievement !== null ? `${selectedPr.achievement}%` : "—"}
                    highlight={selectedPr.achievement === 100}
                  />
                  <InfoBlock label="Aging" value={`${selectedPr.agingDays} hari (${selectedPr.agingCategory})`} />
                  <InfoBlock label="Cost Center" value={selectedPr.costCenter} />
                  <InfoBlock
                    label="Total Amount"
                    value={formatIDR(selectedPr.totalAmountIdr)}
                    highlight
                  />
                  <InfoBlock label="Requisition Purpose" value={selectedPr.requisitionPurpose} />
                </div>

                {/* Business Justification */}
                {selectedPr.businessJustification && (
                  <div className="bg-secondary/30 rounded-md p-3 border border-border/40">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      Business Justification
                    </p>
                    <p className="text-xs text-foreground">{selectedPr.businessJustification}</p>
                  </div>
                )}

                {/* Multi-PO Linkage */}
                <div>
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" />
                    PO Linkage ({selectedPr.poLinked.length})
                  </p>
                  {selectedPr.poLinked.length === 0 ? (
                    <div className="text-xs text-muted-foreground italic py-4 text-center bg-secondary/20 rounded-md border border-dashed border-border/50">
                      Belum ada PO. PR ini masih outstanding.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedPr.poLinked.map((po, i) => (
                        <div
                          key={i}
                          className="bg-secondary/30 rounded-md p-3 border border-border/40 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono font-semibold text-brand-600 dark:text-brand-400">{po.poNumber}</p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">{po.poProductName}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-amber-400">{formatIDR(po.poLineAmount, true)}</p>
                              <Badge variant="outline" className="text-[10px] h-5 mt-1 bg-secondary/40">
                                {po.poStatus}
                              </Badge>
                            </div>
                          </div>
                          <div className="mt-2 pt-2 border-t border-border/30 text-[11px] text-muted-foreground grid grid-cols-2 gap-1">
                            <span>Vendor: {po.vendorName}</span>
                            <span>PO Date: {formatDate(po.poCreatedDate)}</span>
                            <span>Orderer: {po.poOrderer}</span>
                            <span>Type: {po.contractType}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Activity Chatter */}
                <div>
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Activity Chatter ({selectedPr.activities.length})
                  </p>
                  <div className="space-y-2 mb-3">
                    {selectedPr.activities.length === 0 ? (
                      <div className="text-xs text-muted-foreground italic py-2">
                        Belum ada aktivitas tercatat.
                      </div>
                    ) : (
                      selectedPr.activities.map((a) => (
                        <div key={a.id} className="flex gap-2 text-xs">
                          <Avatar className="h-6 w-6 bg-secondary/60 shrink-0">
                            <AvatarFallback className="text-[9px]">
                              {a.author.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p>
                              <span className="font-medium">{a.author}</span>{" "}
                              <span className="text-muted-foreground">· {formatDateTime(a.timestamp)}</span>
                            </p>
                            <p className="text-foreground/90 mt-0.5 break-words">{a.message}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      {/* Author chatter = PIC PR yang di-assignment (otomatis, tidak bisa diubah) */}
                      <span
                        className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md bg-brand-500/10 border border-brand-500/30 text-xs text-brand-600 dark:text-brand-400 font-medium shrink-0 max-w-44"
                        title="Author chatter otomatis mengikuti PIC PR yang di-assignment"
                      >
                        <UserCog className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{selectedPr.pic}</span>
                      </span>
                      <Input
                        value={remarkText}
                        onChange={(e) => setRemarkText(e.target.value)}
                        placeholder="Tulis remark / update progress..."
                        className="h-8 text-xs bg-background/60 flex-1"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddRemark();
                        }}
                      />
                      <Button size="sm" variant="outline" onClick={handleAddRemark} className="h-8 text-xs">
                        Kirim
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        ) : (
          <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">
            <div className="text-center">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Pilih PR dari daftar di kiri untuk melihat detail</p>
            </div>
          </div>
        )}
      </Card>

      {/* Reassignment Dialog — hanya orang yang diatur di Settings + kata sandinya */}
      <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>Manual Reassignment PR</DialogTitle>
            <DialogDescription>
              Pindahkan PR <span className="font-mono font-semibold">{selectedPr?.prNumber}</span> ke PIC lain untuk mencegah penumpukan beban kerja.
            </DialogDescription>
          </DialogHeader>
          {reassignmentUsers.length === 0 ? (
            <div className="py-4 text-center space-y-2">
              <ShieldAlert className="h-10 w-10 mx-auto text-amber-400" />
              <p className="text-sm font-medium">Belum ada orang yang diatur untuk assignment</p>
              <p className="text-xs text-muted-foreground">
                Super admin perlu menambahkan akses assignment &amp; reassignment terlebih dahulu melalui menu <strong>Settings</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-3 py-2">
              {/* Autentikasi Change Agent */}
              <div className="bg-secondary/30 rounded p-2.5 border border-border/40 space-y-2">
                <p className="text-[11px] font-medium flex items-center gap-1.5">
                  <Lock className="h-3 w-3" /> Verifikasi Akses Assignment
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Change Agent hanya dapat dilakukan oleh orang yang sudah diatur di menu Settings.
                </p>
                <div>
                  <Label className="text-xs mb-1 block">Nama</Label>
                  <Select value={assignorName} onValueChange={(v) => { setAssignorName(v); setAssignorError(""); }}>
                    <SelectTrigger className="bg-background/60">
                      <SelectValue placeholder="Pilih nama yang diatur" />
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
                    value={assignorPass}
                    onChange={(e) => { setAssignorPass(e.target.value); setAssignorError(""); }}
                    placeholder="Kata sandi akses assignment"
                    className="bg-background/60"
                  />
                </div>
                {assignorError && (
                  <p className="text-[11px] text-destructive">{assignorError}</p>
                )}
              </div>

              <div className="bg-secondary/30 rounded p-2 text-xs">
                <p className="text-muted-foreground">PIC Saat Ini</p>
                <p className="font-semibold mt-0.5">{selectedPr?.pic}</p>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Pilih PIC Baru</label>
                <Select value={reassignTo} onValueChange={setReassignTo}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue placeholder="Pilih PIC" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {picList
                      .filter((p) => p !== selectedPr?.pic)
                      .map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Alasan Reassignment</label>
                <Textarea
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  placeholder="Contoh: Beban PIC berlebih, dialihkan ke PIC dengan kapasitas kosong"
                  className="bg-background/60 min-h-[60px]"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReassignOpen(false)}>
              Batal
            </Button>
            {reassignmentUsers.length > 0 && (
              <Button
                onClick={handleReassign}
                disabled={!reassignTo || !assignorName || !assignorPass}
                className="bg-brand-600 hover:bg-brand-700 text-white"
              >
                <UserCog className="h-3.5 w-3.5 mr-1.5" /> Reassign PR
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoBlock({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-secondary/20 rounded p-2 border border-border/30">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`text-xs mt-0.5 ${highlight ? "font-semibold text-brand-600 dark:text-brand-400" : "text-foreground/90"}`}>
        {value}
      </p>
    </div>
  );
}
