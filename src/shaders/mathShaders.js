export const FLOOR_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const FLOOR_FRAGMENT_SHADER = /* glsl */ `
float reverseSmooth(float lo, float hi, float x) { return 1.0 - smoothstep(lo, hi, x); }

  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uWarmColor;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Crisp concentric rings allowing glossy Reflector floor underneath to shine through
    float ringA = reverseSmooth(0.0, 0.008, abs(r - 0.14));
    float ringB = reverseSmooth(0.0, 0.007, abs(r - 0.23));
    float ringC = reverseSmooth(0.0, 0.006, abs(r - 0.34));
    float ringD = reverseSmooth(0.0, 0.006, abs(r - 0.47));
    float ringE = reverseSmooth(0.0, 0.005, abs(r - 0.62));
    float ringF = reverseSmooth(0.0, 0.005, abs(r - 0.78));
    float ringG = reverseSmooth(0.0, 0.007, abs(r - 0.92));

    // Rotating segmented telemetry arcs
    float seg1 = step(0.35, sin(angle * 16.0 + uTime * 0.45)) * reverseSmooth(0.0, 0.013, abs(r - 0.185));
    float seg2 = step(0.45, sin(angle * 28.0 - uTime * 0.32)) * reverseSmooth(0.0, 0.012, abs(r - 0.285));
    float seg3 = step(0.55, sin(angle * 40.0 + uTime * 0.22)) * reverseSmooth(0.0, 0.011, abs(r - 0.405));
    float seg4 = step(0.60, sin(angle * 60.0 - uTime * 0.15)) * reverseSmooth(0.0, 0.010, abs(r - 0.545));

    float radials = reverseSmooth(0.0, 0.010, abs(sin(angle * 12.0))) * smoothstep(0.14, 0.25, r) * (1.0 - smoothstep(0.88, 0.96, r));
    vec2 gridUv = abs(fract(p * 7.0 - 0.5) - 0.5) / fwidth(p * 7.0);
    float grid = (1.0 - min(min(gridUv.x, gridUv.y), 1.0)) * 0.18;

    float pulse = exp(-pow(abs((r - fract(uTime * 0.14) * 0.94) * 14.0), 2.0)) * 0.32;

    float centerGlow = exp(-r * 8.5) * 0.36;
    float warmCorner = exp(-length(p - vec2(-0.58, 0.42)) * 2.8) * 0.32;
    float violetAccent = exp(-length(p - vec2(0.56, 0.36)) * 2.7) * 0.30;

    vec3 col = vec3(0.012, 0.032, 0.075);
    col += uPrimaryColor * (ringA * 0.78 + ringB * 0.68 + ringC * 0.6 + ringD * 0.54 + ringE * 0.46 + ringF * 0.4 + ringG * 0.52);
    col += uPrimaryColor * (seg1 * 0.55 + seg2 * 0.45 + seg3 * 0.4 + seg4 * 0.35 + radials * 0.3 + grid);
    col += mix(uPrimaryColor, uSecondaryColor, 0.55) * pulse;
    col += vec3(0.32, 0.85, 1.0) * centerGlow;
    col += uWarmColor * warmCorner;
    col += uSecondaryColor * violetAccent;

    float fade = 1.0 - smoothstep(0.90, 1.0, r);
    // Keep base alpha semi-transparent (~0.48) so the real-time Reflector shines cleanly
    float lineEnergy = centerGlow + ringA + ringB + ringC + ringD + ringE + ringF + ringG + seg1 + seg2 + pulse + grid * 0.5;
    float alpha = clamp((0.28 + lineEnergy * 0.72) * fade, 0.0, 0.86);

    gl_FragColor = vec4(col * fade, alpha);
  }
`;

