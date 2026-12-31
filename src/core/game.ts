import gsap from 'gsap'
import '../ui/game.css'
import { sound } from '../audio/sound.ts'
import { frame, layDown, roar } from '../scenes/opening.ts'
import { createHud, element } from '../ui/hud.ts'
import { ready } from '../ui/pictures.ts'
import { openRoom, type Room } from '../ui/room.ts'
import { createDragon } from '../world/dragon.ts'
import { WORLD, clamp, groundAt, places, regionAt, regions, up, type PlaceId } from '../world/regions.ts'
import { createWorld, restOf, type Camera, type View } from '../world/world.ts'
import { pause } from './art.ts'
import { createInput, type Point } from './input.ts'
import { createStage } from './stage.ts'

type State = 'closed' | 'asleep' | 'waking' | 'leap' | 'flight' | 'room' | 'busy'
type Pilot = (() => Point | null) | null // steers for the visitor until it returns null

const rooms = import.meta.glob<{ room: Room }>('../rooms/*.ts')

const bank = (fill: string, seed: number) => { // a wall of cloud with puffed sides
  let left = 'M300 0', right = ''
  for (let y = 0, i = 0; y < 1000; i++) { const h = 90 + ((i * 53 + seed) % 70); left += `a${h * 0.62} ${h * 0.6} 0 0 0 ${i % 2 ? 26 : -26} ${h}`; right = `a${h * 0.62} ${h * 0.6} 0 0 0 ${i % 2 ? 26 : -26} ${-h}` + right; y += h }
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="none"><path fill="${fill}" d="${left}H1300${right}Z"/></svg>`
}

/** `page` is the opening, where the dragon sleeps. `onClose` gets the id of the list entry to show. */
export const createGame = async (page: HTMLElement, onClose: (entry: string) => void) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const host = element(`<section id="game" aria-label="Dragon flight" tabindex="-1" hidden></section>`)
  const sweepArt = element(`<div class="sweep${calm ? ' plain' : ''}">${bank('#F4CB94', 20)}${bank('#FBE6C0', 0)}</div>`)
  document.body.append(host)

  const stage = createStage()
  stage.canvas.setAttribute('aria-hidden', 'true')
  host.append(stage.canvas)

  let state: State = 'closed'
  // The kingdom shows at least 960 units across and 900 up, so phones see less width and more sky.
  const view: View = { w: 0, h: 0, base: 1, foot: 0 }
  const footOf = (w: number, h: number) => (h > w ? 150 : h > 600 ? 78 : 0) // room for the map and cards
  const fit = (w: number, h: number) => Math.min(w / 960, (h - footOf(w, h)) / (h < 500 ? 700 : 900))
  const resize = () => {
    const box = stage.canvas.parentElement!
    view.w = box.clientWidth || innerWidth
    view.h = box.clientHeight || innerHeight
    view.base = fit(view.w, view.h)
    view.foot = footOf(view.w, view.h)
    stage.resize(view.w, view.h)
  }
  resize()
  addEventListener('resize', () => { resize(); if (state === 'asleep') { frame(camera, view); tick(0); stage.render() } })

  await pause()
  const [world, dragon] = await Promise.all([createWorld(stage, view, calm), createDragon()])
  stage.scene.add(dragon.view)

  const play = sound.play
  dragon.onBeat = () => { if (state === 'flight') play('wing') }
  world.onStrike = () => play('thunder')
  world.onReveal = () => play('reveal')
  const hint = element(`<p class="hint">${matchMedia('(pointer: coarse)').matches ? 'Hold a finger on the sky to steer.' : 'Steer with the mouse or the arrow keys.'}</p>`)
  host.append(hint)

  const input = createInput(host)
  const camera: Camera = { x: 0, y: 0, zoom: 1, page: 0 }
  let pilot: Pilot = null, room: { id: PlaceId; close: () => void } | null = null, stepped = false

  const set = (next: State) => { state = next; host.dataset.state = next }
  // Goes up when the visitor leaves the game, so that a landing or jump already under way knows to stop.
  let journey = 0
  const under = () => { const mine = journey; return () => mine === journey }
  const onScreen = (): Point => {
    const s = view.base * camera.zoom
    return { x: view.w / 2 + (dragon.x - camera.x) * s, y: view.h / 2 + (dragon.y - camera.y) * s }
  }
  /** A puff of smoke that drifts off and is gone. */
  const smoke = (x: number, y: number, z: number, size: number, way: number) => {
    const puff = world.puff()
    puff.position.set(x, y, z)
    gsap.to(puff.position, { x: x + way, y: y + 0.12 + way * 0.25, duration: 1.1, ease: 'power2.out' })
    gsap.fromTo(puff.scale, { x: 0.02, y: 0.02, z: 0.02 }, { x: size, y: size * 0.8, z: size, duration: 0.45, ease: 'power2.out' })
    gsap.to(puff.scale, { x: 0.001, y: 0.001, z: 0.001, delay: 0.45, duration: 0.65, ease: 'power1.in', onComplete: () => { puff.removeFromParent() } })
  }
  /** A burst of paper dust, where the dragon pushes off. */
  const dust = (x: number, y: number) => {
    if (calm) return
    for (let i = 0; i < 9; i++) {
      const puff = world.puff(), side = (i - 4) / 4, size = 0.16 + (i % 3) * 0.06
      puff.position.set(x / 100 + side * 0.6, up(y), 0.4 + (i % 2) * 0.5)
      gsap.to(puff.position, { x: x / 100 + side * 2.5, y: up(y) + 0.34 - Math.abs(side) * 0.4, duration: 0.7, ease: 'power3.out' })
      gsap.fromTo(puff.scale, { x: 0.05, y: 0.05, z: 0.05 }, { x: size, y: size, z: size, duration: 0.28, ease: 'power2.out' })
      gsap.to(puff.scale, { x: 0.001, y: 0.001, z: 0.001, delay: 0.28, duration: 0.45, ease: 'power2.in', onComplete: () => { puff.removeFromParent() } })
    }
  }
  const flyTo = (x: number, y: number, haste = 1): Pilot => () => {
    const dx = x - dragon.x, dy = y - dragon.y
    return Math.hypot(dx, dy) < 70 ? null : { x: clamp(dx / 380, -1, 1) * haste, y: clamp(dy / 260, -1, 1) }
  }

  const follow = (dt: number, snap = false) => {
    const tall = view.h / view.base, wide = view.w / view.base, rest = restOf(view)
    // the dragon sits slightly behind the middle, so the visitor sees what is coming
    const x = clamp(dragon.x + dragon.facing * wide * 0.07 + dragon.vx * 0.22, wide / 2 - 150, WORLD.width - wide / 2 + 150)
    const y = Math.max(WORLD.top + tall / 2, rest + Math.min(0, dragon.y - Math.max(330, 900 - tall * 0.62)) * 0.8)
    const ease = snap ? 1 : 1 - Math.exp(-dt * 3.4)
    camera.x += (x - camera.x) * ease
    camera.y += (y - camera.y) * ease
  }

  const tick = (dt: number) => {
    if (state === 'flight') {
      let wanted = input.wanted(onScreen())
      if (pilot && !input.used) { const steer = pilot(); if (steer) wanted = steer; else pilot = null } else pilot = null
      // both ends of the kingdom turn the dragon back gently
      const edge = clamp((620 - dragon.x) / 260) - clamp((dragon.x - WORLD.width + 620) / 260)
      const low = clamp((dragon.y - Math.min(720, groundAt(dragon.x)) + 190) / 110), high = clamp((-430 - dragon.y) / 120)
      dragon.fly({ x: clamp(wanted.x * (1 - Math.abs(edge)) + edge, -1, 1), y: clamp(wanted.y - (1 + Math.max(0, wanted.y)) * low + (1 - Math.min(0, wanted.y)) * high, -1, 1) }, dt)
      world.uncover(dragon.x, dragon.y, dragon.vx)
    }
    if (state === 'flight' || state === 'leap') follow(dt)
    if (state === 'asleep') snore(dt)
    dragon.pose(dt)
    world.update(dt, camera, dragon.x)
    dragon.view.position.set(dragon.x / 100, up(dragon.y), 0)
    hud.update(dragon.x, dragon.facing, world.seen, state === 'flight')
    if (input.used) hint.classList.add('done')
    sound.tune(regionAt(dragon.x).id, world.mood, Math.min(1, Math.hypot(dragon.vx, dragon.vy) / 640))
  }
  /** How many ms one frame takes to draw. Graphics chips need a moment to wake up, so it tries until one is fast enough. */
  const cost = async (enough: number, patience: number) => {
    const gl = stage.gl.getContext(), pixel = new Uint8Array(4), end = performance.now() + patience
    let least = Infinity
    do {
      await pause()
      const from = performance.now()
      stage.render()
      stage.render()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel) // waits until everything is drawn
      least = Math.min(least, (performance.now() - from) / 2)
    } while (least > enough && performance.now() < end)
    return least
  }
  // The picture is as sharp as this device can draw in 8 ms a frame, which keeps the flight smooth. It is chosen while
  // nobody sees the game, and never has so few pixels that it looks blurred.
  const best = stage.sharpness
  const sharpen = (ms: number) => {
    if (ms > 9.5) world.lighten()
    let next = Math.max(1, best / 1.5, stage.sharpness * Math.sqrt(8 / ms))
    if (next > best * 0.95) next = best // slightly less would only lose the exact match with the screen's own pixels
    if (next !== stage.sharpness) stage.sharpness = next
  }
  const suit = async () => sharpen(await cost(8 * (stage.sharpness / best) ** 2, 250))
  // Many late frames in flight: if drawing got slow, for instance on a hot device, draw less. If drawing is fast, then
  // something else holds the browser back, such as a battery saver, and less detail would not help.
  let late = 0, measured = -Infinity
  const pace = async (ms: number) => {
    late = late * 0.985 + (ms > 25 ? 0.015 : 0)
    if (state !== 'flight' || late < 0.3 || performance.now() - measured < 20000) return
    measured = performance.now()
    const took = await cost(10, 200)
    if (took > 10) sharpen(took)
  }
  stage.onFrame = (ms) => { tick(Math.min(ms / 1000, 0.05)); void pace(ms) }

  /** Clouds close over the screen, `middle` runs unseen, and they open again. */
  const sweep = async (middle: () => void | Promise<void>) => {
    play('whoosh')
    if (calm) {
      await gsap.fromTo(sweepArt, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
      await middle()
      await gsap.to(sweepArt, { autoAlpha: 0, duration: 0.3 })
      return
    }
    const clouds = [...sweepArt.children]
    gsap.set(sweepArt, { autoAlpha: 1 })
    await gsap.fromTo(clouds, { xPercent: -112 }, { xPercent: 0, duration: 0.38, ease: 'power2.inOut', stagger: 0.07 })
    await middle()
    await gsap.to(clouds, { xPercent: 112, duration: 0.42, ease: 'power2.inOut', stagger: -0.07 })
    gsap.set(sweepArt, { autoAlpha: 0 })
  }

  const put = (x: number, y: number, facing = 1) => {
    Object.assign(dragon, { x, y, vx: facing * 420, vy: 0 })
    dragon.face(facing)
    follow(0, true)
  }

  const jump = async (id: string) => {
    const region = regions.find((r) => r.id === id)!
    if (state !== 'flight') return
    input.reset()
    const goal = flyTo(region.stop, 330)
    if (Math.abs(region.stop - dragon.x) < 900) return void (pilot = goal)
    const going = under()
    set('busy')
    await sweep(async () => { await world.prepare(region.stop); if (!going()) return; put(region.stop - 620, 260); pilot = goal; set('flight'); input.reset() })
  }

  /** Out of any room and back into the air. */
  const rise = () => {
    room?.close()
    room = null
    if (stepped) { stepped = false; history.back() } else if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    camera.zoom = 1
    Object.assign(dragon, { flare: 0, vx: 220 * dragon.facing, vy: -240 })
    follow(0, true)
    input.reset()
    pilot = flyTo(dragon.x + 130 * dragon.facing, 300)
    stage.start()
    set('flight')
  }

  /** Shows a room. Call it while the screen is covered, or before the flight is first seen. */
  const enter = async (id: PlaceId) => {
    const going = under(), made = await rooms[`../rooms/${id}.ts`]().then((file) => file.room, console.warn)
    if (made) await ready(made.album.all)
    if (!going()) return
    if (!made) return rise() // the file is out of reach: offline, or replaced by a newer version of the site
    stage.stop() // nothing moves out there while a room is open
    // The Back button leaves a room, so each visit adds one step to the history.
    if (!room && location.hash !== '#' + id) { history.pushState(null, '', '#' + id); stepped = true } else history.replaceState(null, '', '#' + id)
    room = { id, close: openRoom(host, id, made, { calm, play, go, leave: takeOff }) }
    set('room')
  }
  addEventListener('popstate', () => {
    if (state === 'room' && stepped) { stepped = false; void takeOff() }
  })

  const land = async () => {
    const id = hud.near
    if (state !== 'flight' || !id) return
    const { x, y } = places.find((p) => p.id === id)!, duration = calm ? 0.01 : 1.2, ease = 'power2.inOut', going = under()
    set('busy')
    rooms[`../rooms/${id}.ts`]().then((file) => ready(file.room.album.all), () => {}) // fetch it during the approach
    gsap.delayedCall(duration * 0.8, () => { if (going()) play('land') })
    gsap.to(dragon, { x, y, vx: 0, vy: 0, duration, ease })
    gsap.to(dragon, { flare: 1, duration: duration * 0.6, ease: 'power2.out' })
    await gsap.to(camera, { x, y: y - 30, zoom: calm ? 1 : 1.75, duration, ease })
    if (going()) await sweep(async () => { if (going()) await enter(id) })
  }

  /** From one room straight into another. */
  const go = async (id: PlaceId) => {
    if (state !== 'room') return
    const going = under()
    set('busy')
    await sweep(async () => { if (!going()) return; room?.close(); const { x, y } = places.find((p) => p.id === id)!; Object.assign(dragon, { x, y }); await enter(id) })
  }

  const takeOff = async () => {
    if (state !== 'room') return
    const going = under()
    set('busy')
    await sweep(async () => {
      if (going()) rise()
      if (stage.sharpness < best) await suit() // the device may just have been busy before
    })
    host.focus({ preventScroll: true })
  }

  const hud = createHud(host, { jump, land, skip: () => close() })
  host.append(sweepArt)
  addEventListener('keydown', (e) => {
    if (state === 'room' && e.key === 'Escape') void takeOff()
    if (state === 'flight' && (e.key === 'Enter' || e.key === ' ') && !(e.target as Element).closest('a, button')) { e.preventDefault(); void land() }
  })

  // While the game is open, the page behind it is out of reach for keyboards and screen readers.
  const cover = (on: boolean) => {
    host.hidden = !on
    document.documentElement.classList.toggle('playing', on)
    for (const other of document.body.children) if (other !== host) (other as HTMLElement).inert = on
  }
  const soundButton = document.querySelector('#sound')!, opening = soundButton.parentElement!
  const open = () => { cover(true); hud.corner.prepend(soundButton); host.prepend(stage.canvas); resize(); tick(0); stage.render(); stage.start(); host.focus({ preventScroll: true }) }

  // The dragon sleeps on the start page, behind the title. Nothing is drawn while that is scrolled out of sight.
  let air: { x: number; y: number; facing: number } | null = null, inSight = true // where the visitor left the flight
  new IntersectionObserver(([seen]) => {
    inSight = seen.isIntersecting
    if (state === 'asleep') if (inSight && !calm) stage.start(); else stage.stop()
  }).observe(page)
  const doze = () => {
    page.querySelector('.scene')!.append(stage.canvas)
    layDown(dragon)
    resize()
    frame(camera, view)
    set('asleep')
    tick(0)
    stage.render()
    if (inSight && !calm) stage.start()
  }
  let breathed = 0 // a wisp of smoke leaves its nose now and then
  const snore = (dt: number) => { if (!calm && (breathed += dt) > 4) { breathed = 0; const { x, y, z } = dragon.mouth(); smoke(x + 0.05, y + 0.1, z, 0.05, 0.22) } }
  const close = () => {
    const entry = room ? ({ 'raven-tower': 'contact', kitchen: 'skills' } as Partial<Record<PlaceId, string>>)[room.id] ?? room.id : 'list'
    journey++
    stage.stop()
    room?.close()
    room = null
    stepped = false
    gsap.killTweensOf(camera)
    gsap.killTweensOf(dragon)
    camera.zoom = 1
    dragon.flare = 0
    air = { x: dragon.x, y: dragon.y, facing: dragon.facing }
    opening.append(soundButton)
    cover(false)
    doze()
    onClose(entry)
  }

  // Draw two unseen frames, at the cliff and at the edge of the paint, so shapes, pictures and shaders are ready
  // before the leap. The pauses keep the page responsive meanwhile.
  await Promise.all([world.prepare(1200), world.prepare(2950)])
  put(2100, 420)
  tick(0)
  await stage.compile()
  for (const x of [1300, 2100]) {
    await pause()
    put(x, 420)
    tick(0)
    world.rehearse(stage.render)
  }
  await suit()

  /** From the ledge into the air, then on to the castle by itself. The camera pulls back from the start page's view. */
  const leap = async () => {
    const going = under()
    set('leap')
    open()
    input.reset()
    dragon.eyes = 1
    if (calm) { Object.assign(dragon, { x: 1430, y: 300, size: 1, sleep: 0, nod: 0 }); Object.assign(camera, { zoom: 1, page: 0 }); follow(0, true); gsap.fromTo(host, { opacity: 0 }, { opacity: 1, duration: 0.3 }) }
    const duration = calm ? 0.4 : 1.25
    Object.assign(dragon, { vx: 120, vy: -200 })
    dust(dragon.x, 672)
    play('whoosh')
    gsap.to(camera, { zoom: 1, page: 0, duration, ease: 'power1.inOut' })
    gsap.to(dragon, { size: 1, flare: 0, duration, ease: 'power2.inOut' })
    await new Promise<void>((onComplete) => { gsap.to(dragon, { x: 1430, y: 300, vx: 420, vy: 0, duration, ease: 'power2.out', onComplete, onInterrupt: onComplete }) })
    if (!going()) return // skipped to the list meanwhile
    pilot = flyTo(places[0].x - 60, 300, 0.85)
    set('flight')
  }

  return {
    doze,
    /** The dragon opens an eye and follows a point on the screen; without one it dozes off again. */
    watch(at: Point | null) {
      if (state !== 'asleep') return
      dragon.eyes = at ? 1 : 0
      if (at) { const s = view.base * camera.zoom, box = stage.canvas.getBoundingClientRect(), dx = at.x - box.x - (view.w > view.h ? 0.7 : 0.5) * view.w - 130 * s, dy = at.y - box.y - view.h / 2 - (dragon.y - camera.y) * s, far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 160); dragon.gaze = { x: (dx / far) * pull, y: (-dy / far) * pull } }
      if (calm) { for (let i = 0; i < 30; i++) dragon.pose(1 / 30); tick(0); stage.render() }
    },
    /** From the start page into the air: with a roar the first time, later where the visitor left off. */
    async fly() {
      if (air) {
        Object.assign(dragon, { size: 1, sleep: 0, nod: 0, eyes: 1 })
        Object.assign(camera, { zoom: 1, page: 0 })
        put(air.x, air.y, air.facing)
        set('flight')
        return open()
      }
      if (state !== 'asleep') doze()
      if (!calm) {
        set('waking')
        stage.start()
        if (!(await roar(dragon, camera, stage.canvas, page.querySelector<HTMLElement>('.actions a')!, play, smoke))) return doze()
      }
      await leap()
    },
    /** Opens one place directly, for links such as #raasta. */
    async visit(id: PlaceId) {
      const { x, y } = places.find((p) => p.id === id)!
      open()
      put(x, y)
      void world.prepare(x)
      await enter(id)
    },
    /** Used by the tests, and handy in the console. */
    debug: { dragon, camera, world, view, tick, app: stage, pace, gsap },
  }
}
