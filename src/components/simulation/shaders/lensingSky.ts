/**
 * Background sky with approximate gravitational light deflection
 * near the black hole (strong-field toy model for real-time).
 */

export const lensingVertexShader = /* glsl */ `
varying vec3 vDir;

void main() {
  vDir = normalize(position);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = clip.xyww;
}
`;

export const lensingFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uRsScale;
uniform float uSpin;
uniform vec3 uBHPos;

varying vec3 vDir;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float stars(vec3 dir) {
  vec3 p = dir * 220.0;
  vec3 i = floor(p);
  float n = hash(i);
  float d = length(fract(p) - 0.5);
  float s = smoothstep(0.04, 0.0, d) * step(0.968, n);
  s *= 0.75 + 0.25 * sin(uTime * 2.2 + n * 40.0);
  return s;
}

void main() {
  vec3 dir = normalize(vDir);

  vec2 plane = normalize(vec2(dir.x, dir.z) + 1e-5);
  float impact = length(vec2(dir.x, dir.z));
  float rs = uRsScale * 2.0;
  float ph = uRsScale * (3.0 - uSpin * 0.85);

  // Stronger deflection near the photon orbit
  float defl = (rs * 1.15) / max(impact * 5.5 + 0.08, 0.04);
  defl *= smoothstep(1.35, 0.08, impact);
  defl *= 1.0 + 0.0 * length(uBHPos);

  // Secondary warp (shears field lines around the BH)
  float defl2 = defl * 0.45;
  vec3 warped = normalize(
    dir
    + vec3(plane.x, 0.0, plane.y) * defl * 0.55
    + vec3(-plane.y, 0.15 * uSpin, plane.x) * defl2 * 0.25
  );

  // Bright, narrow Einstein / photon-ring glow in the sky
  float ringCore = exp(-pow((impact - ph * 0.09) * 42.0, 2.0));
  float ringHalo = exp(-pow((impact - ph * 0.09) * 18.0, 2.0));
  float ring = ringCore * 1.1 + ringHalo * 0.45;
  ring *= 0.55 + 0.55 * uSpin;

  float star = stars(warped);
  star += stars(warped * 1.85) * 0.5;
  star += stars(normalize(warped + 0.015 * vec3(hash(warped)))) * 0.22;

  // Magnification near critical curve: stretch star density
  star *= 1.0 + defl * 1.8;

  vec3 space = vec3(0.008, 0.01, 0.028)
    + vec3(0.018, 0.01, 0.035) * pow(1.0 - abs(dir.y), 2.0);
  float band = exp(-pow(dir.y * 3.2, 2.0)) * 0.045;
  space += vec3(0.07, 0.06, 0.09) * band;

  vec3 color = space + vec3(0.95, 0.96, 1.0) * star;
  color += mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.88, 1.0), uSpin * 0.5) * ring * 0.95;

  // Darker capture cross-section
  float capture = smoothstep(ph * 0.085, ph * 0.015, impact);
  color *= 1.0 - 0.9 * capture * (1.0 - abs(dir.y) * 0.85);

  gl_FragColor = vec4(color, 1.0);
}
`;
