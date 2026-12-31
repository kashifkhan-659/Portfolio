// The kingdom itself: land, hills, forests, clouds, and the small things along the road.
import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, LineSegments, Matrix4, Mesh, Quaternion, Vector3, type Material, type Scene } from 'three'
import { pause } from '../core/art.ts'
import { painted, pen } from './look.ts'
import { readModel, shapeOf } from './model.ts'
import natureFile from './models/nature.bin?url'
import { art, clamp, groundAt, landRise, regionAt, smooth, up } from './regions.ts'

let seed = 5
/** The same numbers on every visit, so the kingdom always looks the same. */
export const random = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647 }

/** Height of the land where nothing disturbs it. */
export const PLAIN = 0.88
const patches = art.map(({ x, z, patch }) => [x / 100 + patch[0], x / 100 + patch[1], z + patch[2], z + patch[3]])
/** How far a point lies inside a landmark's own patch of land; negative is outside. */
const inside = (x: number, z: number) => Math.max(-99, ...patches.map(([l, r, b, f]) => Math.min(x - l, r - x, z - b, f - z)))
/** Height of the open land. */
const landAt = (x: number, z: number) => {
  const deep = inside(x, z), near = up(groundAt(x * 100))
  const rolling = 0.34 * Math.sin(x * 0.31 + z * 0.22) + 0.24 * Math.sin(x * 0.73 - z * 0.41) + 0.12 * Math.sin(x * 1.7 + z)
  const open = near + rolling * smooth(clamp((Math.abs(z) - 1) / 6)) + 0.05 * Math.max(0, -z - 6)
  return open + (PLAIN - open) * smooth(clamp(1 + deep / 3)) - (deep > 1 ? 0.7 : 0.06 * clamp(deep * 3))
}
/** The road runs through the whole kingdom, with a branch to the path of each landmark. */
const roadAt = (x: number) => 1.5 + 0.8 * Math.sin(x * 0.17 + 0.5)
const branches = art.map(({ x, path }) => x / 100 + path)
const fromRoad = (x: number, z: number) => Math.min(Math.abs(z - roadAt(x)), ...branches.map((at) => Math.hypot(x - at, Math.max(0, z - roadAt(x), -0.3 - z))))

// Rows of hills behind the land. Each rises from its front edge to a crest and falls away behind it.
type Hill = { from: number; to: number; low: number; step: number; crest: (x: number) => number }
const bump = (x: number, size: number, lag: number) => Math.sin(x / size + lag)
const hills: Record<'near' | 'hills' | 'far', Hill> = {
  near: { from: -15, to: -27, low: 0.4, step: 1.2, crest: (x) => 2.1 + 0.8 * bump(x, 8, 0.4) + 0.45 * bump(x, 3.3, 1) - 7 * (1 - landRise(x * 100)) },
  hills: { from: -30, to: -48, low: 0, step: 1.8, crest: (x) => 3.4 + 2 * Math.abs(bump(x, 12, 1.2)) + 0.6 * bump(x, 4.6, 0) - 8 * (1 - landRise(x * 100 + 300)) },
  far: { from: -62, to: -96, low: -1, step: 2.4, crest: (x) => 5 + 7 * (1 - Math.abs(bump(x, 17, 0.6))) + 3 * (1 - Math.abs(bump(x, 7.3, 2))) + 0.5 * bump(x, 1.9, 0) },
}
const hillAt = ({ from, to, low, crest }: Hill, x: number, z: number) => {
  const t = (z - from) / (to - from)
  return low + (crest(x) - low) * (t < 0.6 ? Math.sin((Math.PI / 2) * (t / 0.6)) : 1 - 0.5 * ((t - 0.6) / 0.4) ** 2) + 0.16 * Math.sin(x * 1.9 + z)
}
/** A sheet of land from a height at every point. */
const sheet = (left: number, right: number, step: number, rows: number[], height: (x: number, z: number) => number, road = false) => {
  const wide = Math.round((right - left) / step) + 1, at = new Float32Array(wide * rows.length * 3), colour = new Uint8Array(wide * rows.length * 4), faces: number[] = []
  rows.forEach((z, j) => {
    for (let i = 0; i < wide; i++) {
      const x = left + i * step, n = j * wide + i, spots = Math.sin(x * 0.9 + z * 0.5) * Math.sin(x * 0.37 - z * 0.8) + 0.4 * Math.sin(x * 2.3 + z * 1.9)
      at.set([x, height(x, z), z], n * 3)
      const tone = 127.5 + 9 * spots * clamp(-inside(x, z) / 3) // plain is one quarter once squared, which leaves room for brighter spots
      const worn = road ? smooth(clamp((0.86 - fromRoad(x, z) + 0.12 * spots) / 0.4)) * landRise(x * 100 - 150) : 0
      colour.set(road ? [tone, 255 * worn, tone, 229] : [tone, tone, tone, 229], n * 4)
      if (i && j) faces.push(n - wide - 1, n - wide, n - 1, n - 1, n - wide, n)
    }
  })
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(at, 3)).setAttribute('color', new BufferAttribute(colour, 4, true)).setIndex(faces)
  return shape
}

