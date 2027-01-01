/**
 * Kerr / Schwarzschild black-hole derived quantities.
 * Geometric units (G = c = 1) internally; SI display helpers for the UI.
 */

export type BHParams = {
  /** Mass in solar masses */
  mass: number;
  /** Dimensionless spin a* = J c / (G M²), range [0, 1) */
  spin: number;
  /** Observer inclination in degrees (0 = face-on, 90 = edge-on) */
  inclination: number;
};

/** Solar mass in kg */
export const M_SUN = 1.98847e30;
/** Schwarzschild radius of 1 M☉ in km */
export const RS_SUN_KM = 2.953;
/** Hawking temperature of 1 M☉ in Kelvin */
export const TH_SUN = 6.169e-8;

/** Schwarzschild radius rₛ = 2GM/c² (km) */
export function schwarzschildRadiusKm(massSolar: number): number {
  return RS_SUN_KM * massSolar;
}

/** Hawking temperature T_H ∝ 1/M (Kelvin) */
export function hawkingTemperature(massSolar: number): number {
  return TH_SUN / Math.max(massSolar, 1e-12);
}

/**
 * Prograde photon-sphere radius in units of M (geometric).
 * Schwarzschild: r_ph = 3M. Kerr: Bardeen et al. unstable photon orbit.
 */
export function photonSphereRM(spin: number): number {
  const a = clampSpin(spin);
  // r_ph / M = 2 (1 + cos(⅔ arccos(∓a)))
  const arg = Math.min(1, Math.max(-1, a));
  return 2 * (1 + Math.cos((2 / 3) * Math.acos(-arg)));
}

/** Photon sphere radius in km */
export function photonSphereKm(massSolar: number, spin: number): number {
  // r_ph = (r_ph/M) * (rₛ/2) since M = rₛ/2 in geometric units mapped to km
  return (photonSphereRM(spin) / 2) * schwarzschildRadiusKm(massSolar);
}

/**
 * Prograde ISCO radius in units of M (Bardeen, Press & Teukolsky 1972).
 * Schwarzschild: 6M. Approaches ~1M as a* → 1.
 */
export function iscoRM(spin: number): number {
  const a = clampSpin(spin);
  const z1 =
    1 +
    Math.cbrt(1 - a * a) *
      (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  return 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
}

/** ISCO radius in km */
export function iscoKm(massSolar: number, spin: number): number {
  return (iscoRM(spin) / 2) * schwarzschildRadiusKm(massSolar);
}

/** Outer disk radius in geometric M units (visual extent) */
export function diskOuterRM(spin: number): number {
  return Math.max(iscoRM(spin) * 4.5, 18);
}

export type DerivedQuantities = {
  rsKm: number;
  hawkingK: number;
  photonSphereKm: number;
  photonSphereRM: number;
  iscoKm: number;
  iscoRM: number;
  diskInnerRM: number;
  diskOuterRM: number;
};

export function deriveQuantities(params: BHParams): DerivedQuantities {
  const { mass, spin } = params;
  const rPh = photonSphereRM(spin);
  const rIsco = iscoRM(spin);
  return {
    rsKm: schwarzschildRadiusKm(mass),
    hawkingK: hawkingTemperature(mass),
    photonSphereKm: photonSphereKm(mass, spin),
    photonSphereRM: rPh,
    iscoKm: iscoKm(mass, spin),
    iscoRM: rIsco,
    diskInnerRM: rIsco,
    diskOuterRM: diskOuterRM(spin),
  };
}

/** Compact scientific formatting for readouts */
export function formatScientific(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e4 || abs < 1e-2) return value.toExponential(digits);
  if (abs >= 100) return value.toFixed(1);
  if (abs >= 1) return value.toFixed(digits);
  return value.toPrecision(digits);
}

function clampSpin(spin: number): number {
  return Math.min(0.998, Math.max(0, spin));
}
