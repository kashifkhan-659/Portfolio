import { Container, Graphics } from 'pixi.js'
import { clamp, type Mood } from './regions.ts'
import type { Camera, View } from './world.ts'

type Speck = { node: Graphics; x: number; y: number; speed: number; lag: number }
type Kind = {
  count: number
  weight: (mood: Mood) => number
  draw: (g: Graphics, i: number) => void
  /** Units per second, given the speck's own pace and a slow personal clock. */
  move: (speck: Speck, time: number) => [x: number, y: number]
  spin?: number
}

const PETALS = ['#F2BDB6', '#FBDCD5', '#E8A9A4']
const kinds: Kind[] = [
  { count: 30, weight: (m) => m.dust, draw: (g, i) => g.circle(0, 0, 2 + (i % 3)).fill({ color: '#FFF6DC', alpha: 0.85 }), move: (s, t) => [26 * s.speed, 14 * Math.sin(t)] },
  { count: 38, weight: (m) => m.petals, draw: (g, i) => g.moveTo(0, -8).bezierCurveTo(8, -5, 8, 5, 0, 9).bezierCurveTo(-6, 4, -6, -4, 0, -8).fill(PETALS[i % 3]), move: (s, t) => [30 + 44 * Math.sin(t), 52 * s.speed], spin: 1.1 },
  { count: 34, weight: (m) => m.sparks, draw: (g, i) => g.poly([0, -5, 3, 0, 0, 5, -3, 0]).fill(i % 2 ? '#FFCF6B' : '#F2A33C'), move: (s, t) => [22 * Math.sin(t * 1.6), -70 * s.speed] },
  { count: 150, weight: (m) => m.rain, draw: (g) => g.moveTo(0, 0).lineTo(-11, 52).stroke({ width: 2, color: '#B7CBCD', alpha: 0.5, cap: 'round' }), move: (s) => [-300 * s.speed, 1420 * s.speed] },
]

/** Dust, petals, sparks and rain, held in screen space and pushed along by the camera. */
export const createWeather = (view: View, calm: boolean) => {
  const root = new Container()
  const groups = kinds.map((kind) => {
    const node = new Container(), specks: Speck[] = []
    for (let i = 0; i < kind.count; i++) {
      const g = new Graphics()
      kind.draw(g, i)
      node.addChild(g)
      specks.push({ node: g, x: Math.random(), y: Math.random(), speed: 0.7 + Math.random() * 0.6, lag: Math.random() * 9 })
    }
    root.addChild(node)
    return { kind, node, specks }
  })
  let lastX = NaN, lastY = NaN, clock = 0
  return {
    root,
    /** Halves the particles, for slow devices. */
    lighten() { for (const { kind, node, specks } of groups) for (const { node: gone } of specks.splice(kind.count / 2)) { node.removeChild(gone); gone.destroy() } },
    update(dt: number, camera: Camera, mood: Mood) {
      clock += dt
      const s = view.base * camera.zoom, w = view.w / s + 120, h = view.h / s + 120
      const dx = Number.isNaN(lastX) ? 0 : camera.x - lastX, dy = Number.isNaN(lastY) ? 0 : camera.y - lastY
      lastX = camera.x
      lastY = camera.y
      root.scale.set(s)
      root.position.set(view.w / 2, view.h / 2)
      for (const { kind, node, specks } of groups) {
        const weight = clamp(kind.weight(mood))
        node.visible = weight > 0.02
        node.alpha = weight
        if (!node.visible) continue
        for (const speck of specks) {
          const [vx, vy] = kind.move(speck, clock + speck.lag)
          // positions are shares of the screen, so they wrap round its edges at any size
          speck.x = (((speck.x + ((calm ? 0.25 : 1) * vx * dt - dx * 1.1) / w) % 1) + 1) % 1
          speck.y = (((speck.y + ((calm ? 0.25 : 1) * vy * dt - dy * 1.1) / h) % 1) + 1) % 1
          speck.node.position.set((speck.x - 0.5) * w, (speck.y - 0.5) * h)
          if (kind.spin) speck.node.rotation = clock * kind.spin * speck.speed + speck.lag
        }
      }
    },
  }
}

/** Ravens and small birds wheeling around a point in the kingdom. */
export const createFlock = (x: number, y: number, count: number, color: string, size: number) => {
  const node = new Container()
  const birds = Array.from({ length: count }, (_, i) => {
    const bird = new Container(), wings = new Graphics().moveTo(0, 0).quadraticCurveTo(-13, -15, -30, -9).quadraticCurveTo(-15, -4, 0, 5).quadraticCurveTo(15, -4, 30, -9).quadraticCurveTo(13, -15, 0, 0).fill(color).stroke({ width: 3, color, alpha: 0.5, join: 'bevel' })
    bird.addChild(wings, new Graphics().ellipse(0, 1, 4, 9).fill(color))
    bird.scale.set(size * (0.8 + (i % 3) * 0.2))
    node.addChild(bird)
    return { bird, wings, r: 150 + i * 46, lag: i * 1.9, pace: 0.34 + (i % 4) * 0.07 }
  })
  node.position.set(x, y)
  return {
    node, x,
    update(clock: number) {
      for (const b of birds) {
        const a = clock * b.pace + b.lag
        b.bird.position.set(Math.cos(a) * b.r, Math.sin(a) * b.r * 0.34 + Math.sin(a * 2.3) * 12)
        b.bird.rotation = Math.cos(a) * 0.25
        b.wings.scale.y = 0.2 + Math.sin(clock * 9 + b.lag * 3) * 0.95
      }
    },
  }
}
