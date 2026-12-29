import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TIM PTN — SMA Muhammadiyah 18 Jakarta",
  description:
    "Pusat Analisis dan Sistem Pengambilan Keputusan Jalur Masuk PTN (SNBP, SNBT, Mandiri & Kedinasan) — School of Champion",
  icons: {
    icon: "/logo-tim-ptn.png",
    shortcut: "/logo-tim-ptn.png",
    apple: "/logo-tim-ptn.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
