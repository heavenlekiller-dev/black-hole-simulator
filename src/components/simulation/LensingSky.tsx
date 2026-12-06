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
};

/** Starfield sky dome with approximate gravitational deflection near the BH. */
export function LensingSky({ scaleM, spin }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRsScale: { value: scaleM },
      uSpin: { value: spin },
      uBHPos: { value: new THREE.Vector3(0, 0, 0) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
    matRef.current.uniforms.uRsScale.value = scaleM;
    matRef.current.uniforms.uSpin.value = spin;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[200, 64, 64]} />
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
