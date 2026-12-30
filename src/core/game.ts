import { Application, Container, Graphics, type PointData, type WebGLRenderer } from 'pixi.js'
import gsap from 'gsap'
import '../ui/game.css'
import { sound } from '../audio/sound.ts'
import { settle } from '../scenes/wake.ts'
import { createHud, element } from '../ui/hud.ts'
import { openRoom, type Room } from '../ui/room.ts'
import { createDragon } from '../world/dragon.ts'
import { WORLD, art, clamp, groundAt, places, regionAt, regions, type PlaceId } from '../world/regions.ts'
import { createWorld, restOf, type Camera, type View } from '../world/world.ts'
import { pause } from './art.ts'
import { createInput } from './input.ts'

type State = 'closed' | 'leap' | 'flight' | 'room' | 'busy'
type Pilot = (() => PointData | null) | null // steers for the visitor until it returns null

const rooms = import.meta.glob<{ room: Room }>(['../rooms/*.ts', '!../rooms/people.ts'])

const bank = (fill: string, seed: number) => { // a wall of cloud with puffed sides
  let left = 'M300 0', right = ''
  for (let y = 0, i = 0; y < 1000; i++) { const h = 90 + ((i * 53 + seed) % 70); left += `a${h * 0.62} ${h * 0.6} 0 0 0 ${i % 2 ? 26 : -26} ${h}`; right = `a${h * 0.62} ${h * 0.6} 0 0 0 ${i % 2 ? 26 : -26} ${-h}` + right; y += h }
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="none"><path fill="${fill}" d="${left}H1300${right}Z"/></svg>`
}

/** `onClose` gets the id of the list entry to show. */
export const createGame = async (onClose: (entry: string) => void) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const host = element(`<section id="game" aria-label="Dragon flight" tabindex="-1" hidden></section>`)
  const sweepArt = element(`<div class="sweep${calm ? ' plain' : ''}">${bank('#F4CB94', 20)}${bank('#FBE6C0', 0)}</div>`)
  document.body.append(host)

  const app = new Application()
  await app.init({ preference: ['webgl'], antialias: false, autoDensity: true, resolution: Math.min(devicePixelRatio || 1, 2), backgroundAlpha: 1, background: '#EFE3C6', width: innerWidth, height: innerHeight, autoStart: false })
  app.canvas.setAttribute('aria-hidden', 'true')
  host.append(app.canvas)

  // The kingdom shows at least 960 units across and 900 up, so phones see less width and more sky.
  const view: View = { w: 0, h: 0, base: 1, foot: 0 }
  const footOf = (w: number, h: number) => (h > w ? 150 : h > 600 ? 78 : 0) // room for the map and cards
  const fit = (w: number, h: number) => Math.min(w / 960, (h - footOf(w, h)) / (h < 500 ? 700 : 900))
  const resize = () => {
    view.w = host.clientWidth || innerWidth
    view.h = host.clientHeight || innerHeight
    view.base = fit(view.w, view.h)
    view.foot = footOf(view.w, view.h)
    app.renderer.resize(view.w, view.h)
  }
  resize()
  addEventListener('resize', resize)

  await pause()
  const world = createWorld(app, view, calm)
  await pause()
  const sharp = Math.max(view.base, fit(view.h, view.w)) * app.renderer.resolution * 1.5
  const dragon = await createDragon(sharp)
  const air = new Container(), shadow = new Graphics().ellipse(0, 0, 105, 13).fill({ color: 0x1a1230, alpha: 0.28 })
  air.addChild(shadow, dragon.view)
  app.stage.addChild(world.root, air)

  const play = sound.play
  dragon.onBeat = () => { if (state === 'flight') play('wing') }
  world.onStrike = () => play('thunder')
  world.onReveal = () => play('reveal')
  const hint = element(`<p class="hint">${matchMedia('(pointer: coarse)').matches ? 'Hold a finger on the sky to steer.' : 'Steer with the mouse or the arrow keys.'}</p>`)
  host.append(hint)

  const input = createInput(host)
  const camera: Camera = { x: 0, y: 0, zoom: 1 }
  let state: State = 'closed', pilot: Pilot = null, room: { id: PlaceId; close: () => void } | null = null, stepped = false

  const set = (next: State) => { state = next; host.dataset.state = next }
  // Goes up when the visitor leaves the game, so that a landing or jump already under way knows to stop.
  let journey = 0
  const under = () => { const mine = journey; return () => mine === journey }
  const onScreen = (): PointData => {
    const s = view.base * camera.zoom
    return { x: view.w / 2 + (dragon.x - camera.x) * s, y: view.h / 2 + (dragon.y - camera.y) * s }
  }
  /** A burst of paper dust, where the dragon pushes off. */
  const dust = (x: number, y: number) => {
    if (calm) return
    for (let i = 0; i < 9; i++) {
      const puff = new Graphics().circle(0, 0, 30 + (i % 3) * 13).fill(i % 2 ? '#D2A3A4' : '#EFE3C6'), side = (i - 4) / 4
      puff.position.set(x + side * 60, y)
      air.addChild(puff)
      gsap.fromTo(puff.scale, { x: 0.3, y: 0.3 }, { x: 1.25, y: 1.25, duration: 0.7, ease: 'power2.out' })
      gsap.to(puff, { x: x + side * 250, y: y - 34 + Math.abs(side) * 40, duration: 0.7, ease: 'power3.out' })
      gsap.to(puff, { alpha: 0, delay: 0.22, duration: 0.5, onComplete: () => puff.destroy() })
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
    dragon.pose(dt)
    world.update(dt, camera, dragon.x)
    const s = view.base * camera.zoom, ground = groundAt(dragon.x), height = clamp((ground - dragon.y) / 900)
    air.scale.set(s)
    air.position.set(view.w / 2 - camera.x * s, view.h / 2 - camera.y * s)
    dragon.view.position.set(dragon.x, dragon.y)
    shadow.position.set(dragon.x, ground + 12)
    shadow.scale.set(1 - height * 0.45)
    shadow.alpha = 1 - height * 0.6
    hud.update(dragon.x, dragon.facing, world.seen, state === 'flight')
    if (input.used) hint.classList.add('done')
    sound.tune(regionAt(dragon.x).id, world.mood, Math.min(1, Math.hypot(dragon.vx, dragon.vy) / 640))
  }
  /** How many ms one frame takes to draw. Graphics chips need a moment to wake up, so it tries until one is fast enough. */
  const cost = async (enough: number, patience: number) => {
    const { gl } = app.renderer as WebGLRenderer, pixel = new Uint8Array(4), end = performance.now() + patience
    let least = Infinity
    do {
      await pause()
      const from = performance.now()
      app.render()
      app.render()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel) // waits until everything is drawn
      least = Math.min(least, (performance.now() - from) / 2)
    } while (least > enough && performance.now() < end)
    return least
  }
  // The picture is as sharp as this device can draw in 8 ms a frame, which keeps the flight smooth. It is chosen while
  // nobody sees the game, and never has so few pixels that it looks blurred.
  const best = app.renderer.resolution
  const sharpen = (ms: number) => {
    if (ms > 12) world.lighten()
    let next = Math.max(1, best / 1.5, app.renderer.resolution * Math.sqrt(8 / ms))
    if (next > best * 0.95) next = best // slightly less would only lose the exact match with the screen's own pixels
    if (next === app.renderer.resolution) return
    app.renderer.resolution = next
    resize()
  }
  const suit = async () => sharpen(await cost(8 * (app.renderer.resolution / best) ** 2, 400))
  // Many late frames in flight: if drawing got slow, for instance on a hot device, draw less. If drawing is fast, then
  // something else holds the browser back, such as a battery saver, and less detail would not help.
  let late = 0, measured = -Infinity
  const pace = async (ms: number) => {
    late = late * 0.985 + (ms > 25 ? 0.015 : 0)
    if (late < 0.3 || performance.now() - measured < 20000) return
    measured = performance.now()
    const took = await cost(10, 200)
    if (took > 10) sharpen(took)
  }
  app.ticker.add(({ deltaMS }) => { tick(Math.min(deltaMS / 1000, 0.05)); void pace(deltaMS) })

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
    app.start()
    set('flight')
  }

  /** Shows a room. Call it while the screen is covered, or before the flight is first seen. */
  const enter = async (id: PlaceId) => {
    const going = under(), made = await rooms[`../rooms/${id}.ts`]().then((file) => file.room, console.warn)
    if (!going()) return
    if (!made) return rise() // the file is out of reach: offline, or replaced by a newer version of the site
    app.stop() // nothing moves out there while a room is open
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
    rooms[`../rooms/${id}.ts`]().catch(() => {}) // fetch it during the approach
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
      if (app.renderer.resolution < best) await suit() // the device may just have been busy before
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
  const open = () => { cover(true); hud.corner.prepend(soundButton); resize(); app.start(); host.focus({ preventScroll: true }) }
  const close = () => {
    const entry = room ? ({ 'raven-tower': 'contact', kitchen: 'skills' } as Partial<Record<PlaceId, string>>)[room.id] ?? room.id : 'list'
    journey++
    app.stop()
    room?.close()
    room = null
    stepped = false
    gsap.killTweensOf(camera)
    gsap.killTweensOf(dragon, 'flare')
    camera.zoom = 1
    dragon.flare = 0
    set('closed')
    opening.append(soundButton)
    cover(false)
    onClose(entry)
  }

  // Draw two unseen frames, at the cliff and at the edge of the paint, so shapes, pictures and shaders are ready
  // before the leap. The pauses keep the page responsive meanwhile.
  await Promise.all([world.prepare(1200), world.prepare(2950)])
  for (const x of [1300, 2100]) {
    await pause()
    put(x, 420)
    tick(0)
    app.render()
  }
  await suit()

  return {
    /** Back in the air where the visitor left off. */
    resume() { open(); set('flight') },
    /** From the ledge on the page into the game, then on to the castle by itself. */
    async leap(page: HTMLElement) {
      const find = gsap.utils.selector(page), going = under()
      // Line the game's camera up with the page's cliff, so the change of scene is hard to see
      const cliff = find('.cliff')[0].getBoundingClientRect(), { corner: [left, top] = [0, 0], k = 1 } = art[0]
      const scale = Math.max(cliff.width / 2400, cliff.height / 700)
      open()
      input.reset()
      camera.zoom = scale / (k * view.base)
      camera.x = left + 2400 * k - ((cliff.right - view.w / 2) * k) / scale
      camera.y = top + 700 * k - ((cliff.bottom - view.h / 2) * k) / scale
      Object.assign(dragon, { x: 1170, y: 590, vx: 120, vy: -200, size: calm ? 1 : 2, flare: 1, roar: calm ? 0 : 0.5 })
      dragon.face(1)
      set('leap')
      const ease = 'power2.out', duration = calm ? 0.4 : 1.15
      gsap.fromTo(host, { opacity: 0 }, { opacity: 1, duration: calm ? 0.3 : 0.14 })
      dust(1160, 676)
      play('whoosh')
      gsap.to(camera, { zoom: 1, duration: duration * 1.25, ease: 'power2.inOut' })
      gsap.to(dragon, { size: 1, flare: 0, roar: 0, duration, ease: 'power2.inOut' })
      await gsap.to(dragon, { x: 1430, y: 300, vx: 420, vy: 0, duration, ease })
      settle(page)
      if (!going()) return // skipped to the list meanwhile
      pilot = flyTo(places[0].x - 60, 300, 0.85)
      set('flight')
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
    debug: { dragon, camera, world, view, tick, app, pace },
  }
}
