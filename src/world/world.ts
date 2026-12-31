import { BufferAttribute, BufferGeometry, Color, CustomBlending, DirectionalLight, Euler, Group, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, MaxEquation, Mesh, OneFactor, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three'
import { pause } from '../core/art.ts'
import type { Stage } from '../core/stage.ts'
import { painted, pen, shared } from './look.ts'
import { readModel, shapeOf } from './model.ts'
import { PLAIN, createColours, createHands, createNature, random } from './nature.ts'
import { WORLD, art, clamp, moodAt, nearestPlace, regionAt, regions, smooth, up, type Landmark, type Mood } from './regions.ts'
import { createSky } from './sky.ts'
import { createWeather } from './weather.ts'

const models = import.meta.glob<string>('./models/*.bin', { query: '?url', import: 'default', eager: true })
const SEEN = 'uncovered-regions'
const PUFFS = 13 // of smoke, above each chimney
const DISTANCE = 20 // from the eye to the plane the dragon flies in, where 100 of the game's units are 1

/** `page` goes from 1, the view of the start page, to 0, the view in flight. */
export type Camera = { x: number; y: number; zoom: number; page: number }
const PAGE = { eye: 2.7, distance: 8.5, sky: 5, side: 0.2 } // the eye's height and distance, how much sky there is, and how far to the right the dragon lies on a wide screen
export type View = { w: number; h: number; base: number; foot: number } // screen size, pixels per unit before zoom, and pixels kept free for the buttons
/** The lowest the camera goes: the ground sits just above the buttons. */
export const restOf = (view: View) => 900 - (view.h / 2 - view.foot) / view.base

type Spot = { kind: string; at: [number, number, number]; colour?: string; long?: number; wide?: number }

export const createWorld = async (stage: Stage, view: View, calm: boolean) => {
  const { gl, scene, lens } = stage
  const colours = createColours(), matrix = new Matrix4(), above = new Vector3(0, 1, 0), circling = new Euler(), white = new Color(1, 1, 1)
  const { place, draw, pens } = createHands(scene), sky = createSky(), weather = createWeather(calm)
  scene.add(sky.mesh, weather.root)

  // Light. The sun's shadows follow the camera in steps of one shadow pixel, so their edges do not crawl.
  const sun = new DirectionalLight(), heaven = new HemisphereLight()
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.setScalar(Math.min(view.w, view.h) < 500 ? 1024 : 1536)
  sun.shadow.normalBias = 0.07
  sun.shadow.bias = -0.0012
  scene.add(sun, sun.target, heaven)

  const { roughBall, puffs, billows, drift, thin } = await createNature(scene, colours, { place, draw })

  // Landmarks load when the dragon comes near. One that cannot be fetched is left out, and the flight goes on.
  const asked: Record<string, Promise<void>> = {}
  const standing: Group[] = [], smokes: { copies: InstancedMesh; from: Vector3[] }[] = [], flocks: { copies: InstancedMesh; from: Spot[] }[] = []
  const load = (piece: Landmark) => (asked[piece.file] ??= raise(piece).catch(console.warn))
  const frame = () => new Promise(requestAnimationFrame)
  const ghost = pen(false)

  /** A 3D landmark on its own patch of land. */
  const raise = async ({ file, x, z }: Landmark) => {
    const { parts, spots } = await readModel<{ spots: Spot[] }>(models[`./models/${file}.bin`]), root = new Group()
    root.position.set(x / 100, PLAIN, z)
    await pause()
    place(shapeOf(parts[file]), painted(), { holds: true, into: root })
    draw(shapeOf(parts.pen), root)
    // a simple stand-in throws the shadow; its triangles count only while the shadow is drawn
    const unseen = place(shapeOf(parts.shadow), ghost, { casts: true, into: root })
    unseen.onBeforeShadow = () => unseen.geometry.setDrawRange(0, Infinity)
    unseen.onBeforeRender = () => unseen.geometry.setDrawRange(0, 0)
    await frame()
    place(shapeOf(parts.land), painted({ tint: colours.patch, strokes: 3 }), { holds: true, into: root, order: 2 })
    // whatever else the model holds hangs from its own spots and swings there
    for (const [name, part] of Object.entries(parts)) if (![file, 'pen', 'shadow', 'land'].includes(name)) {
      const from = spots.filter((s) => s.kind === name), copies = new InstancedMesh(shapeOf(part), painted({ sway: name === 'bird' ? 'wings' : 'hang' }), from.length)
      from.forEach(({ at: [x, y, z] }, i) => { copies.setMatrixAt(i, matrix.makeTranslation(x, y, z)); copies.setColorAt(i, white) }) // with a colour of their own, like the flags: they share a program then
      if (name === 'bird') { copies.frustumCulled = false; flocks.push({ copies, from }) }
      copies.castShadow = copies.receiveShadow = true
      root.add(copies)
    }
    raiseFlags(spots.filter((s) => s.kind === 'flag'), root)
    raiseBanners(spots.filter((s) => s.kind === 'banner'), root)
    const chimneys = spots.filter((s) => s.kind === 'smoke').map((s) => new Vector3(...s.at))
    if (chimneys.length && !calm) {
      const copies = new InstancedMesh(roughBall, painted({ tint: colours.smoke, strokes: 4, round: true }), chimneys.length * PUFFS)
      copies.frustumCulled = false
      copies.renderOrder = 1
      root.add(copies)
      smokes.push({ copies, from: chimneys })
    }
    scene.add(root)
    root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false }) // it stays where it is
    standing.push(root)
  }
  const raiseFlags = (spots: Spot[], into: Group) => {
    if (!spots.length) return
    const shape = new PlaneGeometry(1, 0.42, 9, 1).translate(0.5, 0, 0).deleteAttribute('normal'), at = shape.attributes.position, count = at.count, colour = new Uint8Array(count * 4).fill(255)
    for (let i = 0; i < count; i++) { at.setY(i, at.getY(i) * (1 - at.getX(i) * 0.55)); colour[i * 4 + 3] = 229 }
    shape.setAttribute('color', new BufferAttribute(colour, 4, true))
    const copies = new InstancedMesh(shape, painted({ strokes: 7, sway: 'flag' }), spots.length)
    spots.forEach(({ at: [x, y, z], colour: own = '#AE3F36', long = 0.6 }, i) => { copies.setMatrixAt(i, matrix.makeScale(long, long, long).setPosition(x, y - 0.02, z)); const c = new Color(own); copies.setColorAt(i, c.setRGB(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b))) })
    copies.castShadow = true
    into.add(copies)
  }
  const raiseBanners = (spots: Spot[], into: Group) => {
    for (const { at: [x, y, z], wide: w = 0.8, long = 1.6, colour: own = '#A3423A' } of spots) {
      // cloth with a pointed end and a golden diamond
      const c = new Color(own)
      const steps = 8, at: number[] = [], colour: number[] = [], faces: number[] = [], cloth = [c.r, c.g, c.b].map((v) => 255 * Math.sqrt(v)), gold = [243, 208, 130]
      for (let i = 0; i <= steps; i++) { const t = i / steps, low = -long * t; for (const side of [-1, 0, 1]) { at.push((side * w) / 2, low - (i === steps && side === 0 ? w * 0.42 : 0), 0); colour.push(...cloth, 229) } }
      for (let i = 0; i < steps; i++) for (const j of [0, 1]) { const a = i * 3 + j; faces.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
      const first = at.length / 3
      for (const [dx, dy] of [[0, 0.3], [-0.2, 0], [0, -0.3], [0.2, 0]]) { at.push(dx * w * 1.25, -long * 0.5 + dy * w * 1.25, 0.03); colour.push(...gold, 229) }
      faces.push(first, first + 1, first + 2, first, first + 2, first + 3)
      const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('color', new BufferAttribute(new Uint8Array(colour), 4, true)).setIndex(faces)
      place(shape, painted({ strokes: 7, sway: 'banner' }), { casts: true, holds: true, into }).position.set(x, y, z)
    }
  }
  // Lightning strikes behind the clearings and lights them up
  const bolt = new Mesh(new BufferGeometry(), new ShaderMaterial({ uniforms: { uPower: { value: 0 } }, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uPower; void main() { gl_FragColor = vec4(vec3(.86, .95, 1.) * uPower, 0.); }', transparent: true, depthWrite: false, premultipliedAlpha: true }))
  bolt.frustumCulled = false
  bolt.visible = false
  scene.add(bolt)
  let nextStrike = 2.5, struck = -9
  const strike = (x: number) => {
    const at: number[] = [], z = -11
    let px = x + random(-1.5, 1.5), py = 20
    while (py > 2.6) {
      const nx = px + random(-0.9, 0.9) + (x - px) * 0.16, ny = py - random(0.7, 1.4), w = 0.05 + 0.03 * (py / 20)
      at.push(px - w, py, z, px + w, py, z, nx - w, ny, z, nx - w, ny, z, px + w, py, z, nx + w, ny, z)
      px = nx
      py = ny
    }
    bolt.geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  }

  // Uncovering: a small painting of the whole kingdom. White is wet or dry paint; the materials draw its edge.
  const COLUMN = 140, area = { x: -400, y: WORLD.top, w: WORLD.width + 800, h: WORLD.bottom - WORLD.top }
  const paint = new WebGLRenderTarget(area.w / 8, area.h / 8, { depthBuffer: false, format: RedFormat })
  shared.uPaint.value = paint.texture
  shared.uMap.value.set(area.x / 100, up(area.y + area.h), 100 / area.w, 100 / area.h)
  const drops: { x: number; y: number; at: number; r: number }[] = [], MANY = 400
  const spots = new InstancedBufferAttribute(new Float32Array(MANY * 4), 4), blots = new InstancedBufferGeometry(), square = new PlaneGeometry(2, 2)
  blots.index = square.index
  blots.setAttribute('position', square.attributes.position).setAttribute('spot', spots)
  const wetness = new Mesh(blots, new ShaderMaterial({
    vertexShader: 'attribute vec4 spot; varying vec2 vAt; varying float vStrong; void main() { vAt = position.xy; vStrong = spot.w; gl_Position = projectionMatrix * vec4(spot.xy + position.xy * spot.z, -1., 1.); }',
    fragmentShader: 'varying vec2 vAt; varying float vStrong; void main() { gl_FragColor = vec4(vStrong * smoothstep(1., .47, length(vAt)), 0., 0., 1.); }',
    blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor, depthTest: false, depthWrite: false,
  }))
  wetness.frustumCulled = false
  const easel = new Scene(), over = new OrthographicCamera(area.x / 100, (area.x + area.w) / 100, up(area.y), up(area.y + area.h), 0, 2)
  easel.add(wetness)
  gl.setRenderTarget(paint)
  gl.clear()
  gl.setRenderTarget(null)
  const dry = new Float64Array(Math.ceil(area.w / COLUMN)).fill(Infinity) // when each column finishes spreading

  let clock = 0, recoloured = NaN, mood = moodAt(0), frames = 0, rest = 2 // the shadows are drawn again every second frame
  const columnAt = (x: number) => clamp(Math.floor((x - area.x) / COLUMN), 0, dry.length - 1)
  const spread = (column: number, y: number, at: number) => {
    if (dry[column] < Infinity) return
    dry[column] = at + 1.3
    for (let level = -3; level <= 4; level++) {
      const top = 780 - level * 330, start = at + Math.abs(top - y) / 1500 + random(0, 0.12)
      dry[column] = Math.max(dry[column], start + 1.3)
      drops.push({ x: area.x + column * COLUMN + random(0, COLUMN), y: top + random(-45, 45), at: start, r: random(410, 490) })
    }
  }
  const whole = (region: (typeof regions)[number]) => {
    for (let c = columnAt(region.x); c <= columnAt(region.x + region.width - 1); c++) if (dry[c] === Infinity) return false
    return true
  }
  const seen = new Set<string>(['cliff'])
  try { for (const id of JSON.parse(localStorage.getItem(SEEN) ?? '[]')) seen.add(id) } catch { /* private mode: start fresh */ }
  for (const region of regions) if (seen.has(region.id)) for (let c = columnAt(region.id === 'cliff' ? area.x : region.x); c <= columnAt(region.x + region.width - 1); c++) spread(c, 400, -9)

  // A browser can take the graphics away for a while, on phones for instance. The painting is lost then, so paint it again.
  stage.canvas.addEventListener('webglcontextrestored', () => {
    drops.length = 0
    dry.forEach((at, c) => { if (at < Infinity) { dry[c] = Infinity; spread(c, 400, clock - 9) } })
  })

  const tone = (into: Color, [r, g, b]: number[], k = 1) => into.setRGB(r / 255, g / 255, b / 255, 'srgb').multiplyScalar(k)
  const lawn = new Color('#84647C') // the colour the castle's land was painted with
  const recolour = (m: Mood) => {
    sky.recolour(m)
    tone(sun.color, m.sunlight)
    sun.intensity = m.shine[3]
    tone(heaven.color, m.skylight)
    tone(heaven.groundColor, m.bounce)
    heaven.intensity = Math.PI * m.skyPower
    shared.uSun.value = ((sun.color.r + sun.color.g + sun.color.b) / 3) * (m.shine[3] / Math.PI)
    const haze = tone(new Color(), m.sky[3]).lerp(tone(new Color(), m.sky[4]), 0.45)
    shared.uHaze.value.set(haze.r, haze.g, haze.b, m.air)
    for (const key of ['ground', 'near', 'hills', 'far', 'front', 'cloud'] as const) tone(colours[key], m[key], key === 'cloud' ? 1.25 : 4)
    colours.patch.copy(colours.ground).multiplyScalar(0.25)
    colours.patch.setRGB(colours.patch.r / lawn.r, colours.patch.g / lawn.g, colours.patch.b / lawn.b)
    tone(colours.nearPines, m.front, 1.7)
    tone(colours.pines, m.near, 0.8)
    tone(colours.farPines, m.hills, 0.8)
    tone(colours.sea, m.cloud, 1.35)
    tone(colours.stone, m.ground, 0.9).lerp(tone(new Color(), m.skylight), 0.2)
    tone(colours.bush, m.front, 1.9)
    tone(colours.road, m.ground, 5.5).lerp(new Color('#D9B48E').multiplyScalar(5), 0.4)
    tone(colours.smoke, m.cloud, 0.9)
  }

  const self = {
    /** Ids of the regions that already have colour. */
    seen,
    /** Fetches the landmarks around a point ahead of time. */
    async prepare(x: number) { await Promise.all(art.filter((a) => Math.abs(a.x - x) < 1700).map(load)) },
    /** Called when lightning strikes, and when a whole region has its colour. */
    onStrike: () => {},
    onReveal: () => {},
    get mood() { return mood },
    /** Less of everything that is hardly missed, for slow devices. */
    lighten() {
      weather.lighten()
      thin()
      rest = 3
      sun.shadow.mapSize.setScalar(1024)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    },
    /** Draws a frame with one of everything in it. The first time costs extra, so that is best done while nobody is looking. */
    rehearse(render: () => void) {
      strike(lens.position.x)
      const all = [bolt, ...weather.root.children], shown = all.map((o) => o.visible)
      for (const o of all) o.visible = true
      render()
      all.forEach((o, i) => { o.visible = shown[i] })
    },
    /** A small cloud, for dust. */
    puff() { const made = new InstancedMesh(puffs[1], billows, 1); made.setMatrixAt(0, matrix.identity()); made.frustumCulled = false; scene.add(made); return made },
    /** Colour spreads out from this point. */
    uncover(x: number, y: number, vx: number) {
      const ends = [columnAt(x), columnAt(x + Math.sign(vx) * 150 + vx * 0.5)]
      for (let c = Math.min(...ends); c <= Math.max(...ends); c++) spread(c, y, clock)
      const region = regionAt(x)
      if (!seen.has(region.id) && whole(region)) {
        seen.add(region.id)
        self.onReveal()
        try { localStorage.setItem(SEEN, JSON.stringify([...seen])) } catch { /* works without it */ }
      }
    },
    update(dt: number, camera: Camera, at: number) {
      clock += dt
      shared.uTime.value = clock
      if (!(Math.abs(at - recoloured) < 6)) {
        recoloured = at
        mood = moodAt(at)
        recolour(mood)
      }

      // The eye sits lower than the middle of the picture, which puts the horizon low and lets towers rise above it
      const s = view.base * camera.zoom * 100, tall = view.h / s, half = view.w / s / 2, x = camera.x / 100, y = up(camera.y), { page } = camera
      const onPage = (flying: number, still: number) => flying + (still - flying) * page
      const drop = onPage(tall * 0.145, y - PAGE.eye), far = onPage(DISTANCE / camera.zoom, PAGE.distance), side = view.w > view.h ? PAGE.side * view.w * page : 0
      lens.fov = (2 * Math.atan(tall / 2 / far) * 180) / Math.PI
      lens.aspect = view.w / view.h
      lens.position.set(x, y - drop, far)
      lens.setViewOffset(view.w, view.h, -side, -drop * s, view.w, view.h)
      shared.uEye.value.copy(lens.position)
      sky.tall = onPage(tall, PAGE.sky)

      const [sx, sy, sz] = mood.shine, way = new Vector3(sx, sy, sz).normalize(), across = new Vector3().crossVectors(above, way).normalize(), top = new Vector3().crossVectors(way, across)
      const reach = Math.max(half + 3, 11), cam = sun.shadow.camera, pixel = (reach * 2) / sun.shadow.mapSize.x, middle = new Vector3(x, Math.min(y, 5), -4)
      middle.addScaledVector(across, Math.round(middle.dot(across) / pixel) * pixel - middle.dot(across)).addScaledVector(top, Math.round(middle.dot(top) / pixel) * pixel - middle.dot(top))
      sun.target.position.copy(middle)
      sun.position.copy(middle).addScaledVector(way, 45)
      if (cam.right !== reach) { cam.left = cam.bottom = -reach; cam.right = cam.top = reach; cam.near = 5; cam.far = 95; cam.updateProjectionMatrix() }

      sun.shadow.needsUpdate = ++frames % rest === 0
      drift(clock, x - half, page)
      for (const root of standing) root.visible = Math.abs(root.position.x - x) < half * 2 + 10
      for (const { copies, from } of smokes) {
        if (!copies.parent!.visible) continue
        for (let i = 0; i < copies.count; i++) {
          const start = from[Math.floor(i / PUFFS)], t = (clock * 0.09 + (i % PUFFS) / PUFFS + start.x * 0.37) % 1, own = Math.sin(i * 12.9) // each puff differs a little
          const k = (0.07 + 0.34 * Math.sin(Math.PI * t ** 0.75) * (0.3 + 0.7 * t)) * (1 + 0.38 * own)
          copies.setMatrixAt(i, matrix.makeScale(k * 1.2, k * 0.85, k).setPosition(start.x + t * t * 1.2 + 0.07 * Math.sin(t * 7 + start.x) + 0.3 * t * Math.sin(i * 7.7), start.y - 0.05 + t * 1.6 + 0.14 * t * own, start.z + 0.3 * t * own))
        }
        copies.instanceMatrix.needsUpdate = true
      }
      // birds circle their spot, `long` wide, leaning into the curve
      for (const { copies, from } of flocks) {
        if (!copies.parent!.visible) continue
        from.forEach(({ at: [bx, by, bz], long = 2, wide: way = 1 }, i) => {
          const a = way * clock * (1.5 / long) + i * 2.4
          copies.setMatrixAt(i, matrix.makeRotationFromEuler(circling.set(0.35 * way, -a - (way * Math.PI) / 2, 0, 'YXZ')).setPosition(bx + Math.cos(a) * long, by + 0.25 * Math.sin(clock * 0.8 + i * 2), bz + Math.sin(a) * long * 0.6))
        })
        copies.instanceMatrix.needsUpdate = true
      }
      shared.uGlow.value = 1.35 + 0.08 * Math.sin(clock * 2.3) + (calm ? 0 : 0.04 * Math.sin(clock * 11))
      weather.update(x, y, mood)

      // Lightning: one soft flash per strike, several seconds apart, and none at all with reduced motion
      if (mood.rain > 0.8 && !calm && (nextStrike -= dt) < 0) {
        nextStrike = random(3.5, 6.5)
        struck = clock
        strike(nearestPlace(camera.x).x / 100)
        self.onStrike()
      }
      const since = clock - struck, power = since < 0.12 ? 1 : Math.max(0, 1 - (since - 0.12) / 1.1)
      bolt.visible = power > 0
      if (power > 0) (bolt.material as ShaderMaterial).uniforms.uPower.value = power
      heaven.intensity = Math.PI * (mood.skyPower + 2.2 * power * power)

      // paint
      if (drops.length) {
        const falling = drops.filter((d) => clock >= d.at)
        gl.setRenderTarget(paint)
        gl.autoClear = false
        for (let from = 0; from < falling.length; from += MANY) {
          const batch = falling.slice(from, from + MANY)
          batch.forEach((d, i) => {
            const t = clamp((clock - d.at) / (calm ? 0.5 : 1.25))
            spots.setXYZW(i, d.x / 100, up(d.y), (d.r / 100) * (calm ? 1 : 0.12 + 0.88 * (1 - (1 - t) ** 3)), calm ? smooth(t) : 1)
          })
          blots.instanceCount = batch.length
          spots.needsUpdate = true
          gl.render(easel, over)
        }
        gl.autoClear = true
        gl.setRenderTarget(null)
        for (let i = drops.length - 1; i >= 0; i--) if (clock > drops[i].at + 1.3) drops.splice(i, 1)
      }
      // Once everything in view has its colour, the pen lines and the paint's edge cost nothing
      const first = columnAt(camera.x - half * 100 - 700), last = columnAt(Math.min(camera.x + half * 100 + 700, WORLD.width - 1))
      let done = true
      for (let c = first; c <= last; c++) if (dry[c] > clock) done = false
      shared.uInk.value = done ? 0 : 1
      for (const drawn of pens) drawn.visible = !done

      for (const piece of art) if (Math.abs(piece.x - camera.x) < 2400 + half * 100) void load(piece)
    },
  }
  return self
}
