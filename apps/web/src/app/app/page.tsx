import React, { Suspense } from "react";
import GenieApp from "@/components/GenieApp";

export default function AppStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#FFF4E6] text-[#251321]">
          <p className="font-space text-xs font-bold tracking-[0.18em] uppercase">Waking Genie...</p>
        </div>
      }
    >
      <GenieApp />
    </Suspense>
  );
}
