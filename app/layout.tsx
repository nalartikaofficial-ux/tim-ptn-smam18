import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  fallback: ["Segoe UI", "system-ui", "-apple-system", "sans-serif"],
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
      className={`${plusJakartaSans.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
