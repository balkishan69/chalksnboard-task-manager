/** Liquid ink-flood background shader for the status world switcher. */
export const INK_FLOOD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const INK_FLOOD_FRAG = /* glsl */ `
  uniform vec3 uColorFrom;
  uniform vec3 uColorFromDeep;
  uniform vec3 uColorTo;
  uniform vec3 uColorToDeep;
  uniform float uProgress;
  uniform float uDirection;
  uniform float uTime;
  uniform float uAspect;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  vec3 solidInkBackdrop(vec3 base, vec3 deep, vec2 uv) {
    vec2 centered = (uv - vec2(0.5, 0.54)) * vec2(uAspect * 0.72, 1.05);
    float dist = length(centered);
    float vignette = smoothstep(0.32, 1.24, dist);
    float grain = (noise(uv * vec2(uAspect * 440.0, 440.0)) - 0.5) * 0.008;
    return mix(base, deep, vignette * 0.68) + grain;
  }

  void main() {
    vec3 colFrom = solidInkBackdrop(uColorFrom, uColorFromDeep, vUv);
    vec3 colTo = solidInkBackdrop(uColorTo, uColorToDeep, vUv);

    vec2 p = vUv * vec2(uAspect, 1.0);
    vec2 warp = vec2(
      fbm(p * 2.2 + vec2(uTime * 0.04, 1.3)),
      fbm(p * 2.2 + vec2(4.7, -uTime * 0.03))
    );
    float field = fbm(p * 2.8 + warp * 1.15);

    // Radiate liquid flood from the incoming side
    float originX = uDirection >= 0.0 ? 1.08 : -0.08;
    float sweep = abs(vUv.x - originX) / 1.16;
    float front = sweep * 0.76 + (field - 0.5) * 0.34;

    float eased = 1.0 - pow(max(0.0, 1.0 - uProgress), 3.0);
    float threshold = eased * 1.16 - 0.14;
    float mask = 1.0 - smoothstep(threshold - 0.035, threshold + 0.045, front);

    // Dark capillary wet ink rim along the advancing edge
    float rim = exp(-pow((front - threshold) * 18.0, 2.0));
    float activeFlood = sin(uProgress * 3.14159265);

    vec3 col = mix(colFrom, colTo, mask);
    col *= 1.0 - rim * 0.22 * activeFlood;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;
