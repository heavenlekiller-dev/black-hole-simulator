"use client";

import dynamic from "next/dynamic";
import { ControlPanel } from "./ControlPanel";
import { InfoPanel } from "./InfoPanel";
import { GrokChat } from "./GrokChat";

const BlackHoleScene = dynamic(
  () =>
    import("@/components/simulation/BlackHoleScene").then(
      (m) => m.BlackHoleScene,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#02040a] text-sm text-slate-500">
        Igniting accretion flow…
      </div>
    ),
  },
);

export function Observatory() {
  return (
    <div className="observatory-shell relative flex h-dvh w-full flex-col overflow-hidden lg:flex-row">
      <div className="z-10 w-full shrink-0 border-b border-white/8 lg:h-full lg:w-[300px] lg:border-b-0 lg:border-r">
        <ControlPanel />
      </div>

      <main className="relative min-h-0 min-w-0 flex-1">
        <BlackHoleScene />
        <div className="pointer-events-none absolute left-4 top-4 hidden rounded border border-white/10 bg-black/35 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-cyan-100/60 backdrop-blur md:block">
          Live viewport
        </div>
      </main>

      <div className="z-10 w-full shrink-0 border-t border-white/8 lg:h-full lg:w-[300px] lg:border-l lg:border-t-0">
        <InfoPanel />
      </div>

      <GrokChat />
    </div>
  );
}
