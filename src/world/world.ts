import { Container, Geometry, Graphics, GraphicsPath, Mesh, MeshRope, RenderTexture, Shader, Sprite, Texture, type Application } from 'pixi.js'
import { drawing, picture } from '../core/art.ts'
import { toInk } from '../core/ink.ts'
import paintEdge from './paint-edge.frag?raw'
import paintSpan from './paint-edge.vert?raw'
import { WORLD, art, clamp, groundAt, landRise, moodAt, nearestPlace, regionAt, regions, smooth, toNumber, type Mood } from './regions.ts'
import { createFlock, createWeather } from './weather.ts'

const drawings = import.meta.glob<string>('./places/*.svg', { query: '?raw', import: 'default' })
const LINE = 0x8a7758
const SEEN = 'uncovered-regions'

export type Camera = { x: number; y: number; zoom: number }
export type View = { w: number; h: number; base: number; foot: number } // screen size, pixels per unit before zoom, and pixels kept free for the buttons
/** The lowest the camera goes: the ground sits just above the buttons. */
export const restOf = (view: View) => 900 - (view.h / 2 - view.foot) / view.base
type Pair = readonly [ink: Container, colour: Container]
type Tint = (mood: Mood) => [number, number, number]

let seed = 5
const random = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647 }

/** Cut-paper puffs along a line, as arcs. */
const puffs = (x: number, y: number, to: number, size: number, lift: number) => {
  let d = `M${x} ${y}`, at = x, level = y
  while (at < to) {
    const heap = [0.45, 0.75, 1.1, 0.9, 0.6, 0.4]
    heap.forEach((k, i) => {
      const w = size * k * random(0.85, 1.2)
      const next = clamp(level + (i < 3 ? -1 : 1) * lift * random(0.5, 1), y - lift * 2.2, y + lift * 0.4)
      const r = Math.hypot(w, next - level) * 0.56
      d += `a${r} ${r} 0 0 1 ${w} ${next - level}`
      at += w
      level = next
    })
  }
  return { d, end: at }
}
const pine = (x: number, y: number, k: number) => {
  const half = [[26, 100], [15, 100], [36, 54], [22, 54], [46, 4]]
  return 'M' + [[0, 150], ...half.map(([a, b]) => [-a, b]), ...half.toReversed()].map(([a, b]) => `${x + a * k} ${y - b * k}`).join('L') + 'Z'
}
const star = (x: number, y: number, r: number) => `M${x} ${y - r}l${r * 0.24} ${r * 0.76}l${r * 0.76} ${r * 0.24}l${-r * 0.76} ${r * 0.24}l${-r * 0.24} ${r * 0.76}l${-r * 0.24} ${-r * 0.76}l${-r * 0.76} ${-r * 0.24}l${r * 0.76} ${-r * 0.24}Z`

