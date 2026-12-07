"use client";

import { useObservatoryStore } from "@/lib/store";

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[11px] uppercase tracking-[0.18em] text-cyan-100/55">
          {label}
        </span>
        <span className="font-mono text-sm text-amber-100/90">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="control-slider w-full"
      />
    </label>
  );
}

export function ControlPanel() {
  const mass = useObservatoryStore((s) => s.mass);
  const spin = useObservatoryStore((s) => s.spin);
  const inclination = useObservatoryStore((s) => s.inclination);
  const setMass = useObservatoryStore((s) => s.setMass);
  const setSpin = useObservatoryStore((s) => s.setSpin);
  const setInclination = useObservatoryStore((s) => s.setInclination);
  const setChatOpen = useObservatoryStore((s) => s.setChatOpen);
  const autoOrbit = useObservatoryStore((s) => s.autoOrbit);
  const setAutoOrbit = useObservatoryStore((s) => s.setAutoOrbit);
  const applyPreset = useObservatoryStore((s) => s.applyPreset);

  return (
    <aside className="panel flex h-full flex-col gap-6 overflow-y-auto p-5">
      <header>
        <p className="text-[10px] uppercase tracking-[0.28em] text-cyan-300/50">
          Observatory
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl leading-tight text-white">
          Photon Sphere
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300/75">
          Real-time Kerr black hole with relativistic accretion disk, Doppler
          beaming, and gravitational lensing.
        </p>
      </header>

      <div className="space-y-5 border-t border-white/8 pt-5">
        <SliderRow
          label="Mass (M☉)"
          value={mass}
          min={1}
          max={1e10}
          step={mass < 100 ? 1 : mass < 1e6 ? 100 : 1e6}
          display={`${mass >= 1000 ? mass.toExponential(2) : mass.toFixed(0)} M☉`}
          onChange={setMass}
        />
        {/* Mass ladder + named quick presets (Sgr A* / M87* set M, a*, i) */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Stellar 10", v: 10 as number | null },
            { label: "IMBH 10³", v: 1e3 as number | null },
            { label: "Sgr A*", v: null as number | null, preset: "sgra" as const },
            { label: "M87*", v: null as number | null, preset: "m87" as const },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() =>
                p.preset ? applyPreset(p.preset) : setMass(p.v as number)
              }
              className="rounded border border-white/10 bg-white/3 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-300/80 transition hover:border-cyan-400/40 hover:text-cyan-100"
            >
              {p.label}
            </button>
          ))}
        </div>

        <SliderRow
          label="Spin a*"
          value={spin}
          min={0}
          max={0.998}
          step={0.002}
          display={spin.toFixed(3)}
          onChange={setSpin}
        />

        <SliderRow
          label="Inclination"
          value={inclination}
          min={5}
          max={85}
          step={1}
          display={`${inclination.toFixed(0)}°`}
          onChange={setInclination}
        />
      </div>

      <div className="mt-auto space-y-3 border-t border-white/8 pt-5">
        <button
          type="button"
          onClick={() => setAutoOrbit(!autoOrbit)}
          className={`w-full rounded border px-3 py-2.5 text-sm font-medium transition ${
            autoOrbit
              ? "border-amber-400/40 bg-amber-400/15 text-amber-100"
              : "border-white/15 bg-white/5 text-slate-200 hover:border-amber-400/30 hover:text-amber-100"
          }`}
        >
          {autoOrbit ? "Orbite automatique · ON" : "Orbite automatique"}
        </button>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="w-full rounded border border-cyan-400/30 bg-cyan-400/10 px-3 py-2.5 text-sm font-medium text-cyan-100 transition hover:bg-cyan-400/20"
        >
          Ask Grok about this BH
        </button>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Drag to orbit · scroll to zoom · shaders run on GPU for ~60 FPS.
        </p>
      </div>
    </aside>
  );
}
