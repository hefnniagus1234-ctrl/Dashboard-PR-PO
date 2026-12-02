"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Settings,
  KeyRound,
  Lock,
  Users,
  Building2,
  UserPlus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
  Repeat,
} from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

/** Menu Settings — hanya bisa diakses dengan kode sandi (default: admin123). */
export function SettingsPanel() {
  const verifySettingsPasscode = useDashboardStore((s) => s.verifySettingsPasscode);
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState("");

  function tryUnlock() {
    if (verifySettingsPasscode(passInput)) {
      setUnlocked(true);
      setPassError("");
      setPassInput("");
    } else {
      setPassError("Kode sandi salah. Coba lagi.");
    }
  }

  if (!unlocked) {
    return (
      <Card className="glass-card p-0 overflow-hidden max-w-md mx-auto mt-8">
        <div className="p-8 text-center">
          <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-brand-500/10 border border-brand-500/30 flex items-center justify-center">
            <Lock className="h-6 w-6 text-brand-500 dark:text-brand-400" />
          </div>
          <h3 className="text-sm font-semibold flex items-center justify-center gap-1.5">
            <Settings className="h-4 w-4" /> Menu Settings Terkunci
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5">
            Masukkan kode sandi untuk mengakses pengaturan procurement, entity, dan akses reassignment.
          </p>
          <div className="mt-5 space-y-3 text-left">
            <Label htmlFor="settings-pass" className="text-xs">Kode Sandi</Label>
            <Input
              id="settings-pass"
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") tryUnlock();
              }}
              placeholder="Kode sandi settings"
              className="bg-background/60"
              autoFocus
            />
            {passError && <p className="text-xs text-destructive">{passError}</p>}
            <Button
              onClick={tryUnlock}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white"
            >
              <KeyRound className="h-4 w-4 mr-1.5" /> Buka Settings
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return <SettingsContent onLock={() => setUnlocked(false)} />;
}

