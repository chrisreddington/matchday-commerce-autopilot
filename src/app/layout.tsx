import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Matchday Commerce Autopilot",
  description: "World Cup matchday campaign demo built with Codex.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
