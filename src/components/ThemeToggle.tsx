"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Tombol pengatur mode gelap / terang.
 * Ikon mengikuti tema aktif lewat utilitas `dark:` Tailwind (tanpa state React),
 * sehingga aman terhadap hydration mismatch. Pilihan tersimpan di localStorage ("petrindo-theme").
 */
export function ThemeToggle() {
  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", !isDark);
    try {
      localStorage.setItem("petrindo-theme", !isDark ? "dark" : "light");
    } catch {}
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={toggleTheme}
      title="Ganti mode gelap / terang"
      className="bg-secondary/40 border-border/50 hover:bg-secondary/60"
    >
      <Sun className="h-4 w-4 hidden dark:block" />
      <Moon className="h-4 w-4 dark:hidden" />
      <span className="hidden sm:inline ml-1.5 text-xs">Ganti Mode</span>
    </Button>
  );
}
