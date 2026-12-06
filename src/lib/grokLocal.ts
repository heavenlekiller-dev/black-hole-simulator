import { formatScientific, type BHParams, type DerivedQuantities } from "./physics";

/** Lightweight offline answers when no XAI_API_KEY is configured. */
export function localGrokReply(
  question: string,
  params: BHParams,
  derived: DerivedQuantities,
): string {
  const q = question.toLowerCase();
  const ctx = `Current BH: M=${formatScientific(params.mass)} M☉, a*=${params.spin.toFixed(3)}, i=${params.inclination.toFixed(0)}°. rₛ=${formatScientific(derived.rsKm)} km, T_H=${formatScientific(derived.hawkingK)} K, r_ph=${formatScientific(derived.photonSphereKm)} km (${derived.photonSphereRM.toFixed(3)} M), ISCO=${formatScientific(derived.iscoKm)} km (${derived.iscoRM.toFixed(3)} M).`;

  if (/hawking|temp[eé]rature|rayonn/.test(q)) {
    return `${ctx}\n\nHawking temperature scales as 1/M. Stellar-mass holes are warmer than supermassive ones, but still tiny — for this mass T_H ≈ ${formatScientific(derived.hawkingK)} K, far below the CMB.`;
  }
  if (/photon|sph[eè]re|lumi[eè]re/.test(q)) {
    return `${ctx}\n\nThe photon sphere is the unstable circular null orbit. In Schwarzschild geometry it sits at 3M (1.5 rₛ). With spin a*=${params.spin.toFixed(3)}, the prograde photon orbit moves inward to ${derived.photonSphereRM.toFixed(3)} M. Light can skim this region and form the bright photon ring.`;
  }
  if (/isco|disque|disk|accretion|accr[eé]tion/.test(q)) {
    return `${ctx}\n\nThe ISCO is where stable circular timelike orbits end. Schwarzschild: 6M. Kerr prograde ISCO drops toward ~1M as a*→1. Your disk is truncated near ${derived.iscoRM.toFixed(3)} M, which is why the inner rim is so hot and bright.`;
  }
  if (/doppler|beaming|redshift|blueshift|asym/.test(q)) {
    return `${ctx}\n\nKeplerian orbital motion plus special-relativistic beaming makes the approaching side brighter and bluer, while the receding side is dimmer and redder. Edge-on views (high inclination — you are at ${params.inclination.toFixed(0)}°) maximize this asymmetry — the classic look of M87* / Sgr A* images.`;
  }
  if (/lens|einstein|ring|d[eé]flexion|deflect/.test(q)) {
    return `${ctx}\n\nSpacetime curvature deflects photon paths. Rays that skim near the photon sphere can loop and produce a secondary image of the far side of the disk — the thin ring you see hugging r_ph. Stronger spin tightens that critical impact parameter.`;
  }
  if (/schwarzschild|rayon|radius|r_s|rs\b/.test(q)) {
    return `${ctx}\n\nrₛ = 2GM/c² ≈ 2.95 km × (M/M☉). For this mass, rₛ ≈ ${formatScientific(derived.rsKm)} km. Everything inside is causally disconnected from distant observers.`;
  }
  if (/spin|kerr|a\*|frame/.test(q)) {
    return `${ctx}\n\nDimensionless spin a* = Jc/(GM²). It frame-drags spacetime, shrinks the prograde ISCO and photon orbit, and boosts Doppler contrast in the disk. a*=0 is Schwarzschild; a*→1 is an extremal Kerr hole.`;
  }

  return `${ctx}\n\nAsk about Hawking temperature, the photon sphere, ISCO, Doppler beaming, gravitational lensing, spin, or the Schwarzschild radius — or set XAI_API_KEY to talk to Grok live.`;
}
