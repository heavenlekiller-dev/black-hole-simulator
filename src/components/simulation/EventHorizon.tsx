"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  /** Horizon coordinate radius in world units (r = 2M) */
  radius: number;
  spin: number;
};

/**
 * Sharp black-hole shadow: hard absorbing sphere + thin outer glow only
 * (glow stays off the silhouette face so the edge stays crisp).
 */
export function EventHorizon({ radius, spin }: Props) {
  const glowRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    if (!glowRef.current) return;
    glowRef.current.uniforms.uTime.value += delta;
    glowRef.current.uniforms.uSpin.value = spin;
  });

  return (
    <group>
      {/* Hard capture surface — pure black, high tessellation for a clean edge */}
      <mesh>
        <sphereGeometry args={[radius, 96, 96]} />
        <meshBasicMaterial color="#000000" depthWrite />
      </mesh>

      {/* Slightly larger occluder to keep a crisp silhouette against additive disks */}
      <mesh>
        <sphereGeometry args={[radius * 1.002, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Thin Fresnel glow just outside the shadow (does not fill the face) */}
      <mesh scale={1.035}>
        <sphereGeometry args={[radius, 96, 96]} />
        <shaderMaterial
          ref={glowRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          uniforms={uniforms}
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
              float ndv = max(dot(normalize(-vNormal), normalize(vView)), 0.0);
              float rim = pow(1.0 - ndv, 4.5);
              float core = pow(1.0 - ndv, 10.0);
              float pulse = 0.9 + 0.1 * sin(uTime * 1.6);
              vec3 col = mix(vec3(1.0, 0.7, 0.35), vec3(0.75, 0.88, 1.0), uSpin * 0.5);
              float a = (rim * 0.35 + core * 0.55) * pulse;
              if (a < 0.02) discard;
              gl_FragColor = vec4(col, a);
            }
          `}
        />
      </mesh>
    </group>
  );
}
