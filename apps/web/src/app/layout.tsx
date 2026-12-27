import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Genie by Twiggy — AI Food Ordering & MCP Platform",
  description:
    "Order food naturally across 6 Indian cities with strict backend dietary, allergen, and budget guardrails powered by authenticated MCP tools.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-orange-100 selection:text-orange-900">
        {children}
      </body>
    </html>
  );
}
