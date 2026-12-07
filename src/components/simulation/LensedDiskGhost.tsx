"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  innerRM: number;
  outerRM: number;
  spin: number;
  inclinationRad: number;
  scaleM: number;
  photonRM: number;
};

/**
 * Continuous vertex warp — no sign discontinuities (avoids wedge artifacts).
 * Lifts the far azimuth into smooth top/bottom arcs around the photon orbit.
 */
const lensedVertex = /* glsl */ `
uniform float uWarp;
uniform float uSpin;
varying vec2 vUv;
varying vec3 vWorldPos;
varying float vFar;

void main() {
  vUv = uv;
  float phi = atan(position.z, position.x);
  // Smooth odd lift: peaks above and below on the far side, zero on the line of nodes
  float far = max(-sin(phi), 0.0); // far hemisphere if +z is toward camera-ish
  vFar = far;
  float lift = uWarp * far * far * (0.35 + 0.4 * uSpin) * cos(phi);
  vec3 pos = position + vec3(0.0, lift, 0.0);

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const lensedFragment = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uSpin;
uniform float uInclination;
uniform float uBrightness;
uniform float uInner;
uniform float uOuter;

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vFar;

void main() {
  float r = length(vWorldPos.xz);
  if (r < uInner || r > uOuter) discard;

  float t = clamp((r - uInner) / max(uOuter - uInner, 1e-3), 0.0, 1.0);
  float phi = atan(vWorldPos.z, vWorldPos.x);

  float spiral = 0.6 + 0.4 * sin(phi * 2.0 - log(max(r, 0.2)) * 2.8 - uTime * 0.7);
  // Narrow radial band hugging the photon orbit
  float envelope = smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.45, 1.0, t));
  envelope *= 0.35 + 0.65 * vFar; // emphasize far-side arcs

  float los = sin(uInclination) * sin(phi);
  float doppler = 1.0 / max(1.0 - 0.5 * los, 0.2);
  float beam = pow(doppler, 3.0);

  vec3 warm = vec3(1.0, 0.5, 0.18);
  vec3 cool = vec3(0.6, 0.82, 1.2);
  vec3 col = mix(warm, cool, smoothstep(0.85, 1.4, doppler));
  col = mix(col, vec3(1.25, 0.28, 0.12), 1.0 - smoothstep(0.45, 0.95, doppler));

  // Keep arcs off the shadow face (only elevated far-side glow)
  if (abs(vWorldPos.y) < uInner * 0.12 && length(vWorldPos.xz) < uOuter * 0.85) {
    discard;
  }

  float intensity = envelope * spiral * beam * uBrightness;
  float alpha = clamp(intensity * 0.5, 0.0, 0.4);
  if (alpha < 0.025) discard;

  gl_FragColor = vec4(col * intensity * 1.35, alpha);
}
`;

/**
 * Secondary (lensed) far-side disk image — smooth arcs near the photon sphere.
 */
export function LensedDiskGhost({
  spin,
  inclinationRad,
  scaleM,
  photonRM,
}: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const inner = photonRM * scaleM * 1.02;
    const outer = photonRM * scaleM * 1.45;
    const geo = new THREE.RingGeometry(inner, outer, 256, 64);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [photonRM, scaleM]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpin: { value: spin },
      uInclination: { value: inclinationRad },
      uBrightness: { value: 1.15 },
      uInner: { value: photonRM * scaleM * 1.02 },
      uOuter: { value: photonRM * scaleM * 1.45 },
      uWarp: { value: photonRM * scaleM * 1.1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, delta) => {
    const m = matRef.current;
    if (!m) return;
    m.uniforms.uTime.value += delta * 0.7;
    m.uniforms.uSpin.value = spin;
    m.uniforms.uInclination.value = inclinationRad;
    m.uniforms.uInner.value = photonRM * scaleM * 1.02;
    m.uniforms.uOuter.value = photonRM * scaleM * 1.45;
    m.uniforms.uWarp.value = photonRM * scaleM * (1.0 + 0.35 * spin);
  });

  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={2}>
      <shaderMaterial
        ref={matRef}
        vertexShader={lensedVertex}
        fragmentShader={lensedFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
