# Photon Sphere

Interactive real-time black hole observatory — Kerr spacetime, relativistic accretion disk (GLSL), Doppler beaming, gravitational lensing, photon sphere, and Grok-assisted physics Q&A.

Built with **Next.js 15 (App Router)**, **TypeScript**, **React Three Fiber**, **Three.js**, **Tailwind CSS**, and custom shaders.

## Features

- High-quality thin accretion disk (spiral turbulence + blackbody gradient — not particle blobs)
- Doppler beaming / chromatic shift vs inclination
- Approximate gravitational lensing on the sky + secondary disk image near the photon sphere
- Visible photon-sphere ring
- Live controls: mass (M☉), spin a*, camera inclination
- Diagnostics: rₛ, T_H, r_ph, ISCO (km + geometric units)
- Grok chat panel (uses `XAI_API_KEY` when set; otherwise local physics answers)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build && npm start   # production
```

Optional: set `XAI_API_KEY` for live Grok replies via `/api/grok`.

## Project layout

```
src/
  app/                 # App Router pages + Grok API route
  components/
    observatory/       # Control / info / chat UI
    simulation/        # R3F scene + GLSL materials
  lib/                 # Physics derivations + Zustand store
```

## Physics notes

Geometric units (G = c = 1). Display uses:

- rₛ ≈ 2.95 km × (M / M☉)
- T_H ≈ 6.17×10⁻⁸ K × (M☉ / M)
- Prograde photon orbit & ISCO from Kerr formulae (Bardeen et al.)

## Liens

- Application en cours : https://quick-orion-r11rgft.tmp.now
- Profil X : https://x.com/heavenlekiller

## Status

Core simulation + observatory UI in active development.