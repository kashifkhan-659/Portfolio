import { Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three'
import type { Mood } from './regions.ts'
import { shared } from './look.ts'

// Dust, petals, sparks and rain. The graphics chip moves them by itself: each speck has a start, and wraps around
// the part of the world that is in view.
const vertexShader = /* glsl */`
attribute vec4 start; uniform vec3 uMiddle, uFlow, uBox; uniform vec2 uSize; uniform float uSpin, uDrift, uTime, uWeight;
varying vec2 vAt; varying float vLuck;
void main() {
  float pace = .7 + .6 * start.w, t = uTime + start.w * 40.;
  vec3 at = start.xyz * uBox + uFlow * pace * uTime + vec3(sin(t * 1.1 + start.x * 6.), cos(t * .9 + start.y * 6.), 0.) * uDrift;
  at.xy = mod(at.xy - uMiddle.xy + uBox.xy * .5, uBox.xy) - uBox.xy * .5 + uMiddle.xy;
  at.z = start.z * uBox.z - uBox.z * .72;
  float turn = uSpin * (t * pace + start.x * 6.3);
  vec2 q = position.xy * uSize * step(fract(start.w * 7.31), uWeight) * vec2(uSpin > 0. ? cos(t * 2.3 + start.y * 6.) : 1., 1.);
  q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
  if (uSpin == 0. && uFlow.y < -9.) q.x -= q.y * uFlow.x / uFlow.y * -1.; // rain leans the way it falls
  vAt = position.xy * 2.; vLuck = start.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(at + vec3(q, 0.), 1.);
}
`
const fragmentShader = /* glsl */`
uniform vec3 uColours[3]; uniform float uKind, uStrength; varying vec2 vAt; varying float vLuck;
void main() {
  if (uKind < .5 && length(vAt) > 1.) discard; // dust
  if (uKind > .5 && uKind < 1.5 && length(vec2(vAt.x * (1.25 + vAt.y * .4), vAt.y)) > 1.) discard; // petals
  if (uKind > 1.5 && uKind < 2.5 && abs(vAt.x) + abs(vAt.y) > 1.) discard; // sparks
  float luck = fract(vLuck * 13.7) * 3.;
  gl_FragColor = linearToOutputTexel(vec4(luck < 1. ? uColours[0] : luck < 2. ? uColours[1] : uColours[2], uStrength));
}
`
const kinds = [
  { count: 60, weight: (m: Mood) => m.dust, size: [.05, .05], flow: [.26, .02, 0], spin: 0, drift: .5, strength: .8, colours: ['#FFF6DC', '#FFEFC4', '#FFFFFF'] },
  { count: 110, weight: (m: Mood) => m.petals, size: [.13, .17], flow: [-.35, -.55, 0], spin: 1.2, drift: .7, strength: 1, colours: ['#F2BDB6', '#FBDCD5', '#E8A9A4'] },
  { count: 90, weight: (m: Mood) => m.sparks, size: [.07, .1], flow: [.05, .75, 0], spin: 0, drift: .4, strength: 1, colours: ['#FFCF6B', '#F2A33C', '#FFE39A'] },
  { count: 420, weight: (m: Mood) => m.rain, size: [.018, .62], flow: [-3, -15, 0], spin: 0, drift: 0, strength: .38, colours: ['#B7CBCD', '#D5E3E4', '#9FB6BA'] },
]

export const createWeather = (calm: boolean) => {
  const root = new Group(), middle = new Vector3(), box = new Vector3(30, 24, 13), square = new PlaneGeometry()
  const groups = kinds.map((kind, i) => {
    const shape = new InstancedBufferGeometry(), start = Float32Array.from({ length: kind.count * 4 }, Math.random)
    shape.index = square.index
    shape.setAttribute('position', square.attributes.position)
    shape.setAttribute('start', new InstancedBufferAttribute(start, 4))
    shape.instanceCount = kind.count
    const own = {
      uMiddle: { value: middle }, uBox: { value: box }, uFlow: { value: new Vector3(...kind.flow).multiplyScalar(calm ? .25 : 1) }, uSize: { value: new Vector2(...kind.size) },
      uSpin: { value: kind.spin }, uDrift: { value: kind.drift }, uKind: { value: i }, uStrength: { value: kind.strength }, uWeight: { value: 0 }, uColours: { value: kind.colours.map((c) => new Color(c)) },
    }
    const mesh = new Mesh(shape, new ShaderMaterial({ uniforms: { uTime: shared.uTime, ...own }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: NormalBlending }))
    mesh.frustumCulled = false
    root.add(mesh)
    return { kind, mesh, shape, weight: own.uWeight }
  })
  return {
    root,
    /** Half as many, for slow devices. */
    lighten() { for (const { kind, shape } of groups) shape.instanceCount = kind.count / 2 },
    update(x: number, y: number, mood: Mood) {
      middle.set(x, y, 0)
      for (const { kind, mesh, weight } of groups) { weight.value = kind.weight(mood); mesh.visible = weight.value > 0.02 }
    },
  }
}
