// How everything in the kingdom looks: an ink drawing on parchment until the paint arrives, then coloured and lit.
import { Color, DoubleSide, LineBasicMaterial, MeshLambertMaterial, ShaderChunk, ShaderMaterial, Vector3, Vector4, type IUniform, type Material, type Texture } from 'three'

/** Values that every material shares. */
export const shared = {
  uPaint: { value: null as Texture | null }, // white where the paint has arrived, on the plane the dragon flies in
  uMap: { value: new Vector4() }, // that picture's left and bottom, and 1 / its width and height
  uEye: { value: new Vector3() },
  uInk: { value: 1 }, // 0 once everything in view has its colour
  uSun: { value: 1 }, // what full sunlight measures here, to tell light from shade
  uHaze: { value: new Vector4(1, 1, 1, 1) }, // colour of the far distance, and how thick the air is
  uGlow: { value: 1.25 }, // brightness of windows and lamps
  uTime: { value: 0 },
}

export const WASH = /* glsl */`
uniform sampler2D uPaint; uniform vec4 uMap; uniform vec3 uEye; uniform float uInk;
varying vec3 vPlace;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
// x: 1 where the colour has arrived. y: the darker pigment that gathers along its uneven edge, like watercolour.
vec2 wash() {
  if (uInk < .5) return vec2(1., 0.);
  vec2 at = uEye.xy + (vPlace.xy - uEye.xy) * uEye.z / max(uEye.z - vPlace.z, .5); // seen from here, where on the dragon's plane?
  float wet = texture2D(uPaint, (at - uMap.xy) * uMap.zw).r;
  if (wet < .004) return vec2(0.);
  if (wet > .996) return vec2(1., 0.);
  float rough = noise(at * 1.72 + 90.) * .6 + noise(at * 5.9 + 90.) * .3 + noise(at * 16.7 + 90.) * .1 - .5;
  float edge = wet + rough * .7 * smoothstep(0., .12, wet) * (1. - smoothstep(.88, 1., wet));
  return vec2(smoothstep(.478, .492, edge), .3 * (1. - smoothstep(.5, .68, edge)));
}
`
const AIR = /* glsl */`
uniform vec4 uHaze;
// Far things fade into the air, and low ones into the mist. Worked out per pixel, because graphics chips in laptops are short of time for points.
float haze() {
  float far = max(-vPlace.z - 3., 0.);
  return 1. - exp(-far * .016 * uHaze.a) * (1. - .4 * uHaze.a * smoothstep(3.5, -1.5, vPlace.y) * smoothstep(15., 32., far));
}
`
const DRAWN = /* glsl */`
const vec3 LINE = vec3(.254, .184, .098);
// Parchment, with pen strokes where there is shade
vec3 drawn(vec3 own, float light, vec3 n, float every, float far) {
  vec3 sheet = mix(vec3(.68, .55, .34), vec3(.91, .83, .65), smoothstep(0., .42, dot(own, vec3(.3, .59, .11)))) * (.86 + .14 * light);
  vec3 a = abs(n);
  vec2 at = a.z >= max(a.x, a.y) ? vPlace.xy : a.y > a.x ? vPlace.xz : vPlace.zy;
  float run = (at.x + at.y) * every, soft = fwidth(run), wide = .30 * smoothstep(.78, .16, light);
  float stroke = smoothstep(wide + soft, wide - soft, abs(fract(run) - .5)) * step(.012, wide);
  return mix(mix(sheet, LINE, stroke * .55), vec3(.85, .76, .56), far * .8);
}
`
const PLACE = /* glsl */`
#include <project_vertex>
vec4 placed = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  placed = instanceMatrix * placed;
#endif
vPlace = (modelMatrix * placed).xyz;
`

// Two looks at the shadow per pixel instead of five. Each is already smoothed by the graphics chip.
const SHADOWS = ShaderChunk.shadowmap_pars_fragment.replace(/\/\/ Hardware PCF[\s\S]*?\* 0\.2;/g, `
  vec2 off = .5 / shadowMapSize;
  shadow = .5 * (texture(shadowMap, vec3(shadowCoord.xy + off, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy - off, shadowCoord.z)));`)

type Own = Record<string, IUniform>
const patch = <M extends Material>(material: M, own: Own, change: (shader: { vertexShader: string; fragmentShader: string }) => void) => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nuniform float uTime;').replace('#include <project_vertex>', PLACE)
    change(shader)
  }
  material.customProgramCacheKey = () => material.name
  return material
}

