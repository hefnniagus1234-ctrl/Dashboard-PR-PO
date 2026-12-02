import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Petrindo — PR Monitoring Dashboard",
  description: "Petrindo — Monitoring PR-PO berbasis SLA, distribusi PIC procurement, aging distribution SCM standard, dan manual reassignment.",
  keywords: ["Petrindo", "Petrindo Jaya Kreasi", "PR Monitoring", "Procurement", "Lead Time", "SLA"],
  authors: [{ name: "Petrindo Procurement Department" }],
  icons: {
    icon: "/logo.svg",
  },
};

// Terapkan tema tersimpan (gelap/terang) sebelum render untuk mencegah flash
const themeInitScript = `(function(){try{var t=localStorage.getItem("petrindo-theme");if(t==="light"){document.documentElement.classList.remove("dark")}}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
