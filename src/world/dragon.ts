import { Bone, BufferAttribute, BufferGeometry, Group, Skeleton, SkinnedMesh } from 'three'
import { picture } from '../core/art.ts'
import type { Point } from '../core/input.ts'
import { skin } from './look.ts'
import { readModel } from './model.ts'
import coat from './models/dragon.webp?url'
import file from './models/dragon.bin?url'
import { clamp, smooth } from './regions.ts'

const SIZE = 0.2 // about 290 of the game's units from nose to tail: 15% of a desktop screen, 30% of a phone
const SPEED = { x: 640, y: 430 }
const TILT = (24 * Math.PI) / 180
const TAIL = 8 // joints
const deg = Math.PI / 180

export type Dragon = Awaited<ReturnType<typeof createDragon>>

export const createDragon = async () => {
  const [{ parts, bones: listed }, map] = await Promise.all([readModel<{ bones: [name: string, parent: number, x: number, y: number, z: number][] }>(file), picture(coat)])
  const { at, normal, uv, joints, weights, faces } = parts.dragon, shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(at, 3))
  shape.setAttribute('normal', new BufferAttribute(Float32Array.from(new Int8Array(normal.buffer), (v) => v / 127), 3))
  shape.setAttribute('uv', new BufferAttribute(uv, 2, true))
  shape.setAttribute('skinIndex', new BufferAttribute(joints, 4))
  shape.setAttribute('skinWeight', new BufferAttribute(weights, 4, true))
  shape.setIndex(new BufferAttribute(faces, 1))

  // Bones keep the world's own axes: turning one around x flaps, around y steers and around z nods
  const bones = listed.map(([name]) => { const bone = new Bone(); bone.name = name; bone.rotation.order = 'YZX'; return bone })
  listed.forEach(([, parent, x, y, z], i) => {
    const from = parent < 0 ? [0, 0, 0] : listed[parent].slice(2) as number[]
    bones[i].position.set(x - from[0], y - from[1], z - from[2])
    if (parent >= 0) bones[parent].add(bones[i])
  })
  const mesh = new SkinnedMesh(shape, skin(map)), body = new Group(), view = new Group()
  mesh.add(bones[0])
  mesh.updateMatrixWorld(true)
  mesh.bind(new Skeleton(bones))
  mesh.frustumCulled = false
  mesh.castShadow = true
  mesh.renderOrder = -1 // nothing is ever in front of it
  body.rotation.order = 'YZX'
  body.add(mesh)
  view.add(body)
  const named = Object.fromEntries(bones.map((b) => [b.name, b]))
  const turn = (name: string, x: number, y: number, z: number) => named[name].rotation.set(x, y, z)

  let phase = 0, beat = 1, steady = 0, facing = 1, flip = 1, tilt = 0, clock = 0
  const past: [tilt: number, yaw: number][] = Array.from({ length: TAIL * 4 }, () => [0, 0]) // recent moves, so the tail follows late

  const self = {
    view, x: 0, y: 0, vx: 0, vy: 0,
    /** Called at the start of each downstroke. */
    onBeat: () => {},
    /** Extra size, for the leap towards the viewer's screen */
    size: 1,
    /** 0 to 1: wings held open and nose up, for landing */
    flare: 0,
    /** 0 to 1: mouth open and head raised */
    roar: 0,
    get facing() { return facing },
    face(side: number) { facing = flip = side },

    /** Moves towards a wanted direction, each axis from -1 to 1. */
    fly(wanted: Point, dt: number) {
      const ease = 1 - Math.exp(-dt * 2.4), dive = 1 + 0.18 * clamp(wanted.y)
      const ax = wanted.x * SPEED.x * dive - self.vx, ay = wanted.y * SPEED.y - self.vy
      self.vx += ax * ease
      self.vy += ay * ease
      self.x += self.vx * dt
      self.y += self.vy * dt
      if (Math.abs(wanted.x) > 0.12) facing = Math.sign(wanted.x)
      const working = Math.abs(ax) + Math.abs(ay) > 90 || self.vy < -50 || Math.abs(self.vx) < 120
      steady = working ? 0 : steady + dt
      const gliding = self.vy > 70 || steady % 3.4 > 1.4
      beat += ((gliding ? 0 : 1) - beat) * (1 - Math.exp(-dt * 5))
    },

    /** Poses the dragon. Runs every frame, also when it is not flying. */
    pose(dt: number) {
      clock += dt
      phase += dt * (0.95 + 0.25 * clamp(-self.vy / SPEED.y))
      if (phase >= 1) { phase %= 1; if (beat > 0.6) self.onBeat() }
      const turning = Math.sign(flip - facing) // 1 while it turns to the left, -1 to the right
      flip += clamp(facing - flip, -dt * 3.4, dt * 3.4) // a bit over half a second to turn around
      const round = smooth((1 - flip) / 2), swing = Math.sin(Math.PI * round)

      // fast downstroke, slow recovery with half-folded wings; the tips follow late
      const falling = phase < 0.38, part = falling ? phase / 0.38 : (phase - 0.38) / 0.62, down = falling ? smooth(part) : 1 - smooth(part), push = Math.sin(Math.PI * part)
      const { flare } = self, calmly = Math.sin(clock * 1.7)
      const mix = (flap: number, glide: number, brake: number) => (flap * beat + glide * (1 - beat)) * (1 - flare) + brake * flare
      const lift = mix(52 - 88 * down, 9 + 3 * calmly, 40 - 10 * down) * deg, fold = mix(falling ? 0 : 0.55 * push, 0.14, 0.05) + 0.35 * (1 - Math.abs(flip))
      const lag = mix(falling ? 17 * push : -15 * push, 7, 10) * deg, twist = mix(falling ? -13 * push : 11 * push, 0, 16) * deg
      for (const [side, s] of [['.L', 1], ['.R', -1]] as const) {
        turn('arm' + side, lift * s, 20 * deg * fold * s, twist)
        turn('forearm' + side, lift * 0.25 * s, -42 * deg * fold * s, 0)
        turn('hand' + side, (lift * 0.15 + lag) * s, 64 * deg * fold * s, 0)
        ;[66, 44, 22, 4].forEach((shut, i) => { turn(`f${i + 1}a${side}`, lag * 0.6 * s, shut * deg * fold * s, 0); turn(`f${i + 1}b${side}`, lag * s, 0, 0) })
        // legs trail behind, and reach forward to land
        turn('thigh' + side, 0, 0, -0.18 + 0.05 * calmly + 0.95 * flare)
        turn('shin' + side, 0, 0, -0.1 - 0.75 * flare)
        turn('foot' + side, 0, 0, 0.15 + 0.4 * flare)
        turn('upper' + side, 0, 0, -0.25 + 0.05 * calmly + 0.75 * flare)
        turn('lower' + side, 0, 0, 0.12 - 0.2 * flare)
        turn('paw' + side, 0, 0, -0.1 - 0.2 * flare)
      }

      const goal = clamp(Math.atan2(self.vy, Math.abs(self.vx) + 210), -TILT, TILT) - 0.34 * flare
      tilt += (goal - tilt) * (1 - Math.exp(-dt * 6))
      // It turns around towards the viewer, leaning into the curve. In between it flies slightly towards the viewer, back tipped into sight.
      const yaw = -Math.PI * round - 0.24 * Math.cos(Math.PI * round)
      body.rotation.set(0.2 * Math.cos(Math.PI * round) + 0.62 * swing * turning, yaw, -tilt)
      body.position.y = (down - 0.5) * 0.24 * beat * (1 - flare)
      body.scale.setScalar(SIZE * self.size)

      const sway = 0.03 * Math.sin(clock * 2.1), look = 0.16 * swing * turning
      const reach = 0.1 * (1 - self.roar) * (1 - 0.6 * flare)
      turn('neck1', 0, -look, tilt * 0.12 - reach * 2 + sway + 0.10 * self.roar)
      turn('neck2', 0, -look, tilt * 0.12 - reach * 1.6 + sway + 0.14 * self.roar)
      turn('neck3', 0, -look, tilt * 0.12 - reach * 0.6 - sway + 0.10 * self.roar)
      turn('neck4', 0, -look, tilt * 0.12 + reach * 1.2 - sway)
      turn('head', 0, -look, tilt * 0.3 + reach * 2 - sway - 0.12 * self.roar)
      turn('jaw', 0, 0, -0.55 * self.roar)
      turn('chest', 0, 0, 0.04 * calmly)

      past.unshift([tilt, yaw])
      past.length = TAIL * 4
      for (let i = 0; i < TAIL; i++) {
        const [t0, y0] = past[i * 4], [t1, y1] = past[i * 4 + 3], wave = 0.4 + i * 0.16
        turn(`tail${i + 1}`, 0, clamp(y1 - y0, -0.32, 0.32) + Math.sin(clock * 1.7 - i * 0.6) * 0.035 * wave, (t0 - t1) * 1.1 + Math.sin(clock * 2.6 - i * 0.75) * 0.045 * wave - 0.05 * flare)
      }
    },
  }
  return self
}
