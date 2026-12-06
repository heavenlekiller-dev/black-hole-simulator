"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  /** Schwarzschild radius in world units (rₛ = 2M → radius = scaleM) */
  radius: number;
  spin: number;
};

/** Dark silhouette with a faint photon-ring rim glow. */
export function EventHorizon({ radius, spin }: Props) {
  const rimRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!rimRef.current) return;
    const mat = rimRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.35 + 0.08 * Math.sin(clock.elapsedTime * 1.5) + spin * 0.1;
  });

  return (
    <group>
      {/* Capture surface — pure absorbing black */}
      <mesh>
        <sphereGeometry args={[radius * 0.98, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Soft Fresnel-like rim suggesting the photon orbit glow near the horizon */}
      <mesh ref={rimRef} scale={1.02}>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshBasicMaterial
          color="#ffb36b"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}
