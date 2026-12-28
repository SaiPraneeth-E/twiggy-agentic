import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["600", "700", "800"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jb-mono",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "TWIGGY GENIE — Kitchen Ticket AI Food Ordering",
  description:
    "Unmistakably bold Indian food discovery powered by Genie AI and authenticated MCP tools across six Indian cities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${fraunces.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body className="font-sans antialiased bg-[#F7EBDA] text-[#1D0F19] selection:bg-[#FFD66B] selection:text-[#1D0F19]">
        {children}
      </body>
    </html>
  );
}
