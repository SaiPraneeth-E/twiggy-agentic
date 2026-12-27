import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif, Space_Grotesk } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400"],
  style: ["normal", "italic"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-mono-ui",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "TWIGGY — Cravings Have a New Language | Genie AI Food Ordering",
  description:
    "Cinematic Indian food discovery powered by Genie AI and authenticated MCP tools across six Indian cities. Strict backend diet, allergen, and budget guardrails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${instrumentSerif.variable} ${spaceGrotesk.variable} scroll-smooth`}
    >
      <body className="font-sans antialiased bg-[#FFF4E6] text-[#251321] selection:bg-[#F04B32]/20 selection:text-[#251321]">
        {children}
      </body>
    </html>
  );
}
