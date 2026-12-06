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
 * Visible photon sphere — unstable circular photon orbit.
 * Combines a silhouette glow shell with a thin equatorial torus.
 */
export function PhotonSphereRing({ radius, spin }: Props) {
  const shellRef = useRef<THREE.ShaderMaterial>(null);
  const torusRef = useRef<THREE.ShaderMaterial>(null);

  const shellUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const torusUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (shellRef.current) {
      shellRef.current.uniforms.uTime.value += delta;
      shellRef.current.uniforms.uSpin.value = spin;
    }
    if (torusRef.current) {
      torusRef.current.uniforms.uTime.value += delta;
      torusRef.current.uniforms.uSpin.value = spin;
    }
  });

  return (
    <group>
      {/* Fresnel shell → circular photon-ring silhouette around the shadow */}
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          ref={shellRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.FrontSide}
          uniforms={shellUniforms}
          vertexShader={`
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
              vec4 world = modelMatrix * vec4(position, 1.0);
              vNormal = normalize(mat3(modelMatrix) * normal);
              vView = normalize(cameraPosition - world.xyz);
              gl_Position = projectionMatrix * viewMatrix * world;
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uSpin;
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
              float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.2);
              float pulse = 0.85 + 0.15 * sin(uTime * 1.8);
              vec3 col = mix(vec3(1.0, 0.7, 0.35), vec3(0.75, 0.88, 1.0), uSpin * 0.55);
              float alpha = fres * pulse * (0.55 + 0.25 * uSpin);
              if (alpha < 0.02) discard;
              gl_FragColor = vec4(col * 1.3, alpha);
            }
          `}
        />
      </mesh>

      {/* Subtle equatorial marker for the orbital plane */}
      <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
        <torusGeometry args={[radius, radius * 0.006, 10, 160]} />
        <shaderMaterial
          ref={torusRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={torusUniforms}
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
              float pulse = 0.7 + 0.3 * sin(uTime * 2.0 + vUv.x * 16.0);
              vec3 col = mix(vec3(1.0, 0.72, 0.35), vec3(0.7, 0.85, 1.0), uSpin * 0.5);
              gl_FragColor = vec4(col, pulse * 0.35);
            }
          `}
        />
      </mesh>
    </group>
  );
}
