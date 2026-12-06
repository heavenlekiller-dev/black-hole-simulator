"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  accretionFragmentShader,
  accretionVertexShader,
} from "./shaders/accretionDisk";

type Props = {
  innerRM: number;
  outerRM: number;
  spin: number;
  inclinationRad: number;
  scaleM: number;
  photonRM: number;
};

/**
 * Faint secondary image hugging the photon sphere — suggests strong lensing
 * of the far-side disk without dominating the primary annulus.
 */
export function LensedDiskGhost({
  spin,
  inclinationRad,
  scaleM,
  photonRM,
}: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const inner = photonRM * scaleM * 0.98;
    const outer = photonRM * scaleM * 1.22;
    const geo = new THREE.RingGeometry(inner, outer, 160, 24);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [photonRM, scaleM]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
      uInclination: { value: inclinationRad },
      uInnerRM: { value: photonRM * 0.95 },
      uOuterRM: { value: photonRM * 1.25 },
      uRsScale: { value: scaleM },
      uBrightness: { value: 0.85 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    const m = matRef.current;
    if (!m) return;
    m.uniforms.uTime.value += delta * 0.55;
    m.uniforms.uSpin.value = spin;
    m.uniforms.uInclination.value = inclinationRad;
    m.uniforms.uInnerRM.value = photonRM * 0.95;
    m.uniforms.uOuterRM.value = photonRM * 1.25;
    m.uniforms.uRsScale.value = scaleM;
  });

  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={1}>
      <shaderMaterial
        ref={matRef}
        vertexShader={accretionVertexShader}
        fragmentShader={accretionFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
