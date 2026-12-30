import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, ShaderMaterial, Vector4 } from 'three'
import type { Mood } from './regions.ts'
import { shared, WASH } from './look.ts'

const vertexShader = /* glsl */`
uniform mat4 uBack; varying vec3 vPlace;
void main() { vec4 far = uBack * vec4(position.xy, .99, 1.); vPlace = far.xyz / far.w; gl_Position = vec4(position.xy, .99999, 1.); }
`
const fragmentShader = /* glsl */`
${WASH}
uniform vec3 uSky[5], uSunColour; uniform vec4 uSunAt, uMoonAt; uniform float uStars, uTall, uTime;
void main() {
  vec3 way = vPlace - uEye;
  vec2 at = way.xy / -way.z * 20.; // measured like the plane the dragon flies in; 0 is the horizon
  float e = max(0., (at.y + (uEye.y - 3.) * .3) * 9. / uTall);
  vec3 sky = mix(uSky[4], uSky[3], smoothstep(0., 1.5, e));
  sky = mix(sky, uSky[2], smoothstep(1., 3.2, e));
  sky = mix(sky, uSky[1], smoothstep(2.6, 5.4, e));
  sky = mix(sky, uSky[0], smoothstep(4.6, 9.5, e));
  if (uStars > .01) {
    vec2 cell = floor(at * 1.7), spot = fract(at * 1.7) - .5;
    float luck = hash(cell + 7.);
    if (luck > .80) {
      vec2 off = (vec2(hash(cell + 3.), hash(cell + 11.)) - .5) * .7;
      float size = .035 + .05 * fract(luck * 37.), near = length(spot - off);
      sky += vec3(1., .94, .82) * smoothstep(size, size * .35, near) * uStars * (.65 + .35 * sin(uTime * (1. + luck * 2.) + luck * 90.)) * smoothstep(1., 4., e);
    }
  }
  float sun = length(at - uSunAt.xy), moon = length(at - uMoonAt.xy), soft = fwidth(at.y) * 1.2;
  if (uSunAt.w > .004) {
    sky += uSunColour * uSunAt.w * (.55 * exp(-sun * .75) + .20 * smoothstep(uSunAt.z * 1.9, uSunAt.z, sun));
    sky = mix(sky, uSunColour * 1.15, smoothstep(uSunAt.z + soft, uSunAt.z - soft, sun) * uSunAt.w);
  }
  if (uMoonAt.w > .004) {
    vec2 face = (at - uMoonAt.xy) / uMoonAt.z;
    float dark = smoothstep(.22, .18, length(face - vec2(-.35, .2))) + smoothstep(.29, .25, length(face - vec2(.3, -.32))) + smoothstep(.14, .11, length(face - vec2(.22, .46)));
    sky += vec3(.45, .55, .85) * uMoonAt.w * .35 * exp(-moon * .8);
    sky = mix(sky, vec3(.93, .93, .96) - .16 * dark - .12 * smoothstep(.2, 1., length(face - vec2(-.3, .3))), smoothstep(uMoonAt.z + soft, uMoonAt.z - soft, moon) * uMoonAt.w);
  }
  vec2 wet = wash();
  if (wet.x < 1.) {
    vec3 sheet = mix(vec3(.80, .70, .49), vec3(.90, .82, .64), smoothstep(-.5, 7., e)) + .012 * (noise(at * 21.) - .5);
    vec4 disc = uSunAt.w > uMoonAt.w ? uSunAt : uMoonAt; // the sun is drawn as a ring with rays
    vec2 from = at - disc.xy;
    float r = length(from), turn = atan(from.y, from.x) * 12. / 3.14159, ray = abs(fract(turn) - .5) * r * .52;
    float line = smoothstep(.022, .010, abs(r - disc.z)) + smoothstep(.022, .010, ray) * step(disc.z * 1.2, r) * step(r, disc.z * (mod(floor(turn), 2.) < 1. ? 1.62 : 1.42)) * step(.5, uSunAt.w);
    sheet = mix(sheet, vec3(.254, .184, .098), min(1., line) * .75 * disc.w);
    sky = mix(sheet, sky, wet.x);
  }
  gl_FragColor = linearToOutputTexel(vec4(sky * (1. - wet.y * wet.x), 1.));
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 200.; // hides steps in the gradient
}
`
/** The sky behind everything, with sun, moon and stars. */
export const createSky = () => {
  const own = {
    uSky: { value: Array.from({ length: 5 }, () => new Color()) }, uSunColour: { value: new Color() }, uSunAt: { value: new Vector4() }, uMoonAt: { value: new Vector4() },
    uStars: { value: 0 }, uTall: { value: 9 }, uBack: { value: new Matrix4() },
  }
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const mesh = new Mesh(shape, new ShaderMaterial({ uniforms: { ...shared, ...own }, vertexShader, fragmentShader, depthWrite: false }))
  mesh.frustumCulled = false
  mesh.renderOrder = 10 // last, so it only fills what is left
  mesh.onBeforeRender = (_gl, _scene, lens) => { own.uBack.value.multiplyMatrices(lens.matrixWorld, lens.projectionMatrixInverse) }
  const place = (at: Vector4, [x, y, r, strength]: number[]) => at.set(x / 100, (900 - y) / 100 - 3, r / 100, strength)
  return {
    mesh,
    recolour(mood: Mood) {
      mood.sky.forEach((c, i) => own.uSky.value[i].setRGB(c[0] / 255, c[1] / 255, c[2] / 255, 'srgb'))
      own.uSunColour.value.setRGB(mood.sunColour[0] / 255, mood.sunColour[1] / 255, mood.sunColour[2] / 255, 'srgb')
      place(own.uSunAt.value, mood.sun)
      place(own.uMoonAt.value, mood.moon)
      own.uStars.value = mood.stars
    },
    /** How many units the screen shows from top to bottom. */
    set tall(value: number) { own.uTall.value = value },
  }
}