type Options = {
  /** Multiplies all colours; change it to recolour the thing. */
  tint?: Color
  /** For land: the second number of a point's colour says how much of this it takes on. */
  road?: Color
  /** Pen strokes per unit, for the drawn version. */
  strokes?: number
  /** Soft shading instead of facets. Only for shapes with normals; the others must not have any. */
  round?: boolean
  /** Moves in the wind. */
  sway?: keyof typeof SWAYS
}
const SWAYS = { none: 0, grass: 1, flag: 2, banner: 3 }
const SWAY = /* glsl */`
#include <begin_vertex>
if (uSway > .5) {
  #ifdef USE_INSTANCING
    vec3 root = instanceMatrix[3].xyz;
  #else
    vec3 root = vec3(0.);
  #endif
  if (uSway < 1.5) transformed.x += sin(uTime * 1.9 + root.x * 1.7 + root.z) * .16 * position.y;
  else if (uSway < 2.5) {
    transformed.y += (sin(uTime * 4.6 - position.x * 5.5 + root.x * 3.) * .09 - .05) * position.x;
    transformed.z += sin(uTime * 3.9 - position.x * 4.2 + root.x) * .16 * position.x;
  } else {
    transformed.x -= sin(uTime * 1.1 - position.y * 1.7) * .03 * position.y;
    transformed.z -= sin(uTime * 1.6 - position.y * 2.4) * .05 * position.y;
  }
}
`
/**
 * Painted things: the colour sits in the model's points, with the soft shade of corners as its fourth number.
 * Everything uses the same program with other settings, because a browser needs a while to prepare each program.
 */
export const painted = ({ tint = new Color(1, 1, 1), road, strokes = 6, round = false, sway = 'none' }: Options = {}) => {
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: !round, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  material.name = 'painted'
  return patch(material, { uTint: { value: tint }, uRoad: { value: road ?? tint }, uLand: { value: Number(!!road) }, uStrokes: { value: strokes }, uSway: { value: SWAYS[sway] } }, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float uSway;\nvoid main() {').replace('#include <begin_vertex>', SWAY)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', SHADOWS)
      .replace('void main() {', `${WASH}${AIR}${DRAWN}uniform vec3 uTint, uRoad; uniform float uLand, uStrokes, uSun, uGlow;\nvoid main() {`)
      .replace('#include <color_fragment>', `
        vec3 own = uLand > .5 ? vColor.r * vColor.r * mix(uTint, uRoad, vColor.g) : vColor.rgb * vColor.rgb * uTint; // stored as square roots
        float corner = min(vColor.a / .9, 1.), glows = step(.95, vColor.a);
        diffuseColor.rgb = vec3(1.);`)
      .replace('#include <opaque_fragment>', `
        vec3 direct = reflectedLight.directDiffuse;
        float far = haze();
        vec3 colour = mix(own * mix(direct + reflectedLight.indirectDiffuse * corner, vec3(uGlow), glows), uHaze.rgb, far);
        vec2 wet = wash();
        if (wet.x < 1.) {
          vec3 facing = inverseTransformDirection(normal, viewMatrix);
          float light = max(glows, .42 * corner * (.8 + .2 * facing.y) + .58 * min(1., (direct.r + direct.g + direct.b) / (3. * uSun)));
          colour = mix(drawn(own, light, facing, uStrokes, far), colour, wet.x);
        }
        gl_FragColor = vec4(colour * (1. - wet.y * wet.x), 1.);`)
  })
}

/** The lines of the pen. They vanish under the paint. Used unseen, it still throws a shadow. */
export const pen = (seen = true) => {
  const material = new LineBasicMaterial({ color: '#8A7758', side: DoubleSide, colorWrite: seen, depthWrite: seen })
  material.name = 'pen'
  return patch(material, {}, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${WASH}${AIR}\nvoid main() {\n  if (wash().x > .5) discard;`)
      .replace('#include <opaque_fragment>', 'gl_FragColor = vec4(mix(diffuseColor.rgb, vec3(.85, .76, .56), haze() * .75), 1.);')
  })
}

/** The dragon's skin: always in colour, with light along its outline and light shining through the wings. */
export const skin = (map: Texture) => {
  const material = new MeshLambertMaterial({ map, side: DoubleSide })
  material.name = 'skin'
  return patch(material, {}, (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
          float through = max(0., -dot(normal, directionalLights[0].direction));
          reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * through * .28;
        #endif`)
      .replace('#include <opaque_fragment>', `
        float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
        outgoingLight = outgoingLight * 1.1 + diffuseColor.rgb * .11 + reflectedLight.indirectDiffuse * rim * 2.4; // never lost in the dark
        #include <opaque_fragment>`)
  })
}

/** A flat picture that stands in the kingdom like a paper cut-out. \`coloured\` 1 appears with the paint, 0 is wiped away by it. */
export const cutout = (map: Texture, coloured: number, light = false) => {
  const material = new ShaderMaterial({
    uniforms: { ...shared, uPicture: { value: map }, uColoured: { value: coloured }, uStrength: { value: 1 }, uLight: { value: Number(light) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vPlace; void main() { vUv = uv; vec4 at = modelMatrix * vec4(position, 1.); vPlace = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `${WASH}
      uniform sampler2D uPicture; uniform float uColoured, uStrength, uLight; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uPicture, vUv);
        vec2 wet = wash();
        c *= mix(1. - wet.x, wet.x * (1. - wet.y), uColoured) * uStrength;
        if (c.a < .004) discard;
        gl_FragColor = linearToOutputTexel(vec4(c.rgb / c.a, 1.)) * c.a;
        gl_FragColor.a *= 1. - uLight; // light adds to what is behind it
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  })
  return material
}
