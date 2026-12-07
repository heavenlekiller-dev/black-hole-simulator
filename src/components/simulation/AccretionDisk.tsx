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
  /** World units per geometric M */
  scaleM: number;
  brightness?: number;
};

/**
 * Thin luminous accretion disk with custom GLSL material.
 * High-segment annulus in the XZ plane for sharp radial structure.
 */
export function AccretionDisk({
  innerRM,
  outerRM,
  spin,
  inclinationRad,
  scaleM,
  brightness = 2.15,
}: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const inner = Math.max(innerRM * scaleM * 0.98, scaleM * 1.05);
    const outer = outerRM * scaleM;
    // Dense tessellation keeps spiral filaments sharp when close to the camera
    const geo = new THREE.RingGeometry(inner, outer, 320, 128);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [innerRM, outerRM, scaleM]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
      uInclination: { value: inclinationRad },
      uInnerRM: { value: innerRM },
      uOuterRM: { value: outerRM },
      uRsScale: { value: scaleM },
      uBrightness: { value: brightness },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    const m = matRef.current;
    if (!m) return;
    m.uniforms.uTime.value += delta;
    m.uniforms.uSpin.value = spin;
    m.uniforms.uInclination.value = inclinationRad;
    m.uniforms.uInnerRM.value = innerRM;
    m.uniforms.uOuterRM.value = outerRM;
    m.uniforms.uRsScale.value = scaleM;
    m.uniforms.uBrightness.value = brightness;
  });

  return (
    <mesh geometry={geometry} frustumCulled={false}>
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
