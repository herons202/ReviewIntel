import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aksiva AI - Turn Customer Reviews Into Business Insights",
  description: "Analyze customer feedback, identify key issues, and get actionable business insights with AI-powered sentiment and topic analysis.",
  keywords: ["customer feedback", "sentiment analysis", "reviews", "business insights", "AI analytics"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white">{children}</body>
    </html>
  );
}