function SettingsContent({ onLock }: { onLock: () => void }) {
  const { toast } = useToast();
  // ===== Store =====
  const picList = useDashboardStore((s) => s.picList);
  const entities = useDashboardStore((s) => s.entities);
  const reassignmentUsers = useDashboardStore((s) => s.reassignmentUsers);
  const settingsPasscode = useDashboardStore((s) => s.settingsPasscode);
  const addPic = useDashboardStore((s) => s.addPic);
  const updatePic = useDashboardStore((s) => s.updatePic);
  const deletePic = useDashboardStore((s) => s.deletePic);
  const addEntity = useDashboardStore((s) => s.addEntity);
  const updateEntity = useDashboardStore((s) => s.updateEntity);
  const deleteEntity = useDashboardStore((s) => s.deleteEntity);
  const addReassignmentUser = useDashboardStore((s) => s.addReassignmentUser);
  const updateReassignmentUser = useDashboardStore((s) => s.updateReassignmentUser);
  const deleteReassignmentUser = useDashboardStore((s) => s.deleteReassignmentUser);
  const setSettingsPasscode = useDashboardStore((s) => s.setSettingsPasscode);

  // ===== State: PIC =====
  const [newPic, setNewPic] = useState("");
  const [picEditOpen, setPicEditOpen] = useState(false);
  const [picEditOld, setPicEditOld] = useState("");
  const [picEditValue, setPicEditValue] = useState("");

  // ===== State: Entity =====
  const [newEntityCode, setNewEntityCode] = useState("");
  const [newEntityName, setNewEntityName] = useState("");
  const [entityEditOpen, setEntityEditOpen] = useState(false);
  const [entityEditOld, setEntityEditOld] = useState("");
  const [entityEditCode, setEntityEditCode] = useState("");
  const [entityEditName, setEntityEditName] = useState("");

  // ===== State: User reassignment =====
  const [newUserName, setNewUserName] = useState("");
  const [newUserPass, setNewUserPass] = useState("");
  const [userEditOpen, setUserEditOpen] = useState(false);
  const [userEditId, setUserEditId] = useState("");
  const [userEditName, setUserEditName] = useState("");
  const [userEditPass, setUserEditPass] = useState("");
  const [passEditOpen, setPassEditOpen] = useState(false);
  const [passEditId, setPassEditId] = useState("");
  const [passEditName, setPassEditName] = useState("");
  const [passEditValue, setPassEditValue] = useState("");
  const [showPass, setShowPass] = useState<Record<string, boolean>>({});

  // ===== State: kode sandi settings =====
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  function err(msg: string | null) {
    if (msg) toast({ title: "Gagal", description: msg, variant: "destructive" });
    return !msg;
  }

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Header panel */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-md bg-brand-500/10 border border-brand-500/30 flex items-center justify-center">
            <Settings className="h-4.5 w-4.5 text-brand-500 dark:text-brand-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Settings</h2>
            <p className="text-[11px] text-muted-foreground">
              Kelola cakupan procurement, entity, dan akses reassignment PR
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={onLock} className="bg-secondary/40">
          <Lock className="h-3.5 w-3.5 mr-1.5" /> Kunci Settings
        </Button>
      </div>

      {/* ===== 1. PIC Procurement ===== */}
      <Card className="glass-card p-4">
        <div className="flex items-center gap-2 mb-1">
          <Users className="h-4 w-4 text-brand-500 dark:text-brand-400" />
          <h3 className="text-sm font-semibold">List Procurement (PIC)</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Daftar PIC procurement yang di-cover sistem. Tambah, edit, atau hapus sesuai struktur tim procurement.
        </p>
        <div className="flex gap-2 mb-3 flex-wrap">
          <Input
            value={newPic}
            onChange={(e) => setNewPic(e.target.value)}
            placeholder="Nama PIC baru, mis. Budi Santoso"
            className="h-8 text-xs bg-background/60 flex-1 min-w-48"
            onKeyDown={(e) => {
              if (e.key === "Enter" && err(addPic(newPic))) {
                toast({ title: "PIC ditambahkan", description: newPic });
                setNewPic("");
              }
            }}
          />
          <Button
            size="sm"
            onClick={() => {
              if (err(addPic(newPic))) {
                toast({ title: "PIC ditambahkan", description: newPic });
                setNewPic("");
              }
            }}
            className="h-8 text-xs bg-brand-600 hover:bg-brand-700 text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground border-b border-border/40">
                <th className="text-left font-medium px-2 py-1.5 w-10">#</th>
                <th className="text-left font-medium px-2 py-1.5">Nama PIC</th>
                <th className="text-right font-medium px-2 py-1.5 w-24">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {picList.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-2 py-4 text-center text-muted-foreground italic">
                    Belum ada PIC. Tambahkan minimal satu PIC.
                  </td>
                </tr>
              ) : (
                picList.map((p, i) => (
                  <tr key={p} className="border-b border-border/20 hover:bg-secondary/30">
                    <td className="px-2 py-1.5 text-muted-foreground">{i + 1}</td>
                    <td className="px-2 py-1.5 font-medium">{p}</td>
                    <td className="px-2 py-1.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px]"
                          onClick={() => {
                            setPicEditOld(p);
                            setPicEditValue(p);
                            setPicEditOpen(true);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px] text-destructive hover:text-destructive"
                          onClick={() => {
                            deletePic(p);
                            toast({ title: "PIC dihapus", description: p });
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ===== 2. Entity ===== */}
      <Card className="glass-card p-4">
        <div className="flex items-center gap-2 mb-1">
          <Building2 className="h-4 w-4 text-brand-500 dark:text-brand-400" />
          <h3 className="text-sm font-semibold">Entity yang Di-cover Procurement</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Atur entity mana saja yang dicakup procurement. Entity yang dihapus tidak lagi muncul pada filter dan ringkasan.
        </p>
        <div className="flex gap-2 mb-3 flex-wrap">
          <Input
            value={newEntityCode}
            onChange={(e) => setNewEntityCode(e.target.value.toUpperCase())}
            placeholder="Kode (mis. PJK)"
            className="h-8 text-xs bg-background/60 w-32"
          />
          <Input
            value={newEntityName}
            onChange={(e) => setNewEntityName(e.target.value)}
            placeholder="Nama entity (mis. Petrindo Jaya Kreasi)"
            className="h-8 text-xs bg-background/60 flex-1 min-w-48"
            onKeyDown={(e) => {
              if (e.key === "Enter" && err(addEntity(newEntityCode, newEntityName))) {
                toast({ title: "Entity ditambahkan", description: `${newEntityCode} — ${newEntityName}` });
                setNewEntityCode("");
                setNewEntityName("");
              }
            }}
          />
          <Button
            size="sm"
            onClick={() => {
              if (err(addEntity(newEntityCode, newEntityName))) {
                toast({ title: "Entity ditambahkan", description: `${newEntityCode} — ${newEntityName}` });
                setNewEntityCode("");
                setNewEntityName("");
              }
            }}
            className="h-8 text-xs bg-brand-600 hover:bg-brand-700 text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground border-b border-border/40">
                <th className="text-left font-medium px-2 py-1.5 w-24">Kode</th>
                <th className="text-left font-medium px-2 py-1.5">Nama Entity</th>
                <th className="text-right font-medium px-2 py-1.5 w-24">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {entities.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-2 py-4 text-center text-muted-foreground italic">
                    Belum ada entity. Tambahkan minimal satu entity.
                  </td>
                </tr>
              ) : (
                entities.map((e) => (
                  <tr key={e.code} className="border-b border-border/20 hover:bg-secondary/30">
                    <td className="px-2 py-1.5">
                      <Badge variant="outline" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30 font-mono">
                        {e.code}
                      </Badge>
                    </td>
                    <td className="px-2 py-1.5">{e.name}</td>
                    <td className="px-2 py-1.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px]"
                          onClick={() => {
                            setEntityEditOld(e.code);
                            setEntityEditCode(e.code);
                            setEntityEditName(e.name);
                            setEntityEditOpen(true);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px] text-destructive hover:text-destructive"
                          onClick={() => {
                            deleteEntity(e.code);
                            toast({ title: "Entity dihapus", description: e.code });
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ===== 3. Akses Reassignment ===== */}
      <Card className="glass-card p-4">
        <div className="flex items-center gap-2 mb-1">
          <Repeat className="h-4 w-4 text-brand-500 dark:text-brand-400" />
          <h3 className="text-sm font-semibold">Akses Assignment &amp; Reassignment PR</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Super admin dapat menambah, mengedit, dan menghapus akses reassignment untuk nama yang akan diatur.
          Orang pada daftar ini yang dapat melakukan <strong>Change Agent</strong> dan membuka menu <strong>Reassignment</strong> dengan kata sandinya.
        </p>
        <div className="flex gap-2 mb-3 flex-wrap">
          <Input
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            placeholder="Nama orang, mis. Dessi Marwati"
            className="h-8 text-xs bg-background/60 flex-1 min-w-44"
          />
          <Input
            value={newUserPass}
            onChange={(e) => setNewUserPass(e.target.value)}
            placeholder="Kata sandi"
            type="password"
            className="h-8 text-xs bg-background/60 w-40"
            onKeyDown={(e) => {
              if (e.key === "Enter" && err(addReassignmentUser(newUserName, newUserPass))) {
                toast({ title: "Akses reassignment ditambahkan", description: newUserName });
                setNewUserName("");
                setNewUserPass("");
              }
            }}
          />
          <Button
            size="sm"
            onClick={() => {
              if (err(addReassignmentUser(newUserName, newUserPass))) {
                toast({ title: "Akses reassignment ditambahkan", description: newUserName });
                setNewUserName("");
                setNewUserPass("");
              }
            }}
            className="h-8 text-xs bg-brand-600 hover:bg-brand-700 text-white"
          >
            <UserPlus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground border-b border-border/40">
                <th className="text-left font-medium px-2 py-1.5">Nama</th>
                <th className="text-left font-medium px-2 py-1.5">Kata Sandi</th>
                <th className="text-left font-medium px-2 py-1.5">Akses</th>
                <th className="text-right font-medium px-2 py-1.5 w-40">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {reassignmentUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-2 py-4 text-center text-muted-foreground italic">
                    Belum ada orang yang diberi akses reassignment.
                  </td>
                </tr>
              ) : (
                reassignmentUsers.map((u) => (
                  <tr key={u.id} className="border-b border-border/20 hover:bg-secondary/30">
                    <td className="px-2 py-1.5 font-medium">{u.name}</td>
                    <td className="px-2 py-1.5 font-mono">
                      <span className="flex items-center gap-1.5">
                        {showPass[u.id] ? u.password : "••••••••"}
                        <button
                          onClick={() => setShowPass((s) => ({ ...s, [u.id]: !s[u.id] }))}
                          className="text-muted-foreground hover:text-foreground"
                          title={showPass[u.id] ? "Sembunyikan sandi" : "Tampilkan sandi"}
                        >
                          {showPass[u.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </button>
                      </span>
                    </td>
                    <td className="px-2 py-1.5">
                      <Badge variant="outline" className="bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30">
                        Change Agent &amp; Reassignment
                      </Badge>
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px]"
                          title="Ganti sandi"
                          onClick={() => {
                            setPassEditId(u.id);
                            setPassEditName(u.name);
                            setPassEditValue("");
                            setPassEditOpen(true);
                          }}
                        >
                          <KeyRound className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px]"
                          title="Edit nama & sandi"
                          onClick={() => {
                            setUserEditId(u.id);
                            setUserEditName(u.name);
                            setUserEditPass(u.password);
                            setUserEditOpen(true);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-1.5 text-[10px] text-destructive hover:text-destructive"
                          title="Hapus akses"
                          onClick={() => {
                            deleteReassignmentUser(u.id);
                            toast({ title: "Akses reassignment dihapus", description: u.name });
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ===== 4. Kode sandi Settings ===== */}
      <Card className="glass-card p-4">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="h-4 w-4 text-brand-500 dark:text-brand-400" />
          <h3 className="text-sm font-semibold">Ganti Kode Sandi Settings</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Kode sandi ini dipakai untuk membuka menu Settings.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <Label className="text-[10px] text-muted-foreground">Kode saat ini</Label>
            <Input type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)} className="h-8 text-xs bg-background/60" />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground">Kode baru</Label>
            <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="h-8 text-xs bg-background/60" />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground">Konfirmasi kode baru</Label>
            <Input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} className="h-8 text-xs bg-background/60" />
          </div>
        </div>
        <Button
          size="sm"
          className="mt-3 h-8 text-xs bg-brand-600 hover:bg-brand-700 text-white"
          onClick={() => {
            if (oldPass !== settingsPasscode) {
              toast({ title: "Gagal", description: "Kode sandi saat ini salah.", variant: "destructive" });
              return;
            }
            if (!newPass) {
              toast({ title: "Gagal", description: "Kode sandi baru tidak boleh kosong.", variant: "destructive" });
              return;
            }
            if (newPass !== confirmPass) {
              toast({ title: "Gagal", description: "Konfirmasi kode sandi tidak cocok.", variant: "destructive" });
              return;
            }
            setSettingsPasscode(newPass);
            setOldPass("");
            setNewPass("");
            setConfirmPass("");
            toast({ title: "Kode sandi Settings diperbarui" });
          }}
        >
          <KeyRound className="h-3.5 w-3.5 mr-1" /> Simpan Kode Sandi
        </Button>
      </Card>

      {/* ===== Dialogs ===== */}
      {/* Edit PIC */}
      <Dialog open={picEditOpen} onOpenChange={setPicEditOpen}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle>Edit PIC Procurement</DialogTitle>
            <DialogDescription>Ubah nama PIC &quot;{picEditOld}&quot;.</DialogDescription>
          </DialogHeader>
          <Input
            value={picEditValue}
            onChange={(e) => setPicEditValue(e.target.value)}
            className="bg-background/60"
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPicEditOpen(false)}>Batal</Button>
            <Button
              className="bg-brand-600 hover:bg-brand-700 text-white"
              onClick={() => {
                if (err(updatePic(picEditOld, picEditValue))) {
                  toast({ title: "PIC diperbarui", description: `${picEditOld} → ${picEditValue}` });
                  setPicEditOpen(false);
                }
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Entity */}
      <Dialog open={entityEditOpen} onOpenChange={setEntityEditOpen}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle>Edit Entity</DialogTitle>
            <DialogDescription>Ubah entity &quot;{entityEditOld}&quot;.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div>
              <Label className="text-xs">Kode Entity</Label>
              <Input
                value={entityEditCode}
                onChange={(e) => setEntityEditCode(e.target.value.toUpperCase())}
                className="bg-background/60 font-mono"
              />
            </div>
            <div>
              <Label className="text-xs">Nama Entity</Label>
              <Input
                value={entityEditName}
                onChange={(e) => setEntityEditName(e.target.value)}
                className="bg-background/60"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEntityEditOpen(false)}>Batal</Button>
            <Button
              className="bg-brand-600 hover:bg-brand-700 text-white"
              onClick={() => {
                if (err(updateEntity(entityEditOld, { code: entityEditCode, name: entityEditName }))) {
                  toast({ title: "Entity diperbarui", description: `${entityEditCode} — ${entityEditName}` });
                  setEntityEditOpen(false);
                }
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit user reassignment */}
      <Dialog open={userEditOpen} onOpenChange={setUserEditOpen}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle>Edit Akses Reassignment</DialogTitle>
            <DialogDescription>Ubah nama dan/atau kata sandi &quot;{userEditName}&quot;.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div>
              <Label className="text-xs">Nama</Label>
              <Input
                value={userEditName}
                onChange={(e) => setUserEditName(e.target.value)}
                className="bg-background/60"
              />
            </div>
            <div>
              <Label className="text-xs">Kata Sandi</Label>
              <Input
                value={userEditPass}
                onChange={(e) => setUserEditPass(e.target.value)}
                className="bg-background/60"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserEditOpen(false)}>Batal</Button>
            <Button
              className="bg-brand-600 hover:bg-brand-700 text-white"
              onClick={() => {
                if (err(updateReassignmentUser(userEditId, { name: userEditName, password: userEditPass }))) {
                  toast({ title: "Akses reassignment diperbarui", description: userEditName });
                  setUserEditOpen(false);
                }
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ganti sandi user */}
      <Dialog open={passEditOpen} onOpenChange={setPassEditOpen}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle>Ganti Sandi — {passEditName}</DialogTitle>
            <DialogDescription>
              Sandi baru dipakai oleh {passEditName} untuk melakukan reassignment PR.
            </DialogDescription>
          </DialogHeader>
          <Input
            type="password"
            value={passEditValue}
            onChange={(e) => setPassEditValue(e.target.value)}
            placeholder="Kata sandi baru"
            className="bg-background/60"
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPassEditOpen(false)}>Batal</Button>
            <Button
              className="bg-brand-600 hover:bg-brand-700 text-white"
              onClick={() => {
                if (err(updateReassignmentUser(passEditId, { password: passEditValue }))) {
                  toast({ title: "Sandi diperbarui", description: passEditName });
                  setPassEditOpen(false);
                }
              }}
            >
              Simpan Sandi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
