import { Container, MeshRope, type PointData } from 'pixi.js'
import { drawing, picture } from '../core/art.ts'
import source from './dragon.svg?raw'
import { clamp, smooth } from './regions.ts'

const SIZE = 0.27 // about 240 units long: 15% of a desktop screen, 25% of a phone
const SPEED = { x: 640, y: 430 }
const TILT = (20 * Math.PI) / 180
const TAIL = 9 // joints

export type Dragon = Awaited<ReturnType<typeof createDragon>>

export const createDragon = async (scale: number) => {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const box = doc.documentElement.getAttribute('viewBox')!
  // One group of the drawing, without the groups inside it
  const alone = (name: string, viewBox = box) => {
    const group = doc.querySelector('.' + name)!.cloneNode(true) as Element
    group.querySelectorAll('g').forEach((inner) => inner.remove())
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${group.outerHTML}</svg>`
  }
  // The same, turning around a joint
  const part = async (name: string, x = 0, y = 0) => {
    const joint = new Container()
    joint.pivot.set(x, y)
    joint.position.set(x, y)
    joint.addChild(await drawing(alone(name), scale * SIZE))
    return joint
  }
  const [wingFar, legsFar, body, neck, jaw, head, eye, legsNear, wingNear, texture] = await Promise.all([
    part('wing-far', 308, 286), part('legs-far', 330, 340), part('body'), part('neck', 370, 304), part('jaw', 560, 288),
    part('head', 510, 250), part('eye', 584, 243), part('legs-near', 200, 330), part('wing-near', 292, 282),
    picture(alone('tail', '-350 270 430 104'), scale * SIZE),
  ])
  const tailPoints: PointData[] = Array.from({ length: TAIL }, () => ({ x: 0, y: 0 }))
  const tail = new MeshRope({ texture, points: tailPoints, width: 104 })

  head.addChildAt(jaw, 0)
  head.addChild(eye)
  neck.addChild(head)
  const puppet = new Container()
  puppet.pivot.set(250, 310)
  puppet.addChild(wingFar, legsFar, tail, body, legsNear, neck, wingNear)
  const view = new Container()
  view.addChild(puppet)

  let phase = 0, beat = 1, steady = 0, facing = 1, flip = 1, tilt = 0, blink = 3, clock = 0
  const past: number[] = Array(TAIL * 4).fill(0) // recent tilts, so the tail follows late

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
    fly(wanted: PointData, dt: number) {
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

    /** Poses the puppet. Runs every frame, also when it is not flying. */
    pose(dt: number) {
      clock += dt
      phase += dt * (0.95 + 0.25 * clamp(-self.vy / SPEED.y))
      if (phase >= 1) { phase %= 1; if (beat > 0.6) self.onBeat() }
      flip += clamp(facing - flip, -dt * 4, dt * 4) // about half a second to turn around
      const open = 0.35 + 0.65 * Math.abs(flip) // wings fold briefly while turning
      // fast downstroke, slow recovery
      const stroke = (at: number) => (at < 0.38 ? smooth(at / 0.38) : 1 - smooth((at - 0.38) / 0.62))
      const down = stroke(phase)
      // the far wing leads a little, so the two are never both edge-on
      for (const [wing, at] of [[wingNear, down], [wingFar, stroke((phase + 0.07) % 1)]] as const) {
        const flapped = { reach: 1 - 1.62 * at, sweep: -0.42 * Math.sin(Math.PI * at) + 0.12 * at }
        const mix = (flap: number, glide: number, flare: number) => (flap * beat + glide * (1 - beat)) * (1 - self.flare) + flare * self.flare
        wing.scale.set(mix(1, 1.16, 1.02) * open, mix(flapped.reach, 0.56, 1.08) * open)
        wing.rotation = mix(flapped.sweep, -0.52, -0.12) + (wing === wingFar ? 0.05 : 0)
      }

      const goal = clamp(Math.atan2(self.vy, Math.abs(self.vx) + 210), -TILT, TILT) - 0.24 * self.flare
      tilt += (goal - tilt) * (1 - Math.exp(-dt * 6))
      puppet.rotation = tilt
      puppet.y = (down - 0.5) * -26 * SIZE * beat
      const size = SIZE * self.size
      puppet.scale.set(size * Math.max(0.06, Math.abs(flip)) * Math.sign(flip || 1), size)

      const sway = Math.sin(clock * 2.1) * 0.03
      neck.rotation = -tilt * 0.35 + sway - 0.3 * self.roar
      head.rotation = -tilt * 0.45 - sway * 1.4 + 0.1 * self.roar
      jaw.rotation = 0.5 * self.roar
      legsNear.rotation = tilt * 0.3 - 0.35 * self.flare
      legsFar.rotation = tilt * 0.3 - 0.3 * self.flare
      blink -= dt
      if (blink < 0) blink = 2.5 + Math.random() * 4
      eye.scale.y = blink < 0.13 ? 0.12 : 1

      past.unshift(tilt)
      past.length = TAIL * 4
      let x = 74, y = 322, bend = 0
      for (let i = TAIL - 1; i >= 0; i--) {
        const n = TAIL - 1 - i // joints from the root
        tailPoints[i].x = x
        tailPoints[i].y = y
        bend += (past[n * 4 + 3] - past[n * 4]) * 1.1 + Math.sin(clock * 2.6 - n * 0.75) * 0.028 * (0.4 + n * 0.22) - 0.012 * n * self.flare
        x -= (430 / (TAIL - 1)) * Math.cos(bend)
        y -= (430 / (TAIL - 1)) * Math.sin(bend)
      }
    },
  }
  return self
}
