import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EmDash Shop Plugin",
  description: "Cloudflare Worker-compatible EmDash shop plugin",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif" }}>{children}</body>
    </html>
  );
}