const TINTS = ['ground', 'near', 'hills', 'far', 'front', 'cloud', 'smoke', 'stone', 'road', 'bush', 'pines', 'nearPines', 'farPines', 'sea', 'patch'] as const
/** Colours that change with the mood of the place. */
export const createColours = () => Object.fromEntries(TINTS.map((name) => [name, new Color()])) as Record<(typeof TINTS)[number], Color>

/** Puts things into the scene. */
export const createHands = (scene: Scene) => {
  const lines = pen(), pens: LineSegments[] = []
  // `order` draws near things first, so that what they hide costs nothing
  const place = (shape: BufferGeometry, material: Material, { casts = false, holds = false, into = scene as Group | Scene, order = 0 } = {}) => {
    const mesh = new Mesh(shape, material)
    mesh.renderOrder = order
    mesh.castShadow = casts
    mesh.receiveShadow = holds
    into.add(mesh)
    return mesh
  }
  const draw = (shape: BufferGeometry, into: Group | Scene = scene) => { const made = new LineSegments(shape, lines); pens.push(made); into.add(made); return made }

  return {
    place, draw,
    /** The lines of the pen. They are drawn only while some ink is in view. */
    pens,
  }
}

export const createNature = async (scene: Scene, colours: ReturnType<typeof createColours>, { place, draw }: Omit<ReturnType<typeof createHands>, 'pens'>) => {
  const rows = [16, 13, 11, 9, 7.5, 6, 5, 4.2, 3.6, 3.1, 2.7, 2.3, 1.9, 1.5, 1.1, 0.7, 0.3, -0.1, -0.6, -1.2, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12.5, -14, -16, -18]
  const ground = painted({ tint: colours.ground, road: colours.road, strokes: 3 })
  for (let left = -20; left < 180; left += 25) place(sheet(left, left + 25, 0.5, rows, landAt, true), ground, { holds: true, order: 2 })
  for (const [i, [key, hill]] of (Object.entries(hills) as [keyof typeof hills, Hill][]).entries()) {
    const reach = 26 - hill.to * 0.75, depth = hill.to - hill.from
    place(sheet(-reach, 159 + reach, hill.step, [0, 0.12, 0.25, 0.38, 0.5, 0.6, 0.72, 0.86, 1].map((t) => hill.from + depth * t), (x, z) => hillAt(hill, x, z)), painted({ tint: colours[key], strokes: key === 'near' ? 1.7 : key === 'hills' ? 0.9 : 0.4 }), { order: 4 + i * 2 })
    const crest: number[] = [], z = hill.from + depth * 0.6
    for (let x = -reach; x < 159 + reach; x += hill.step) for (const at of [x, x + hill.step]) crest.push(at, hillAt(hill, at, z) + 0.02, z)
    draw(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(crest), 3)))
  }
  await pause()

  // Trees and clouds, many copies of a few shapes
  const nature = await readModel(natureFile), unit = new Vector3(1, 1, 1), matrix = new Matrix4(), turn = new Quaternion(), above = new Vector3(0, 1, 0)
  const pines = [1, 2, 3, 4].map((i) => ({ shape: shapeOf(nature.parts[`pine${i}`]), pen: nature.parts[`pine${i} pen`] }))
  type Tree = { x: number; y: number; z: number; k: number }
  const forest = (trees: Tree[], tint: Color, strokes: number, order: number, kinds = pines.slice(0, 2)) => {
    const wood = painted({ tint, strokes })
    // in stretches, so that only those in view are drawn
    for (let left = -60; left < 220; left += 28) kinds.forEach(({ shape, pen: strokesOf }, kind) => {
      const here = trees.filter((t, i) => t.x >= left && t.x < left + 28 && i % kinds.length === kind)
      if (!here.length) return
      const copies = new InstancedMesh(shape, wood, here.length), outline: number[] = []
      here.forEach(({ x, y, z, k }, i) => {
        copies.setMatrixAt(i, matrix.compose(new Vector3(x, y, z), turn.setFromAxisAngle(above, strokesOf ? 0 : random(0, 6.3)), unit.clone().multiplyScalar(k)))
        copies.setColorAt(i, new Color().setScalar(random(0.86, 1.1)))
        if (strokesOf) for (const p of strokesOf.pairs) outline.push(x + strokesOf.at[p * 3] * k, y + strokesOf.at[p * 3 + 1] * k, z + strokesOf.at[p * 3 + 2] * k)
      })
      copies.castShadow = copies.receiveShadow = strokes > 3
      copies.renderOrder = order
      scene.add(copies)
      if (strokesOf) draw(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(outline), 3)))
    })
  }
  const dense = (x: number) => ({ woods: 3.2, castle: 1, sanctuary: 0.5, tower: 0.8, cliff: 0 })[regionAt(x * 100).id as string] ?? 0.35
  const plant = (count: number, z0: number, z1: number, height: (x: number, z: number) => number, size: [number, number], free = 0) => {
    const trees: Tree[] = []
    for (let i = 0; i < count; i++) {
      const x = random(14, 165), z = random(z0, z1), y = height(x, z)
      if (random(0, 3.2) > dense(x) || inside(x, z) > -0.8 || art.some((a) => Math.abs(a.x / 100 - x) < free && z > -8)) continue
      trees.push({ x, y: y - 0.1, z, k: random(...size) })
    }
    return trees
  }
  forest(plant(900, -13.5, -5, landAt, [0.8, 1.5], 8.6), colours.nearPines, 5, 1)
  forest(plant(1500, -24, -16, (x, z) => hillAt(hills.near, x, z), [0.8, 1.5]), colours.pines, 2.4, 3, pines.slice(3))
  forest(plant(1300, -42, -31, (x, z) => hillAt(hills.hills, x, z), [1.3, 2.2]), colours.farPines, 1.2, 5, pines.slice(2, 3))
  await pause()

  const puffs = [1, 2, 3].map((i) => { const shape = shapeOf(nature.parts[`cloud${i}`]); shape.computeVertexNormals(); return shape })
  const plainly = (shape: BufferGeometry) => shape.setAttribute('color', new BufferAttribute(new Uint8Array(shape.attributes.position.count * 4).fill(255).map((v, i) => (i % 4 === 3 ? 229 : v)), 4, true))
  const ball = plainly(new IcosahedronGeometry(1, 2)), roughBall = plainly(new IcosahedronGeometry(1, 1)), boulder = plainly(new IcosahedronGeometry(1, 1).deleteAttribute('normal'))
  const fleece = painted({ tint: colours.cloud, strokes: 1.2, round: true }), wide = 260
  const clouds = puffs.map((shape, kind) => {
    const list = Array.from({ length: 12 }, (_, i) => { const z = -random(26, 78); return { x: ((i * 3 + kind) / 36) * wide + random(-3, 3), y: random(0, 1) < 0.6 ? 7.5 + random(0, 4) - z * 0.11 : 17 + random(0, 14), z, k: random(0.5, 1) * (1 - z / 40), speed: random(0.03, 0.09) } })
    const copies = new InstancedMesh(shape, fleece, list.length)
    copies.frustumCulled = false
    copies.renderOrder = 7
    scene.add(copies)
    return { list, copies }
  })
  // The sea of cloud below the cliff
  const billows = painted({ tint: colours.sea, strokes: 1.2, round: true })
  const sea = [[5, -14, 170], [-14, -58, 130]].map(([from, to, count], kind) => {
    const copies = new InstancedMesh(kind ? roughBall : ball, billows, count)
    copies.renderOrder = kind ? 5 : 1
    for (let i = 0; i < count; i++) {
      const z = random(from, to), k = random(0.8, 1.7) * (1 - z / 34)
      copies.setMatrixAt(i, matrix.makeScale(k * random(1.1, 1.5), k * random(0.72, 0.95), k).setPosition(random(-14 + z * 0.5, 15 - z * 0.12), random(-1.9, -0.5) + (kind ? -z * 0.05 : 0) - k * 0.12, z))
    }
    scene.add(copies)
    return copies
  })
  // Small things along the way: grass, flowers, bushes and stones
  const tuft: number[] = [], tuftTones: number[] = []
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4, lean = 0.05 + 0.03 * (i % 3), tall = 0.17 + 0.05 * ((i * 2) % 3), x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05
    tuft.push(x - 0.022, 0, z, x + 0.022, 0, z, x + Math.cos(a) * lean, tall, z + Math.sin(a) * lean)
    tuftTones.push(118, 118, 118, 170, 118, 118, 118, 170, 176, 176, 160, 229)
  }
  const blades = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(tuft), 3)).setAttribute('color', new BufferAttribute(new Uint8Array(tuftTones), 4, true)).setIndex(tuft.map((_, i) => i).slice(0, 15))
  const bloom: number[] = [0, 0.2, 0.02], bloomTones = [255, 236, 160, 229]
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 0.028 : 0.062; bloom.push(Math.cos(a) * r, 0.2 + Math.sin(a) * r * 0.8, Math.sin(a) * -0.03); bloomTones.push(255, 255, 255, 229) }
  const flower = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(bloom), 3)).setAttribute('color', new BufferAttribute(new Uint8Array(bloomTones), 4, true)).setIndex(Array.from({ length: 10 }, (_, i) => [0, i + 1, ((i + 1) % 10) + 1]).flat())
  const posies: Record<string, string[]> = { castle: ['#FFD977', '#F2A6A0', '#FFF1D8'], grounds: ['#E4572E', '#FFF1D8', '#FFD35C'], sanctuary: ['#F2BDB6', '#FFFFFF', '#E8A9C4'], tavern: ['#FFB054', '#E07AA8'], woods: ['#B9D3C9', '#8FB7A8'], tower: ['#B9C8FF', '#E6ECFF'] }
  const small: InstancedMesh[] = []
  const scatter = (shape: BufferGeometry, material: Material, count: number, reach: [number, number], size: [number, number], { flat = 1, tones, chance = () => 1, clear = 0.75 }: { flat?: number; tones?: (region: string) => string | undefined; chance?: (region: string) => number; clear?: number } = {}) => {
    const spots = Array.from({ length: count }, () => ({ x: random(17, 172), z: random(...reach), k: random(...size), roll: random(0, 6.3), luck: random() })).filter(({ x, z, luck }) => luck < chance(regionAt(x * 100).id) && fromRoad(x, z) > clear && inside(x, z) < -0.2)
    for (let left = 0; left < 180; left += 30) {
      const here = spots.filter(({ x }) => x >= left && x < left + 30)
      if (!here.length) continue
      const copies = new InstancedMesh(shape, material, here.length)
      here.forEach(({ x, z, k, roll }, i) => {
        copies.setMatrixAt(i, matrix.compose(new Vector3(x, landAt(x, z) - (flat < 1 ? k * 0.12 : 0), z), turn.setFromAxisAngle(above, tones ? 0 : roll), new Vector3(k, k * flat, k)))
        const own = tones?.(regionAt(x * 100).id), c = own ? new Color(own) : new Color().setScalar(random(0.8, 1.2) ** 2)
        copies.setColorAt(i, c.setRGB(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b)))
      })
      copies.receiveShadow = true
      copies.renderOrder = 1
      scene.add(copies)
      small.push(copies)
    }
  }
  scatter(blades, painted({ tint: colours.ground, strokes: 9, sway: 'grass' }), 8000, [-10, 8], [0.7, 1.4], { chance: (r) => ({ tavern: 0.5, woods: 0.8 })[r] ?? 1 })
  await pause()
  scatter(flower, painted({ strokes: 9, sway: 'grass' }), 1500, [-4, 7], [0.9, 1.5], { tones: (r) => { const list = posies[r]; return list?.[Math.floor(random(0, list.length))] }, chance: (r) => ({ woods: 0.25, tower: 0.4, tavern: 0.4 })[r] ?? 1 })
  await pause()
  scatter(boulder, painted({ tint: colours.bush, strokes: 6 }), 330, [-11, -2.5], [0.22, 0.6], { flat: 0.75, clear: 1.4 })
  scatter(boulder, painted({ tint: colours.stone, strokes: 6 }), 300, [-10, 8], [0.07, 0.3], { flat: 0.6 })

  // The ledge where the flight begins
  const ledge = new Group()
  ledge.position.set(7.7, 2.24, 0)
  ledge.scale.setScalar(1.15)
  scene.add(ledge)
  place(shapeOf(nature.parts.cliff), painted(), { casts: true, holds: true, into: ledge })
  draw(shapeOf(nature.parts['cliff pen']), ledge)
  await pause()

  return {
    roughBall, puffs, billows,
    /** Half the grass, flowers and stones, for slow devices. */
    thin() { for (const copies of small) copies.count = Math.ceil(copies.instanceMatrix.count / 2) },
    /** Moves the clouds. `left` is the left edge of the view. */
    drift(clock: number, left: number, page: number) {
      for (const copies of sea) copies.visible = left < 19
      for (const { list, copies } of clouds) {
        list.forEach((c, i) => copies.setMatrixAt(i, matrix.makeScale(c.k, c.k, c.k).setPosition(((c.x + clock * c.speed + 50) % wide) - 50, c.y * (1 + page * 3), c.z))) // up and away on the start page, where the name is
        copies.instanceMatrix.needsUpdate = true
      }
    },
  }
}
