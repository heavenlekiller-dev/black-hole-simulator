/**
 * Dense starfield sky with camera-relative gravitational deflection.
 * Stars near the critical curve stretch into visible arcs behind the hole.
 */

export const lensingVertexShader = /* glsl */ `
varying vec3 vWorldPos;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vec4 clip = projectionMatrix * viewMatrix * world;
  gl_Position = clip.xyww;
}
`;

export const lensingFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uRsScale;
uniform float uSpin;
uniform float uHorizonR; // world-space horizon radius (~2M)

varying vec3 vWorldPos;

float hash13(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Dense multi-scale star field
float stars(vec3 dir, float density, float size, float thresh) {
  vec3 p = dir * density;
  vec3 i = floor(p);
  float n = hash13(i);
  float d = length(fract(p) - 0.5);
  float s = smoothstep(size, 0.0, d) * step(thresh, n);
  s *= 0.5 + 0.5 * fract(n * 17.13);
  s *= 0.85 + 0.15 * sin(uTime * 1.8 + n * 50.0);
  return s;
}

float starfield(vec3 dir) {
  float s = 0.0;
  // Dense background (lower thresh = more stars)
  s += stars(dir, 140.0, 0.06, 0.82) * 0.9;
  s += stars(dir, 240.0, 0.042, 0.86) * 0.75;
  s += stars(dir, 380.0, 0.032, 0.88) * 0.55;
  s += stars(dir * 1.6 + 0.25, 190.0, 0.045, 0.84) * 0.5;
  s += stars(dir.zyx, 300.0, 0.03, 0.9) * 0.35;
  // Brighter sparse anchors
  s += stars(dir, 70.0, 0.08, 0.97) * 1.8;
  return s;
}

void main() {
  // Ray from camera through this sky sample
  vec3 rayDir = normalize(vWorldPos - cameraPosition);

  // Impact parameter of the ray w.r.t. BH at origin
  float b = length(cross(cameraPosition, rayDir));
  float camDist = length(cameraPosition);
  // Angular impact proxy (smaller near the silhouette)
  float bNorm = b / max(camDist, 1.0);

  float rs = uHorizonR;          // ~2M
  float ph = uRsScale * (3.0 - uSpin * 0.85); // photon orbit radius

  // Strong deflection / radial stretch near the critical curve
  float crit = ph * 0.55;
  float defl = (rs * 4.2) / max(b - crit * 0.12, 0.25);
  defl *= smoothstep(crit * 4.5, crit * 0.45, b);

  // Tangential basis around the BH as seen from camera
  vec3 toBH = normalize(-cameraPosition);
  vec3 tangential = normalize(cross(toBH, rayDir) + 1e-5);
  vec3 radial = normalize(cross(tangential, toBH));

  // Warp sample direction: radial pull + tangential shear (frame drag)
  vec3 warped = normalize(
    rayDir
    + radial * defl * 0.55
    + tangential * defl * (0.18 + 0.35 * uSpin)
  );

  // Multiple warped samples exaggerate visible star streaks near the hole
  float star = starfield(warped);
  star += starfield(normalize(warped + radial * defl * 0.12)) * 0.7;
  star += starfield(normalize(warped - radial * defl * 0.08)) * 0.5;
  star += starfield(normalize(warped + tangential * defl * 0.06)) * 0.4;
  // Magnification near critical curve — stretched star streaks
  star *= 1.0 + defl * 3.2;

  // Einstein-ring glow hugging the photon orbit angular size
  float ringDist = abs(b - ph * 1.05);
  float ring = exp(-pow(ringDist * 1.8, 2.0)) * (0.7 + 0.5 * uSpin);
  float ringOuter = exp(-pow(ringDist * 0.7, 2.0)) * 0.25;

  // Deep space + milky band
  float up = rayDir.y;
  vec3 space = vec3(0.006, 0.008, 0.022)
    + vec3(0.02, 0.012, 0.04) * pow(1.0 - abs(up), 2.2);
  space += vec3(0.06, 0.05, 0.08) * exp(-pow(up * 2.8, 2.0)) * 0.05;

  // Star colors: mostly white with a few warm/cool
  float tint = hash12(floor(warped.xy * 180.0));
  vec3 starCol = mix(vec3(0.85, 0.9, 1.0), vec3(1.0, 0.85, 0.7), step(0.7, tint));

  vec3 color = space + starCol * star;
  color += mix(vec3(1.0, 0.75, 0.45), vec3(0.75, 0.9, 1.0), uSpin * 0.55)
    * (ring * 1.15 + ringOuter);

  // Sharp black-hole shadow: hard capture for rays with b below critical
  float shadowEdge = ph * 0.92;
  float shadow = 1.0 - smoothstep(shadowEdge - 0.08, shadowEdge + 0.04, b);
  // Keep a crisp silhouette against the lensed starfield
  color *= 1.0 - shadow * 0.97;

  gl_FragColor = vec4(color, 1.0);
}
`;
