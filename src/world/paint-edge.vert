// A rectangle across part of the screen, which knows where in the kingdom each corner lies.
in vec2 aPosition;
out vec2 vWorld;

uniform vec4 uView; // camera x, y, units per pixel
uniform vec2 uHalf; // half the screen, in pixels
uniform vec2 uSpan; // left and right side, as shares of the screen

void main() {
  vec2 screen = vec2(mix(uSpan.x, uSpan.y, aPosition.x), aPosition.y) * 2.0 - 1.0;
  vWorld = screen * uHalf * uView.z + uView.xy;
  gl_Position = vec4(screen.x, -screen.y, 0.0, 1.0);
}
