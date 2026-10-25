import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aksiva AI - Platform Analitik Reputasi & Intelijen Opini Publik",
  description: "Platform intelijen kecerdasan buatan untuk analisis ulasan pelanggan multi-channel, ABSA, dan rekomendasi eksekutif C-Level berbasis Google Gemini.",
  keywords: ["reputation intelligence", "sentiment analysis", "ABSA", "customer reviews", "executive insights", "AI analytics"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`h-full antialiased ${jakarta.variable}`}>
      <body className="min-h-full flex flex-col bg-slate-950 font-sans text-slate-100 selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
