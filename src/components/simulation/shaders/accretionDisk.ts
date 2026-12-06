/**
 * High-quality thin accretion disk shaders.
 * - Continuous luminous annulus with spiral density waves (not particle blobs)
 * - Blackbody radial temperature gradient
 * - Special-relativistic Doppler beaming + blueshift/redshift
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
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.07;
    a *= 0.52;
  }
  return v;
}

vec3 blackbody(float t) {
  vec3 cool = vec3(0.45, 0.08, 0.03);
  vec3 mid  = vec3(1.0, 0.42, 0.1);
  vec3 hot  = vec3(1.0, 0.82, 0.5);
  vec3 blue = vec3(0.78, 0.9, 1.0);
  vec3 col = mix(cool, mid, smoothstep(0.0, 0.35, t));
  col = mix(col, hot, smoothstep(0.28, 0.68, t));
  col = mix(col, blue, smoothstep(0.62, 1.0, t));
  return col;
}

void main() {
  vec2 xy = vWorldPos.xz;
  float rWorld = length(xy);
  float rM = rWorld / max(uRsScale, 1e-4);

  if (rM < uInnerRM * 0.9 || rM > uOuterRM) discard;

  float phi = atan(xy.y, xy.x);

  float drag = uSpin * 0.65 / max(rM, 1.0);
  float phiEff = phi - drag * 4.0 - uTime * (0.28 + 1.6 / max(rM, 1.0));

  // Continuous base glow + modulated spiral arms (avoid sparse bands)
  float logSpiral = phiEff + log(max(rM, 0.25)) * (2.2 + uSpin * 0.8);
  float arms = 0.72 + 0.28 * sin(2.0 * logSpiral);
  float turb = fbm(vec2(rM * 0.4, phiEff * 1.35) + vec2(uTime * 0.06, 0.0));
  float dens = mix(0.55, 1.0, arms) * mix(0.75, 1.15, turb);

  float innerFade = smoothstep(uInnerRM * 0.9, uInnerRM * 1.12, rM);
  float outerFade = 1.0 - smoothstep(uOuterRM * 0.78, uOuterRM, rM);
  float envelope = innerFade * outerFade;

  // Thin-disk T ∝ r^-3/4 feel
  float tNorm = pow(clamp((uOuterRM - rM) / max(uOuterRM - uInnerRM, 0.01), 0.0, 1.0), 0.72);
  tNorm = clamp(tNorm + uSpin * 0.08, 0.0, 1.0);

  float beta = clamp(sqrt(1.0 / max(rM, 1.0)) * (0.5 + 0.3 * uSpin), 0.0, 0.82);
  float los = sin(uInclination) * (-sin(phi));
  float doppler = 1.0 / max(1.0 - beta * los, 0.18);
  float beam = pow(doppler, 3.2);

  vec3 base = blackbody(tNorm);
  vec3 blueShift = vec3(0.7, 0.88, 1.25);
  vec3 redShift  = vec3(1.3, 0.5, 0.32);
  float shiftMix = smoothstep(0.8, 1.35, doppler);
  vec3 tinted = mix(mix(base * redShift, base, shiftMix), base * blueShift, smoothstep(1.0, 1.4, doppler));

  float intensity = dens * envelope * beam;
  intensity *= 0.8 + 0.45 * exp(-pow((rM - uInnerRM) * 1.1, 2.0));
  // Soft clamp to avoid blown-out white on the approaching limb
  intensity = intensity / (1.0 + intensity * 0.35);

  vec3 color = tinted * intensity * uBrightness;

  float alpha = clamp(intensity * 0.9, 0.0, 0.88) * envelope;
  if (alpha < 0.012) discard;

  gl_FragColor = vec4(color, alpha);
}
`;
