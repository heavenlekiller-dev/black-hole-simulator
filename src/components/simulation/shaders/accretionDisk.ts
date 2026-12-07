/**
 * High-quality thin accretion disk shaders.
 * - Multi-scale spiral turbulence + filament structure (not particle blobs)
 * - Blackbody radial temperature gradient with hot ISCO rim
 * - Strong special-relativistic Doppler beaming + chromatic shift
 * - Soft ISCO cutoff and outer fade
 */

export const accretionVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const accretionFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uSpin;
uniform float uInclination; // radians
uniform float uInnerRM;     // ISCO in M
uniform float uOuterRM;
uniform float uRsScale;     // visual scale: 1 M = this many world units
uniform float uBrightness;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vViewDir;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = p * 2.11 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Sharper filament noise (high-contrast ridges)
float ridge(vec2 p) {
  float n = abs(noise(p) * 2.0 - 1.0);
  return 1.0 - n;
}

float fbmRidge(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * ridge(p);
    p *= 2.23;
    a *= 0.5;
  }
  return v;
}

vec3 blackbody(float t) {
  // Cool outer → orange mid → white-hot → blue-white ISCO
  vec3 cool = vec3(0.38, 0.05, 0.02);
  vec3 mid  = vec3(1.0, 0.38, 0.08);
  vec3 hot  = vec3(1.0, 0.78, 0.42);
  vec3 blue = vec3(0.72, 0.88, 1.0);
  vec3 col = mix(cool, mid, smoothstep(0.0, 0.32, t));
  col = mix(col, hot, smoothstep(0.26, 0.62, t));
  col = mix(col, blue, smoothstep(0.58, 1.0, t));
  return col;
}

void main() {
  vec2 xy = vWorldPos.xz;
  float rWorld = length(xy);
  float rM = rWorld / max(uRsScale, 1e-4);

  if (rM < uInnerRM * 0.92 || rM > uOuterRM) discard;

  float phi = atan(xy.y, xy.x);

  // Frame-drag shear + Keplerian wind-up
  float drag = uSpin * 0.75 / max(rM, 1.0);
  float omega = 0.32 + 2.1 / max(rM, 1.0);
  float phiEff = phi - drag * 5.0 - uTime * omega;

  // Multi-arm logarithmic spirals (sharper than soft sine lobes)
  float pitch = 2.35 + uSpin * 1.1;
  float logSpiral = phiEff + log(max(rM, 0.3)) * pitch;
  float armA = sin(2.0 * logSpiral);
  float armB = sin(3.0 * logSpiral + 1.1);
  // Harder contrast: push midtones apart
  float arms = 0.55 + 0.45 * pow(0.5 + 0.5 * armA, 1.6);
  arms *= 0.82 + 0.18 * (0.5 + 0.5 * armB);

  // Turbulence + filamentary shear
  vec2 turbUv = vec2(rM * 0.55, phiEff * 1.85) + vec2(uTime * 0.05, 0.0);
  float turb = fbm(turbUv);
  float fil = fbmRidge(turbUv * 1.6 + vec2(3.1, -1.4));
  float dens = arms * mix(0.65, 1.2, turb) * mix(0.75, 1.25, fil);

  // Hot spots near ISCO
  float hotSpot = 0.85 + 0.35 * pow(noise(vec2(phiEff * 3.0, rM * 2.0) + uTime * 0.4), 2.0);

  // Sharper radial envelope (less blurry falloff)
  float innerFade = smoothstep(uInnerRM * 0.92, uInnerRM * 1.05, rM);
  float outerFade = 1.0 - smoothstep(uOuterRM * 0.82, uOuterRM, rM);
  float envelope = innerFade * outerFade;

  // Thin-disk T ∝ r^-3/4 feel + spin-heated ISCO
  float tNorm = pow(clamp((uOuterRM - rM) / max(uOuterRM - uInnerRM, 0.01), 0.0, 1.0), 0.68);
  tNorm = clamp(tNorm + uSpin * 0.1 + 0.08 * fil, 0.0, 1.0);

  // Stronger Keplerian Doppler beaming
  float beta = clamp(sqrt(1.0 / max(rM, 1.0)) * (0.62 + 0.32 * uSpin), 0.0, 0.88);
  float los = sin(uInclination) * (-sin(phi));
  float doppler = 1.0 / max(1.0 - beta * los, 0.12);
  // Split beaming: chroma stays vivid; intensity is punchy but tonemapped
  float beamChroma = pow(doppler, 2.4);
  float beamInt = pow(doppler, 3.6);

  vec3 base = blackbody(tNorm);
  // Aggressive chromatic shift: cyan-blue approaching / deep red receding
  vec3 blueShift = vec3(0.42, 0.78, 1.55);
  vec3 redShift  = vec3(1.65, 0.28, 0.14);
  float blueAmt = smoothstep(0.9, 1.4, doppler);
  float redAmt  = 1.0 - smoothstep(0.48, 0.92, doppler);
  vec3 tinted = base * mix(vec3(1.0), redShift, redAmt);
  tinted = mix(tinted, base * blueShift, blueAmt);
  tinted += vec3(0.05, 0.22, 0.55) * blueAmt * min(beamChroma, 3.0) * 0.18;
  // Dim + warm the receding limb
  tinted *= mix(vec3(1.0), vec3(0.75, 0.42, 0.32), redAmt * 0.7);

  float intensity = dens * envelope * beamInt * hotSpot;
  intensity *= 0.7 + 0.55 * exp(-pow((rM - uInnerRM) * 1.35, 2.0));
  // Stronger Reinhard so beamed limb keeps blue instead of washing white
  intensity = intensity / (1.0 + intensity * 0.42);

  vec3 color = tinted * intensity * uBrightness;
  // Re-assert chroma on bright pixels
  float lum = max(max(color.r, color.g), color.b);
  vec3 chroma = normalize(tinted + 1e-4) * lum;
  color = mix(color, chroma, blueAmt * 0.45 + redAmt * 0.25);

  float alpha = clamp(intensity * 0.95, 0.0, 0.9) * envelope;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(color, alpha);
}
`;
