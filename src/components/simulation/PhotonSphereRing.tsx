"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  /** Photon-sphere radius in world units */
  radius: number;
  spin: number;
};

/**
 * Visible photon sphere — unstable circular photon orbit as a thin luminous ring.
 * Spin slightly warps/brightens the ring.
 */
export function PhotonSphereRing({ radius, spin }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
    matRef.current.uniforms.uSpin.value = spin;
  });

  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
      <torusGeometry args={[radius, radius * 0.012, 16, 180]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uSpin;
          varying vec2 vUv;
          void main() {
            float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + vUv.x * 20.0);
            float beam = 0.65 + 0.35 * sin(vUv.x * 6.28318 + uSpin * 4.0);
            vec3 col = mix(vec3(1.0, 0.72, 0.35), vec3(0.7, 0.85, 1.0), uSpin * 0.5);
            float alpha = pulse * beam * 0.85;
            gl_FragColor = vec4(col * 1.4, alpha);
          }
        `}
      />
    </mesh>
  );
}
