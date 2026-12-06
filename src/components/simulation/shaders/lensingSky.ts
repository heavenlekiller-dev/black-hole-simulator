/**
 * Background sky with approximate gravitational light deflection
 * near the black hole (strong-field toy model for real-time).
 */

export const lensingVertexShader = /* glsl */ `
varying vec3 vDir;

void main() {
  // Sky sphere: use object-space position as direction
  vDir = normalize(position);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Push to far plane so depth always loses to the scene
  gl_Position = clip.xyww;
}
`;

export const lensingFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uRsScale; // 1M in world units
uniform float uSpin;
uniform vec3 uBHPos;

varying vec3 vDir;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

// Sparse star field
float stars(vec3 dir) {
  vec3 p = dir * 180.0;
  vec3 i = floor(p);
  float n = hash(i);
  float d = length(fract(p) - 0.5);
  float s = smoothstep(0.045, 0.0, d) * step(0.965, n);
  // Twinkle
  s *= 0.7 + 0.3 * sin(uTime * 2.0 + n * 40.0);
  return s;
}

void main() {
  vec3 dir = normalize(vDir);

  // Approximate deflection near the BH (origin). Impact from cylindrical radius.
  vec2 plane = normalize(vec2(dir.x, dir.z) + 1e-5);
  float impact = length(vec2(dir.x, dir.z));
  float rs = uRsScale * 2.0;
  float ph = uRsScale * (3.0 - uSpin * 0.8);
  float defl = (rs * 0.55) / max(impact * 8.0 + 0.15, 0.05);
  defl *= smoothstep(1.2, 0.15, impact);
  // Keep uniform referenced for future camera-relative lensing
  defl *= 1.0 + 0.0 * length(uBHPos);

  vec3 warped = normalize(dir + vec3(plane.x, 0.0, plane.y) * defl * 0.35);

  // Einstein-ring boost near photon sphere angular size
  float ring = exp(-pow((impact - ph * 0.08) * 28.0, 2.0)) * (0.35 + 0.4 * uSpin);

  float star = stars(warped);
  star += stars(warped * 1.7) * 0.55;
  star += stars(normalize(warped + 0.02 * vec3(hash(warped)))) * 0.25;

  // Deep space gradient
  vec3 space = vec3(0.01, 0.012, 0.03) + vec3(0.02, 0.01, 0.04) * pow(1.0 - abs(dir.y), 2.0);
  // Subtle Milky-way band
  float band = exp(-pow(dir.y * 3.2, 2.0)) * 0.04;
  space += vec3(0.08, 0.07, 0.1) * band;

  vec3 color = space + vec3(0.95, 0.95, 1.0) * star;
  color += vec3(1.0, 0.75, 0.45) * ring * 0.65;

  // Event-horizon silhouette: darken rays that aim into the capture cross-section
  float capture = smoothstep(ph * 0.07, ph * 0.02, impact);
  color *= 1.0 - 0.85 * capture * (1.0 - abs(dir.y));

  gl_FragColor = vec4(color, 1.0);
}
`;