export const WALL_GRID_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const WALL_GRID_FRAGMENT_SHADER = /* glsl */ `
float reverseSmooth(float lo, float hi, float x) { return 1.0 - smoothstep(lo, hi, x); }

  uniform float uTime;
  uniform vec3 uGridColor;
  uniform vec3 uGlowColor;
  uniform float uSeed;
  varying vec2 vUv;

  void main() {
    vec2 scaled = vUv * vec2(20.0, 11.0);
    vec2 gv = abs(fract(scaled - 0.5) - 0.5) / fwidth(scaled);
    float fineLine = 1.0 - min(min(gv.x, gv.y), 1.0);

    vec2 majorScaled = vUv * vec2(5.0, 2.75);
    vec2 mgv = abs(fract(majorScaled - 0.5) - 0.5) / fwidth(majorScaled);
    float majorLine = 1.0 - min(min(mgv.x, mgv.y), 1.0);

    // Glowing intersection nodes
    vec2 nodeDist = abs(fract(majorScaled) - 0.5);
    float nodeDot = reverseSmooth(0.0, 0.08, length(nodeDist - 0.5)) * 0.45;

    float wave = exp(-pow(abs((vUv.y - fract(uTime * 0.075 + uSeed)) * 12.0), 2.0)) * 0.16;
    float horizWave = 0.07 * sin(vUv.x * 11.0 - uTime * 0.65 + uSeed * 6.28);
    float depthFade = smoothstep(0.0, 0.25, vUv.y) * reverseSmooth(0.72, 1.0, vUv.y);
    float centerHalo = reverseSmooth(0.0, 0.7, length(vUv - vec2(0.5, 0.52))) * 0.22;

    vec3 bg = vec3(0.015, 0.038, 0.095);
    vec3 col = bg + uGridColor * (fineLine * 0.22 + majorLine * 0.45 + nodeDot) + uGlowColor * (wave + centerHalo + max(0.0, horizWave));
    float alpha = clamp((0.68 + majorLine * 0.25) * (0.68 + 0.32 * depthFade), 0.40, 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const CEILING_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const CEILING_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float sweep = 0.8 + 0.28 * sin(vUv.x * 8.0 + vUv.y * 6.0 - uTime * 0.9);
    float centerBeacon = exp(-length(vUv - vec2(0.5, 0.45)) * 3.8) * 0.34;
    vec3 col = tex.rgb * sweep + vec3(0.28, 0.80, 1.0) * centerBeacon;
    gl_FragColor = vec4(col, 0.94);
  }
`;

export const SPHERE_CORE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 pos = position + normal * (0.012 * sin(position.x * 4.5 + uTime * 1.8) * cos(position.y * 4.5 - uTime * 1.5));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPosition = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const SPHERE_CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float ndotv = abs(dot(normalize(vNormal), viewDir));
    float fresnel = pow(clamp(1.0 - ndotv, 0.0, 1.0), 2.9);

    float bands = 0.5 + 0.5 * sin(vUv.y * 46.0 - uTime * 2.1 + vUv.x * 12.0);
    vec3 cyan = vec3(0.32, 0.95, 1.0);
    vec3 violet = vec3(0.70, 0.42, 1.0);
    vec3 magenta = vec3(1.0, 0.48, 0.88);
    vec3 col = mix(cyan, mix(violet, magenta, 0.35 + 0.35 * sin(uTime * 0.9)), 0.38 + 0.28 * sin(uTime * 0.6 + vUv.y * 6.28));

    // Bright glossy outer rim, crystal-clear interior
    float rim = fresnel * 1.18 + bands * fresnel * 0.26;
    float innerTint = 0.02 * (1.0 - ndotv);
    gl_FragColor = vec4(col * (rim + innerTint), clamp(rim * 0.78 + innerTint, 0.0, 0.85));
  }
`;

export const PORTAL_VORTEX_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PORTAL_VORTEX_FRAGMENT_SHADER = /* glsl */ `
float reverseSmooth(float lo, float hi, float x) { return 1.0 - smoothstep(lo, hi, x); }

  uniform float uTime;
  uniform float uOpen;
  uniform vec3 uAccent;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);

    float swirl = sin(a * 6.0 - r * 14.0 + uTime * 8.0) * 0.5 + 0.5;
    float rings = reverseSmooth(0.0, 0.08, abs(fract(r * 4.0 - uTime * 1.8) - 0.5));
    float rim = reverseSmooth(0.65, 0.95, r) * smoothstep(0.12, 0.65, r);
    float core = exp(-r * 3.5);

    vec3 col = mix(uAccent, vec3(0.75, 0.45, 1.0), swirl) + vec3(0.6, 0.95, 1.0) * (rings * 0.7 + core * 0.8);
    float alpha = clamp((rim * (0.45 + 0.55 * swirl) + rings * 0.4 + core * 0.5) * (1.0 - smoothstep(0.85, 1.0, r)) * uOpen, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

export const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uDirection;
  uniform float uStrength;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float edgeFade = pow(clamp(abs(dot(vNormal, vViewDir)), 0.0, 1.0), 1.7);
    float vertical = uDirection > 0.0 ? (1.0 - vUv.y) : vUv.y;
    float streaks = 0.72 + 0.28 * sin(vUv.x * 36.0 + uTime * 1.2);
    float alpha = pow(clamp(vertical, 0.0, 1.0), 1.9) * edgeFade * streaks * uStrength;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const POST_FX_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uWarp: { value: 0.0 },
    uTime: { value: 0.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uWarp;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);
      float aberration = (0.0007 + uWarp * 0.018) * dist;

      vec2 offset = dir / max(dist, 0.00001) * aberration;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;

      vec3 col = vec3(r, g, b);
      float vig = 1.0 - smoothstep(0.55, 0.99, dist) * 0.28;
      col *= vig;
      col += vec3(0.20, 0.60, 0.95) * (uWarp * 0.22 * smoothstep(0.08, 0.72, dist));

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
