"use client";

import { formatScientific } from "@/lib/physics";
import { useObservatoryStore } from "@/lib/store";

function Row({
  symbol,
  name,
  value,
  unit,
}: {
  symbol: string;
  name: string;
  value: string;
  unit: string;
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-b border-white/6 py-3 last:border-0">
      <span className="font-mono text-cyan-300/90">{symbol}</span>
      <span className="text-right font-mono text-sm text-amber-50/95">
        {value}{" "}
        <span className="text-slate-500">{unit}</span>
      </span>
      <span className="col-span-2 text-[11px] text-slate-400/80">{name}</span>
    </div>
  );
}

export function InfoPanel() {
  const mass = useObservatoryStore((s) => s.mass);
  const spin = useObservatoryStore((s) => s.spin);
  const inclination = useObservatoryStore((s) => s.inclination);
  const d = useObservatoryStore((s) => s.derived);

  return (
    <aside className="panel flex h-full flex-col overflow-y-auto p-5">
      <header className="mb-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-amber-200/45">
          Diagnostics
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-lg text-white">
          Derived spacetime
        </h2>
      </header>

      <div className="mt-2">
        <Row
          symbol={"r\u209B"}
          name="Schwarzschild radius"
          value={formatScientific(d.rsKm)}
          unit="km"
        />
        <Row
          symbol="Tₕ"
          name="Hawking temperature"
          value={formatScientific(d.hawkingK)}
          unit="K"
        />
        <Row
          symbol="rₚₕ"
          name="Photon sphere (prograde)"
          value={formatScientific(d.photonSphereKm)}
          unit="km"
        />
        <Row
          symbol="rₚₕ/M"
          name="Photon sphere (geometric)"
          value={d.photonSphereRM.toFixed(3)}
          unit="M"
        />
        <Row
          symbol="ISCO"
          name="Innermost stable circular orbit"
          value={formatScientific(d.iscoKm)}
          unit="km"
        />
        <Row
          symbol="rᵢₛₒ/M"
          name="ISCO (geometric)"
          value={d.iscoRM.toFixed(3)}
          unit="M"
        />
      </div>

      <div className="mt-4 rounded border border-white/8 bg-black/25 p-3 text-[12px] leading-relaxed text-slate-400">
        <p>
          <span className="text-slate-300">M = {formatScientific(mass)} M☉</span>
          {" · "}
          a* = {spin.toFixed(3)}
          {" · "}
          i = {inclination.toFixed(0)}°
        </p>
        <p className="mt-2">
          Doppler beaming brightens the approaching limb; higher inclination
          exaggerates the blue/red asymmetry. Raising a* pulls ISCO and the
          photon orbit inward.
        </p>
      </div>
    </aside>
  );
}
