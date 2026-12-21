import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "K-MEDIA Lead Tracker",
  description: "WhatsApp lead capture, distribution and conversion tracking",
};

export const viewport: Viewport = { themeColor: "#060607", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
