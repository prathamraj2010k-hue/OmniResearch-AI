
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OmniResearch AI - From Questions to Verified Knowledge",
  description:
    "Token-optimised multi-agent research platform: Research, Analysis (with built-in verification) and Report agents produce cited, fact-checked research reports.",
};

export default function ResearchLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
