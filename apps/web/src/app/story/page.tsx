import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ExplodedDishStage } from "@/components/ExplodedDishStage";

export default function StoryPage() {
  return (
    <main className="relative min-h-screen bg-[#1C0E19] text-[#FFF4E6]">
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#FFF4E6]/20 bg-[#251321]/75 px-4 py-2 font-space text-xs font-bold tracking-wider text-[#FFF4E6] uppercase backdrop-blur hover:border-[#FFD66B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Twiggy
        </Link>
        <Link
          href="/app"
          className="inline-flex items-center gap-2 rounded-full bg-[#F04B32] px-5 py-2 font-space text-xs font-bold tracking-wider text-[#FFF4E6] uppercase shadow-lg hover:bg-[#ff5a40]"
        >
          <Sparkles className="h-3.5 w-3.5" /> Chat With Genie
        </Link>
      </header>
      <ExplodedDishStage initialDishId="biryani" />
    </main>
  );
}
