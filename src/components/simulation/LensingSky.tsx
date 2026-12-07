"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  lensingFragmentShader,
  lensingVertexShader,
} from "./shaders/lensingSky";

type Props = {
  scaleM: number;
  spin: number;
  horizonR: number;
};

/** Dense starfield sky dome with camera-relative gravitational deflection. */
export function LensingSky({ scaleM, spin, horizonR }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRsScale: { value: scaleM },
      uSpin: { value: spin },
      uHorizonR: { value: horizonR },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
    matRef.current.uniforms.uRsScale.value = scaleM;
    matRef.current.uniforms.uSpin.value = spin;
    matRef.current.uniforms.uHorizonR.value = horizonR;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[220, 96, 96]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={lensingVertexShader}
        fragmentShader={lensingFragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
