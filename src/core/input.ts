import type { PointData } from 'pixi.js'

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
}
const CONTROL = 'a, button, input, [role="dialog"]'

/** Mouse, finger, arrow keys and WASD, all turned into one wanted direction. */
export const createInput = (area: HTMLElement) => {
  const held = new Set<string>()
  let pointer: PointData | null = null, start: PointData | null = null, used = false

  const aim = (e: PointerEvent) => {
    if ((e.target as Element).closest?.(CONTROL)) return void (pointer = null) // reaching for a button is not steering
    if (e.pointerType !== 'mouse' && !e.isPrimary) return
    if (e.pointerType !== 'mouse' && e.type === 'pointermove' && !pointer) return
    pointer = { x: e.clientX, y: e.clientY }
    start ??= pointer
    // a nudge of the mouse after clicking a button does not count as taking over
    if (e.type === 'pointerdown' || Math.hypot(pointer.x - start.x, pointer.y - start.y) > 40) used = true
  }
  const release = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.type === 'pointerleave') pointer = null }
  area.addEventListener('pointerdown', aim)
  area.addEventListener('pointermove', aim)
  area.addEventListener('pointerup', release)
  area.addEventListener('pointercancel', release)
  area.addEventListener('pointerleave', release)

  const key = (e: KeyboardEvent) => {
    if (!(e.code in KEYS) || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.type === 'keyup') return void held.delete(e.code)
    if (area.dataset.state !== 'flight') return // rooms and the page keep their own keys
    held.add(e.code)
    used = true
    e.preventDefault()
  }
  addEventListener('keydown', key)
  addEventListener('keyup', key)
  addEventListener('blur', () => { held.clear(); pointer = null })

  return {
    /** True once the visitor has steered since the last reset. */
    get used() { return used },
    reset() { used = false; pointer = start = null; held.clear() },
    /** The direction to fly from a point on the screen; each axis from -1 to 1. */
    wanted(from: PointData): PointData {
      if (held.size) {
        const [x, y] = [...held].reduce(([a, b], code) => [a + KEYS[code][0], b + KEYS[code][1]], [0, 0])
        const length = Math.hypot(x, y) || 1
        return { x: x / length, y: y / length }
      }
      if (!pointer) return { x: 0, y: 0 }
      const dx = pointer.x - from.x, dy = pointer.y - from.y, distance = Math.hypot(dx, dy)
      const push = Math.min(1, Math.max(0, distance - 45) / Math.min(260, area.clientWidth * 0.32))
      return { x: (dx / distance || 0) * push, y: (dy / distance || 0) * push }
    },
  }
}
