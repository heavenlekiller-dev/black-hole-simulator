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
 * Sharp Fresnel silhouette + thin bright equatorial core ring.
 */
export function PhotonSphereRing({ radius, spin }: Props) {
  const shellRef = useRef<THREE.ShaderMaterial>(null);
  const torusRef = useRef<THREE.ShaderMaterial>(null);
  const coreRef = useRef<THREE.ShaderMaterial>(null);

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

  const coreUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    for (const ref of [shellRef, torusRef, coreRef]) {
      if (!ref.current) continue;
      ref.current.uniforms.uTime.value += delta;
      ref.current.uniforms.uSpin.value = spin;
    }
  });

  return (
    <group>
      {/* Tight Fresnel shell → crisp circular photon-ring silhouette */}
      <mesh>
        <sphereGeometry args={[radius, 96, 96]} />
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
              float ndv = max(dot(normalize(vNormal), normalize(vView)), 0.0);
              // Higher power = thinner, sharper rim
              // Very high power → razor-thin silhouette ring (not a face stripe)
              float fres = pow(1.0 - ndv, 7.5);
              float core = pow(1.0 - ndv, 16.0);
              float pulse = 0.94 + 0.06 * sin(uTime * 2.4);
              vec3 warm = vec3(1.0, 0.82, 0.48);
              vec3 cool = vec3(0.72, 0.92, 1.0);
              vec3 col = mix(warm, cool, uSpin * 0.6);
              float alpha = (fres * 1.05 + core * 1.8) * pulse * (0.75 + 0.25 * uSpin);
              if (alpha < 0.02) discard;
              gl_FragColor = vec4(col * (1.7 + core * 1.5), clamp(alpha, 0.0, 0.98));
            }
          `}
        />
      </mesh>

      {/* Thin equatorial spark — low alpha so it does not bisect the shadow */}
      <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
        <torusGeometry args={[radius, radius * 0.0035, 10, 256]} />
        <shaderMaterial
          ref={coreRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          depthTest
          uniforms={coreUniforms}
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
              float pulse = 0.85 + 0.15 * sin(uTime * 3.0 + vUv.x * 24.0);
              vec3 col = mix(vec3(1.0, 0.88, 0.6), vec3(0.88, 0.96, 1.0), uSpin * 0.55);
              gl_FragColor = vec4(col * 1.8, pulse * 0.45);
            }
          `}
        />
      </mesh>

      {/* Soft equatorial halo */}
      <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
        <torusGeometry args={[radius, radius * 0.012, 8, 192]} />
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
              float pulse = 0.8 + 0.2 * sin(uTime * 1.6 + vUv.x * 10.0);
              vec3 col = mix(vec3(1.0, 0.68, 0.32), vec3(0.68, 0.82, 1.0), uSpin * 0.5);
              gl_FragColor = vec4(col, pulse * 0.16);
            }
          `}
        />
      </mesh>
    </group>
  );
}
