// Shows the coloured kingdom only where paint has spread, with an uneven, watercolour-like edge.
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform sampler2D uMask;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform highp vec4 uView; // camera x, y, units per pixel
uniform highp vec2 uHalf; // half the screen
uniform highp vec4 uMap;  // painting: left, top, 1 / width, 1 / height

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
  vec2 world = (vTextureCoord * uInputSize.xy + uOutputFrame.xy - uHalf) * uView.z + uView.xy;
  float wet = texture(uMask, (world - uMap.xy) * uMap.zw).r;
  float rough = noise(world / 58.0) * 0.6 + noise(world / 17.0) * 0.3 + noise(world / 6.0) * 0.1 - 0.5;
  float edge = wet + rough * 0.7 * smoothstep(0.0, 0.12, wet) * (1.0 - smoothstep(0.88, 1.0, wet));
  vec4 colour = texture(uTexture, vTextureCoord);
  colour.rgb *= 1.0 - 0.16 * (smoothstep(0.48, 0.5, edge) - smoothstep(0.52, 0.7, edge)); // pigment gathers where the wash ends
  finalColor = colour * smoothstep(0.47, 0.5, edge);
}
