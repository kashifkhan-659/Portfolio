// Has the paint reached this pixel? The edge is uneven, like watercolour.
// It is used three ways: 0 keeps only painted pixels, 1 draws the darker pigment that gathers where the wash ends,
// and 2 keeps everything, for land that is certainly dry and needs no closer look.
in vec2 vWorld;
out vec4 finalColor;

uniform sampler2D uPaint;
uniform vec4 uMap; // painting: left, top, 1 / width, 1 / height
uniform float uUse;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  if (uUse > 1.5) { finalColor = vec4(1.0); return; }
  float wet = texture(uPaint, (vWorld - uMap.xy) * uMap.zw).r;
  if (wet < 0.004) discard;
  finalColor = vec4(1.0);
  if (wet > 0.996) { if (uUse > 0.5) discard; return; } // dry
  float rough = noise(vWorld / 58.0) * 0.6 + noise(vWorld / 17.0) * 0.3 + noise(vWorld / 6.0) * 0.1 - 0.5;
  float edge = wet + rough * 0.7 * smoothstep(0.0, 0.12, wet) * (1.0 - smoothstep(0.88, 1.0, wet));
  if (edge < 0.485) discard;
  if (uUse > 0.5) finalColor = vec4(0.0, 0.0, 0.0, 0.17 * (1.0 - smoothstep(0.52, 0.7, edge)));
}
