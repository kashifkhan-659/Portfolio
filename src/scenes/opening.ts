import gsap from 'gsap'
import type { Effect } from '../audio/sound.ts'
import type { Dragon } from '../world/dragon.ts'
import type { Camera, View } from '../world/world.ts'

/** Where the dragon sleeps, and how big it is there. */
const BED = { x: 1060, y: 647, size: 1.7 }

/** Puts the dragon to sleep on its ledge. */
export const layDown = (dragon: Dragon) => {
  Object.assign(dragon, BED, { vx: 0, vy: 0, sleep: 1, nod: 1, eyes: 0, roar: 0, flare: 0, gaze: { x: 0, y: 0 } })
  dragon.face(1)
}

/** The view of the start page. style.css places the still picture in the same way, so the two match. */
export const frame = (camera: Camera, view: View) => {
  const wide = view.w > view.h, unit = wide ? Math.min(view.h / 4.6, view.w / 7.4) : view.w / 4.1 // pixels per 100 of the game's units
  Object.assign(camera, { x: BED.x, y: BED.y - ((wide ? 0.69 : 0.74) - 0.5) * (view.h / unit) * 100, zoom: unit / 100 / view.base, page: 1 })
}

/**
 * The dragon opens its eyes, raises its head, gets up and roars. Any press skips ahead.
 * Resolves to false if the visitor chose the list instead.
 */
export const roar = async (dragon: Dragon, camera: Camera, canvas: HTMLElement, list: HTMLElement, play: (effect: Effect) => void, puff: (x: number, y: number, z: number, size: number, way: number) => void) => {
  const breath = () => { const { x, y, z } = dragon.mouth(); for (let i = 0; i < 7; i++) gsap.delayedCall(i * 0.05, puff, [x, y + (i % 3) * 0.05, z, 0.09 + 0.03 * (i % 3), 0.5 + 0.25 * i]) }
  dragon.eyes = 1
  dragon.gaze = { x: 0, y: 0 }
  const show = gsap.timeline()
    .to(dragon, { nod: 0, duration: 0.7, ease: 'power2.inOut' }, 0.12)
    .to(camera, { zoom: camera.zoom * 0.88, y: camera.y - 26, duration: 1.5, ease: 'power2.inOut' }, 0.1)
    .to(dragon, { sleep: 0, flare: 1, y: BED.y - 34, duration: 0.6, ease: 'power2.inOut' }, 0.55)
    .to(dragon, { roar: 1, duration: 0.14, ease: 'power3.out' }, 0.92)
    .call(() => { play('roar'); breath() }, [], 0.96)
    .fromTo(canvas, { x: -4 }, { x: 4, duration: 0.05, ease: 'none', yoyo: true, repeat: 10, immediateRender: false, clearProps: 'transform' }, 0.96) // an even repeat ends on x: 4, where clearProps puts the canvas back
    .to(dragon, { roar: 0, duration: 0.22, ease: 'power2.in' }, 1.62)
    .to(dragon, { y: BED.y - 18, duration: 0.2, ease: 'power2.inOut' }, 1.62) // ready to jump
  let stays = true
  const skip = (e?: Event) => { if (!list.contains(e?.target as Node)) show.progress(1) }, leave = () => { stays = false; show.progress(1) }
  list.addEventListener('click', leave)
  addEventListener('pointerdown', skip)
  addEventListener('keydown', skip)
  await show
  list.removeEventListener('click', leave)
  removeEventListener('pointerdown', skip)
  removeEventListener('keydown', skip)
  return stays
}
