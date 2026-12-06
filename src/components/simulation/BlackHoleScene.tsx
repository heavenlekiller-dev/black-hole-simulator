"use client";

import { Suspense, useEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, AdaptiveDpr, AdaptiveEvents } from "@react-three/drei";
import * as THREE from "three";
import { useObservatoryStore } from "@/lib/store";
import { AccretionDisk } from "./AccretionDisk";
import { EventHorizon } from "./EventHorizon";
import { PhotonSphereRing } from "./PhotonSphereRing";
import { LensingSky } from "./LensingSky";
import { LensedDiskGhost } from "./LensedDiskGhost";

/** World units per geometric mass M (horizon at r=2M → radius 2×SCALE_M) */
const SCALE_M = 1.0;

/** Keep the disk visually compact so it fits inside the viewport with margin. */
function visualOuterRM(isco: number): number {
  return Math.min(Math.max(isco * 2.6, 8), 11);
}

/** Map inclination slider → camera polar angle (disk fixed in XZ). */
function InclinationCamera({ inclinationDeg }: { inclinationDeg: number }) {
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const polar = THREE.MathUtils.clamp(
      (inclinationDeg * Math.PI) / 180,
      0.08,
      Math.PI * 0.48,
    );
    const distance = 34;
    camera.position.set(
      distance * Math.sin(polar) * 0.05,
      distance * Math.cos(polar),
      distance * Math.sin(Math.max(polar, 0.12)),
    );
    camera.near = 0.1;
    camera.far = 300;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [inclinationDeg, camera]);

  return null;
}

function SceneContents() {
  const spin = useObservatoryStore((s) => s.spin);
  const inclination = useObservatoryStore((s) => s.inclination);
  const derived = useObservatoryStore((s) => s.derived);

  const inclinationRad = useMemo(
    () => (inclination * Math.PI) / 180,
    [inclination],
  );

  const horizonR = 2 * SCALE_M;
  const photonWorld = derived.photonSphereRM * SCALE_M;
  const outerRM = visualOuterRM(derived.diskInnerRM);

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fog attach="fog" args={["#02040a", 55, 140]} />

      <LensingSky scaleM={SCALE_M} spin={spin} />

      <ambientLight intensity={0.05} />
      <pointLight
        position={[0, 0.15, 0]}
        intensity={1.4}
        color="#ffb070"
        distance={40}
      />

      <EventHorizon radius={horizonR} spin={spin} />
      <PhotonSphereRing radius={photonWorld} spin={spin} />
      <AccretionDisk
        innerRM={derived.diskInnerRM}
        outerRM={outerRM}
        spin={spin}
        inclinationRad={inclinationRad}
        scaleM={SCALE_M}
      />
      <LensedDiskGhost
        innerRM={derived.diskInnerRM}
        outerRM={outerRM}
        spin={spin}
        inclinationRad={inclinationRad}
        scaleM={SCALE_M}
        photonRM={derived.photonSphereRM}
      />

      <InclinationCamera inclinationDeg={inclination} />

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={18}
        maxDistance={70}
        minPolarAngle={0.08}
        maxPolarAngle={Math.PI * 0.48}
        target={[0, 0, 0]}
      />
      <AdaptiveDpr pixelated />
      <AdaptiveEvents />
    </>
  );
}

export function BlackHoleScene() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.2;
        }}
        camera={{ position: [0, 14, 32], fov: 36, near: 0.1, far: 300 }}
      >
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#05070f]/80 to-transparent" />
    </div>
  );
}