export const createWorld = (app: Application, view: View, calm: boolean) => {
  const root = new Container(), ink = new Container(), colour = new Container()
  root.addChild(ink, colour)

  // Every layer exists twice, as ink and as colour, and moves by its own share of the camera.
  const layers: { node: Container; p: number; q: number }[] = []
  const layer = (p: number, q: number): Pair => {
    const pair = [new Container(), new Container()] as const
    ink.addChild(pair[0])
    colour.addChild(pair[1])
    for (const node of pair) layers.push({ node, p, q })
    return pair
  }
  const recolour: ((mood: Mood) => void)[] = []
  // Things that cover only a stretch of their layer are drawn only while it is in view
  const stretches: { nodes: readonly Container[]; p: number; from: number; to: number }[] = []
  // Every shape gets a faint outline one pixel wide. It smooths edges at a fraction of the cost of smoothing the whole screen.
  const pixel = 1 / (view.base * app.renderer.resolution)
  const shape = (into: Pair, d: string, paper: string, tint: Tint, line = 2.4) => {
    const path = new GraphicsPath(d), drawn = new Graphics().path(path).fill(paper), painted = new Graphics().path(path).fill(0xffffff).stroke({ width: 1.7 * pixel, color: 0xffffff, alpha: 0.42, join: 'bevel' })
    if (line) drawn.stroke({ width: line + 1.2 * pixel, color: LINE, alpha: 0.4, join: 'bevel' }).path(path).stroke({ width: Math.max(0.6 * pixel, line - 0.4 * pixel), color: LINE, join: 'bevel' })
    recolour.push((mood) => { painted.tint = toNumber(tint(mood)) })
    into[0].addChild(drawn)
    into[1].addChild(painted)
    return [drawn, painted]
  }
  const reach = (p: number) => [-1500, WORLD.width * p + 1500]
  const ridge = (p: number, height: (x: number) => number, step = 24) => {
    const [from, to] = reach(p)
    let d = `M${from} 1500`
    for (let x = from; x <= to; x += step) d += `L${x} ${height(x)}`
    return d + `L${to} 1500Z`
  }

  // Sky: flat bands with wavy edges
  const sky = layer(0.03, 0.12), bands = [-2600, -900, -420, -80, 150, 300, 420, 520]
  bands.forEach((top, i) => {
    const edge = (x: number) => (i ? top + 20 * Math.sin(x / 390 + i * 1.7) + 9 * Math.sin(x / 170 + i) : top)
    const [from, to] = reach(0.03), foot = (bands[i + 1] ?? 1500) + 60
    let d = `M${from} ${foot}`
    for (let x = from; x <= to; x += 60) d += `L${x} ${edge(x)}`
    const at = (i / (bands.length - 1)) * 4, low = Math.min(3, Math.floor(at))
    shape(sky, d + `L${to} ${foot}Z`, '#EFE3C6', (m) => m.sky[low].map((c, k) => c + (m.sky[low + 1][k] - c) * (at - low)) as [number, number, number], i % 2 ? 1.6 : 0)
  })

  const stars = new Graphics().path(new GraphicsPath(Array.from({ length: 90 }, () => star(random(-1400, 1900), random(-1250, 330), random(2.5, 7))).join(''))).fill('#EFE3C6')
  const night = layer(0.03, 0.12)
  night[1].addChild(stars)

  // Sun and moon: flat discs with paper rings
  const heavens = layer(0, 0.12)
  const disc = (rings: number[], rays: boolean) => {
    const drawn = new Graphics(), painted = new Graphics()
    for (const r of rings) painted.circle(0, 0, r * 100).fill({ color: 0xffffff, alpha: r > 1 ? 0.2 : 1 }).stroke({ width: 2 * pixel, color: 0xffffff, alpha: r > 1 ? 0.08 : 0.42 })
    if (rays) for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, out = i % 2 ? 142 : 162; drawn.moveTo(Math.cos(a) * 118, Math.sin(a) * 118).lineTo(Math.cos(a) * out, Math.sin(a) * out) }
    drawn.stroke({ width: 2.8, color: LINE, cap: 'round' }).circle(0, 0, 100).fill('#F3EAD2').stroke({ width: 3.2, color: LINE })
    heavens[0].addChild(drawn)
    heavens[1].addChild(painted)
    return [drawn, painted]
  }
  const sun = disc([2.35, 1.62, 1], true), moon = disc([1.5, 1], false)
  for (const [i, face] of moon.entries()) for (const [x, y, r] of [[-0.35, -0.2, 0.2], [0.3, 0.32, 0.26], [0.22, -0.44, 0.12]]) face.circle(x * 100, y * 100, r * 100).fill(i ? { color: '#CFCFDD' } : '#E9DDBD')
  recolour.push((m) => {
    for (const [kind, faces] of [[m.sun, sun], [m.moon, moon]] as const) for (const face of faces) {
      face.position.set(kind[0], kind[1])
      face.scale.set(kind[2] / 100)
      face.alpha = kind[3]
      face.visible = kind[3] > 0.004
    }
    sun[1].tint = toNumber(m.sunColour)
    stars.alpha = m.stars
    stars.visible = m.stars > 0.004
  })

  // Clouds drift on their own as well
  const heaven = layer(0.16, 0.34), wide = WORLD.width * 0.16 + 3000
  const clouds = Array.from({ length: 22 }, (_, i) => {
    const w = random(150, 330), k = random(0.55, 1.15), pair = [new Container(), new Container()] as const
    const { d, end } = puffs(0, 0, w, 52, 17)
    shape(pair, `${d}a15 13 0 0 1 -13 15H13a15 13 0 0 1 -13 -15Z`, '#F3EAD2', (m) => m.cloud)
    shape(pair, `M4 5H${end - 4}a12 10 0 0 1 -9 10H13a12 10 0 0 1 -9 -10Z`, '#E9DDBD', (m) => m.cloudShade, 0)
    pair.forEach((node, side) => { node.scale.set(k); node.y = i % 3 ? random(40, 330) : random(-1050, 0); heaven[side].addChild(node) })
    return { pair, x: (i / 22) * wide + random(-60, 60), speed: random(3, 9) * k }
  })

  // Hills, far to near, with pines. Around the cliff the land falls away into cloud.
  const wood = (into: Pair, p: number, height: (x: number) => number, tint: Tint, paper: string, k: number, gap: number) => {
    let d = ''
    for (let x = 1900 * p; x < WORLD.width * p; x += random(0.4, 1.5) * gap * ({ woods: 0.35, castle: 1, sanctuary: 1.5, tower: 1.2 }[regionAt(x / p).id as string] ?? 2.2)) d += pine(x, height(x) + 12, k * random(0.75, 1.25))
    shape(into, d, paper, tint, 1.8)
  }
  const far = layer(0.25, 0.46), hills = layer(0.42, 0.62), near = layer(0.68, 0.84)
  const farAt = (x: number) => 590 - 96 * (1 - Math.abs(Math.sin(x / 330 + 0.6))) - 44 * (1 - Math.abs(Math.sin(x / 141 + 2))) + 6 * Math.sin(x / 37)
  const hillsAt = (x: number) => 668 - 74 * Math.abs(Math.sin(x / 455 + 1.2)) - 16 * Math.sin(x / 173) + 200 * (1 - landRise(x / 0.42))
  const nearAt = (x: number) => 738 - 26 * Math.sin(x / 480 + 0.4) - 13 * Math.sin(x / 197 + 1) + 240 * (1 - landRise(x / 0.68))
  shape(far, ridge(0.25, farAt, 18), '#F0E6CB', (m) => m.far)
  wood(hills, 0.42, hillsAt, (m) => m.hills, '#EADBB8', 0.3, 60)
  shape(hills, ridge(0.42, hillsAt), '#EADBB8', (m) => m.hills)
  wood(near, 0.68, nearAt, (m) => m.near, '#E6D5AE', 0.52, 120)
  shape(near, ridge(0.68, nearAt), '#E6D5AE', (m) => m.near)

  // The sea of cloud below the cliff
  const sea = layer(0.9, 0.95)
  stretches.push({ nodes: sea, p: 0.9, from: -1600, to: 2100 })
  for (const [y, size, lift, paper, hex] of [[640, 70, 10, '#F3EAD2', 0xd2a3a4], [712, 100, 15, '#EFE3C6', 0xa98299], [800, 140, 22, '#EADBB8', 0x77668f]] as const) {
    const { d } = puffs(-1600, y, 1780, size, lift)
    shape(sea, `${d}q90 30 130 220H-1600Z`, paper, () => [hex >> 16, (hex >> 8) & 255, hex & 255])
  }

  // Lightning strikes behind the clearings and lights them up
  const storm = layer(1, 1), strikes = storm.map((side) => side.addChild(new Graphics()))
  const land = layer(1, 1), flags: { points: { x: number; y: number }[]; length: number; lag: number }[] = []
  // cloud in front as well, so the foot of the cliff is never seen
  stretches.push({ nodes: shape(layer(1, 1), `${puffs(-1600, 874, 1560, 130, 18).d}q90 40 120 240V1500H-1600Z`, '#E6D5AE', () => [79, 77, 124]), p: 1, from: -1600, to: 1900 })
  shape(layer(1, 1), ridge(1, groundAt, 40), '#E0CC9F', (m) => m.ground)
  const front = layer(1.25, 1.2)
  shape(front, ridge(1.25, (x) => 886 - 10 * Math.sin(x / 260) - 6 * Math.abs(Math.sin(x / 23)) + 160 * (1 - landRise(x / 1.25)), 17), '#DCC99C', (m) => m.front)

  // Landmarks load when the dragon comes near
  const asked: Record<string, Promise<void>> = {}
  const flickers: { sprite: Mesh; lag: number }[] = [], swings: { node: Container; lag: number }[] = [], flocks: ReturnType<typeof createFlock>[] = []
  const sky2 = new Container(), weather = createWeather(view, calm), flash = new Graphics().rect(0, 0, 1, 1).fill(0xf1f6ff)
  flash.alpha = 0
  root.addChild(sky2, weather.root, flash)
  let nextStrike = 2.5, struck = -9
  const read = (file: string) => drawings[`./places/${file}.svg`]()
  // A landmark that cannot be fetched is left out, and the flight goes on
  const load = (piece: (typeof art)[number]) => (asked[piece.file] ??= build(piece).catch(console.warn))
  const build = async ({ file, x: middle, corner, k = 1, flags: poles = [], bags = [], birds }: (typeof art)[number]) => {
    const svg = await read(file), scale = view.base * app.renderer.resolution * 1.15, [left, top] = corner ?? [middle - 900, 0]
    // lit windows alone, laid over the drawing so they can flicker
    const parts: Container[] = [], add = (side: number, node: Container) => { land[side].addChild(node); parts.push(node) }
    const glow = svg.replace(/<path(?![^>]*#(FFE39A|FFCF6B|FFE9B8))[^>]*\/>/g, '')
    // One after another, and each in a frame of its own, so that no frame is late
    const sprites: Mesh[] = []
    for (const drawn of [toInk(svg), svg, glow]) {
      const sprite = await drawing(drawn, scale * k)
      await new Promise(requestAnimationFrame)
      app.renderer.texture.initSource(sprite.texture.source)
      sprites.push(sprite)
    }
    sprites.forEach((sprite, i) => {
      const holder = new Container()
      holder.scale.set(k)
      holder.position.set(left, top)
      holder.addChild(sprite)
      add(Math.min(i, 1), holder)
    })
    sprites[2].tint = 0xfff6dd
    sprites[2].blendMode = 'add'
    flickers.push({ sprite: sprites[2], lag: random(0, 9) })
    if (birds) { const flock = createFlock(left + birds[0], ...(birds.slice(1) as [number, number, string, number])); flocks.push(flock); sky2.addChild(flock.node) }
    const bag = bags.length ? await read('bag') : ''
    for (const [x, y] of bags) for (const [side, drawn] of [toInk(bag), bag].entries()) {
      const hung = new Container()
      hung.position.set(left + x, y)
      hung.addChild(await drawing(drawn, scale))
      add(side, hung)
      swings.push({ node: hung, lag: x })
    }
    for (const [x, y, length, hex] of poles) {
      const cloth = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -9 44 18"><path fill="${hex}" d="M1 -8H43L33 0L43 8H1Z"/></svg>`
      const points = Array.from({ length: 6 }, () => ({ x: 0, y: 0 }))
      for (const [side, svg] of [toInk(cloth), cloth].entries()) {
        const rope = new MeshRope({ texture: await picture(svg, scale), points, width: 18 })
        rope.position.set(left + x, y)
        add(side, rope)
      }
      flags.push({ points, length, lag: random(0, 6) })
    }
    stretches.push({ nodes: parts, p: 1, from: left, to: corner ? 1600 : middle + 780 })
  }

  // Uncovering: a small painting of the whole kingdom. White is wet or dry paint; the shader draws its edge.
  const CELL = 8, COLUMN = 140, area = { x: -400, y: WORLD.top, w: WORLD.width + 800, h: WORLD.bottom - WORLD.top }
  const paint = RenderTexture.create({ width: area.w / CELL, height: area.h / CELL })
  const brush = document.createElement('canvas')
  brush.width = brush.height = 128
  const pen = brush.getContext('2d')!, soft = pen.createRadialGradient(64, 64, 30, 64, 64, 64)
  soft.addColorStop(0, '#fff')
  soft.addColorStop(1, '#fff0')
  pen.fillStyle = soft
  pen.fillRect(0, 0, 128, 128)
  const drop = Texture.from(brush), wet = new Container()
  const drops: { sprite: Sprite; at: number; r: number }[] = []
  const dry = new Float64Array(Math.ceil(area.w / COLUMN)).fill(Infinity) // when each column finishes spreading
  app.renderer.render({ container: wet, target: paint, clear: true, clearColor: [0, 0, 0, 0] })

  // The colour is cut out along the edge of the paint and laid over the ink. The detailed shader only runs on the strip
  // where the edge can be; dry land beside it is a plain rectangle.
  const corners = new Geometry({ attributes: { aPosition: [0, 0, 1, 0, 1, 1, 0, 1] }, indexBuffer: [0, 1, 2, 0, 2, 3] })
  const edge = (use: number) => Shader.from({
    gl: { vertex: paintSpan, fragment: paintEdge, name: 'paint-edge', preferredFragmentPrecision: 'highp' },
    resources: {
      uPaint: paint.source,
      place: {
        uView: { value: new Float32Array(4), type: 'vec4<f32>' },
        uHalf: { value: new Float32Array(2), type: 'vec2<f32>' },
        uSpan: { value: new Float32Array([0, 1]), type: 'vec2<f32>' },
        uMap: { value: new Float32Array([area.x, area.y, 1 / area.w, 1 / area.h]), type: 'vec4<f32>' },
        uUse: { value: use, type: 'f32' },
      },
    },
  })
  const strip = edge(0), dryLeft = edge(2), dryRight = edge(2), rimEdge = edge(1)
  const painted = new Container(), rim = new Mesh({ geometry: corners, shader: rimEdge })
  for (const shader of [dryLeft, dryRight, strip]) painted.addChild(new Mesh({ geometry: corners, shader }))
  root.addChildAt(rim, 2)
  let split = false // whether ink and colour are both in view

  let clock = 0, recoloured = NaN, mood = moodAt(0)
  const columnAt = (x: number) => clamp(Math.floor((x - area.x) / COLUMN), 0, dry.length - 1)
  const spread = (column: number, y: number, at: number) => {
    if (dry[column] < Infinity) return
    dry[column] = at + 1.3
    for (let level = -3; level <= 4; level++) {
      const top = 780 - level * 330, far = Math.abs(top - y)
      const sprite = new Sprite(drop)
      sprite.anchor.set(0.5)
      sprite.blendMode = 'max'
      sprite.position.set((column * COLUMN + random(0, COLUMN)) / CELL, (top + random(-45, 45) - area.y) / CELL)
      sprite.visible = false
      wet.addChild(sprite)
      const start = at + far / 1500 + random(0, 0.12)
      dry[column] = Math.max(dry[column], start + 1.3)
      drops.push({ sprite, at: start, r: random(410, 490) / CELL / 64 })
    }
  }
  const whole = (region: (typeof regions)[number]) => {
    for (let c = columnAt(region.x); c <= columnAt(region.x + region.width - 1); c++) if (dry[c] === Infinity) return false
    return true
  }
  const seen = new Set<string>(['cliff'])
  try { for (const id of JSON.parse(localStorage.getItem(SEEN) ?? '[]')) seen.add(id) } catch { /* private mode: start fresh */ }
  for (const region of regions) if (seen.has(region.id)) for (let c = columnAt(region.id === 'cliff' ? area.x : region.x); c <= columnAt(region.x + region.width - 1); c++) spread(c, 400, -9)

  const self = {
    root,
    /** Ids of the regions that already have colour. */
    seen,
    /** Fetches the drawings around a point ahead of time. */
    async prepare(x: number) { await Promise.all(art.filter((a) => Math.abs(a.x - x) < 1700).map(load)) },
    /** Called when lightning strikes, and when a whole region has its colour. */
    onStrike: () => {},
    onReveal: () => {},
    get mood() { return mood },
    lighten: () => weather.lighten(),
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
      if (!(Math.abs(at - recoloured) < 6)) {
        recoloured = at
        mood = moodAt(at)
        for (const paintIt of recolour) paintIt(mood)
      }
      const s = view.base * camera.zoom, rest = restOf(view)
      for (const { node, p, q } of layers) {
        node.scale.set(s)
        node.position.set(view.w / 2 - camera.x * p * s, view.h / 2 - (rest + (camera.y - rest) * q) * s)
      }
      for (const cloud of clouds) {
        const x = ((cloud.x + clock * cloud.speed) % wide) - 1500
        const shown = Math.abs(x + 170 - camera.x * 0.16) < view.w / 2 / s + 260
        for (const node of cloud.pair) { node.x = x; node.visible = shown }
      }
      const reachOut = view.w / 2 / s
      for (const { nodes, p, from, to } of stretches) { const shown = camera.x * p + reachOut > from && camera.x * p - reachOut < to; for (const node of nodes) if (node.visible !== shown) node.visible = shown }
      sky2.scale.set(s)
      sky2.position.set(view.w / 2 - camera.x * s, view.h / 2 - camera.y * s)
      for (const flock of flocks) if ((flock.node.visible = Math.abs(flock.x - camera.x) < view.w / s / 2 + 700)) flock.update(clock)
      for (const { sprite, lag } of flickers) sprite.alpha = 0.16 + 0.12 * Math.sin(clock * 2.3 + lag) + (calm ? 0 : 0.05 * Math.sin(clock * 11 + lag * 3))
      for (const { node, lag } of swings) node.rotation = Math.sin(clock * 1.7 + lag) * (calm ? 0.03 : 0.11)
      weather.update(dt, camera, mood)

      // Lightning: one soft flash per strike, several seconds apart, and none at all with reduced motion
      if (mood.rain > 0.8 && !calm && (nextStrike -= dt) < 0) {
        nextStrike = random(3.5, 6.5)
        struck = clock
        const { x } = nearestPlace(camera.x), points = [[x + random(-90, 90), -900]]
        while (points.at(-1)![1] < 430) { const [px, py] = points.at(-1)!; points.push([px + random(-62, 62) + (x - px) * 0.16, py + random(50, 105)]) }
        for (const g of strikes) {
          g.clear().circle(x, 470, 330).fill({ color: '#DCE9EA', alpha: 0.28 }).circle(x, 470, 215).fill({ color: '#DCE9EA', alpha: 0.32 })
          g.moveTo(points[0][0], points[0][1])
          for (const [px, py] of points) g.lineTo(px, py)
          g.stroke({ width: 7, color: '#F4FAFF', join: 'miter' })
        }
        self.onStrike()
      }
      const since = clock - struck
      for (const g of strikes) { g.alpha = since < 0.12 ? 1 : Math.max(0, 1 - (since - 0.12) / 1.3); g.visible = g.alpha > 0 }
      flash.alpha = Math.max(0, 0.3 * (1 - since / 0.3))
      flash.visible = flash.alpha > 0
      flash.scale.set(view.w, view.h)
      for (const flag of flags) flag.points.forEach((point, i) => {
        point.x = (i / 5) * flag.length
        point.y = Math.sin(clock * 5 - i * 1.1 + flag.lag) * i * (calm ? 0.2 : 0.8)
      })

      // paint
      for (const d of drops) {
        const t = clamp((clock - d.at) / (calm ? 0.5 : 1.25))
        d.sprite.visible = clock >= d.at
        d.sprite.scale.set(d.r * (calm ? 1 : 0.12 + 0.88 * (1 - (1 - t) ** 3)))
        d.sprite.alpha = calm ? smooth(t) : 1
      }
      if (drops.length) {
        app.renderer.render({ container: wet, target: paint, clear: false })
        for (let i = drops.length - 1; i >= 0; i--) if (clock > drops[i].at + 1.3) { drops[i].sprite.destroy(); drops.splice(i, 1) }
      }

      // Draw only what is needed: ink alone, colour alone, or both with the wet edge between them
      const half = view.w / 2 / s, first = columnAt(camera.x - half - 600), last = columnAt(camera.x + half + 600)
      let done = true, untouched = true, from = Infinity, to = -Infinity // columns where the edge can be
      for (let c = first; c <= last; c++) {
        const touched = dry[c] < Infinity
        if (dry[c] > clock) done = false
        if (touched) untouched = false
        if ((touched && dry[c] > clock) || (c < last && touched !== dry[c + 1] < Infinity)) { from = Math.min(from, c); to = Math.max(to, c + 1) }
      }
      ink.visible = !done
      colour.visible = !untouched
      const both = !done && !untouched
      if (both !== split) {
        split = both
        colour.mask = both ? painted : null
      }
      rim.visible = both && to > from
      if (both) {
        const share = (c: number) => clamp((area.x + c * COLUMN - camera.x + half) / (2 * half)), left = share(from - 4), right = share(to + 4)
        const dryAt = (c: number) => dry[clamp(c, 0, dry.length - 1)] <= clock
        for (const [shader, a, b] of [[strip, left, right], [rimEdge, left, right], [dryLeft, 0, dryAt(from - 5) ? left : 0], [dryRight, dryAt(to + 5) ? right : 1, 1]] as const) {
          const { uniforms } = shader.resources.place
          uniforms.uView.set([camera.x, camera.y, 1 / s, 0])
          uniforms.uHalf.set([view.w / 2, view.h / 2])
          uniforms.uSpan.set([a, b])
          shader.resources.place.update()
        }
      }
      for (const piece of art) if (Math.abs(piece.x - camera.x) < 2400 + view.w / s / 2) void load(piece)
    },
  }
  return self
}
