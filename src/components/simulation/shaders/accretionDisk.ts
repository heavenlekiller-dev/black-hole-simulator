/**
 * High-quality thin accretion disk shaders.
 * - Animated multi-scale turbulence + filament structure
 * - Strong Doppler beaming (blue/bright vs red/dark)
 * - Blackbody radial temperature gradient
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
uniform float uInclination;
uniform float uInnerRM;
uniform float uOuterRM;
uniform float uRsScale;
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

float ridge(vec2 p) {
  return 1.0 - abs(noise(p) * 2.0 - 1.0);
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
  vec3 cool = vec3(0.35, 0.04, 0.015);
  vec3 mid  = vec3(1.0, 0.36, 0.07);
  vec3 hot  = vec3(1.0, 0.76, 0.4);
  vec3 blue = vec3(0.7, 0.88, 1.0);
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

  float drag = uSpin * 0.8 / max(rM, 1.0);
  float omega = 0.38 + 2.4 / max(rM, 1.0);
  float phiEff = phi - drag * 5.5 - uTime * omega;

  // Spiral arms
  float pitch = 2.4 + uSpin * 1.15;
  float logSpiral = phiEff + log(max(rM, 0.3)) * pitch;
  float armA = sin(2.0 * logSpiral);
  float armB = sin(3.0 * logSpiral + 1.2);
  float arms = 0.48 + 0.52 * pow(0.5 + 0.5 * armA, 1.75);
  arms *= 0.78 + 0.22 * (0.5 + 0.5 * armB);

  // Animated turbulence — scrolling shear layers (less uniform)
  vec2 turbUv = vec2(rM * 0.6, phiEff * 2.05)
    + vec2(uTime * 0.12, -uTime * 0.07);
  vec2 turbUv2 = vec2(rM * 1.1, phiEff * 3.2)
    + vec2(-uTime * 0.19, uTime * 0.11);
  float turb = fbm(turbUv);
  float turbFast = fbm(turbUv2);
  float fil = fbmRidge(turbUv * 1.7 + vec2(3.1, -1.4 + uTime * 0.05));
  // High-contrast density modulation
  float dens = arms;
  dens *= mix(0.45, 1.35, turb);
  dens *= mix(0.55, 1.4, fil);
  dens *= mix(0.7, 1.25, turbFast);
  dens = pow(max(dens, 0.0), 1.15);

  // Flickering hot spots orbiting near ISCO
  float hotSpot = 0.7 + 0.55 * pow(
    noise(vec2(phiEff * 4.0 + uTime * 1.3, rM * 2.4) + uTime * 0.25),
    2.2
  );

  float innerFade = smoothstep(uInnerRM * 0.92, uInnerRM * 1.04, rM);
  float outerFade = 1.0 - smoothstep(uOuterRM * 0.8, uOuterRM, rM);
  float envelope = innerFade * outerFade;

  float tNorm = pow(clamp((uOuterRM - rM) / max(uOuterRM - uInnerRM, 0.01), 0.0, 1.0), 0.68);
  tNorm = clamp(tNorm + uSpin * 0.1 + 0.1 * fil - 0.05 * turb, 0.0, 1.0);

  // High-contrast Keplerian Doppler
  float beta = clamp(sqrt(1.0 / max(rM, 1.0)) * (0.72 + 0.28 * uSpin), 0.0, 0.9);
  float los = sin(uInclination) * (-sin(phi));
  float doppler = 1.0 / max(1.0 - beta * los, 0.1);
  float beamChroma = pow(doppler, 2.8);
  float beamInt = pow(doppler, 4.0);

  vec3 base = blackbody(tNorm);
  vec3 blueShift = vec3(0.28, 0.7, 1.65);
  vec3 redShift  = vec3(1.75, 0.2, 0.08);
  float blueAmt = smoothstep(0.85, 1.35, doppler);
  float redAmt  = 1.0 - smoothstep(0.4, 0.88, doppler);

  vec3 tinted = base * mix(vec3(1.0), redShift, redAmt);
  tinted = mix(tinted, base * blueShift, blueAmt);
  tinted += vec3(0.0, 0.25, 0.7) * blueAmt * min(beamChroma, 3.5) * 0.22;
  // Receding limb: darker + redder
  tinted *= mix(vec3(1.0), vec3(0.55, 0.28, 0.2), redAmt * 0.85);
  float intScale = mix(1.0, 0.35, redAmt) * mix(1.0, 1.35, blueAmt);

  float intensity = dens * envelope * beamInt * hotSpot * intScale;
  intensity *= 0.65 + 0.6 * exp(-pow((rM - uInnerRM) * 1.4, 2.0));
  intensity = intensity / (1.0 + intensity * 0.38);

  vec3 color = tinted * intensity * uBrightness;
  float lum = max(max(color.r, color.g), color.b);
  vec3 chroma = normalize(tinted + 1e-4) * lum;
  color = mix(color, chroma, blueAmt * 0.55 + redAmt * 0.35);

  float alpha = clamp(intensity * 0.95, 0.0, 0.92) * envelope;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(color, alpha);
}
`;
