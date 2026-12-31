import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/tumblepop/places.json'

// A tiny stage in the spirit of TumblePop: pull ghosts into the vacuum, then throw them at the others. All art is new.
const pictures = album('tumblepop', places)
/** A picture around its own middle, or around another point, so that it can be moved and turned. */
const centred = (name: 'ghost-0' | 'ghost-1' | 'ghost-2' | 'hero' | 'nozzle', x?: number, y?: number) => { const [l, t, w, h] = places[name]; return pictures.image(name, -(x ?? l + w / 2), -(y ?? t + h / 2)) }
const ghost = (i: number) => `<g class="ghost">${centred(`ghost-${(i % 3) as 0 | 1 | 2}`)}</g>`

// The lamps on their strings glow by turns
const bulbs = () => places.lamps.flatMap((x, i, all) => (i % 2 ? [] : [`<circle class="bulb" cx="${x}" cy="${all[i + 1]}" r="52" fill="url(#shine)" opacity="0"/>`])).join('')

export const room: Room = {
  where: 'Arcade tavern',
  prompt: 'Hold anywhere to pull ghosts in. Let go to throw them at the others.',
  album: pictures,
  scene: `<defs><linearGradient id="draught" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#D9FFF4" stop-opacity=".95"/><stop offset="1" stop-color="#D9FFF4" stop-opacity="0"/></linearGradient><radialGradient id="shine"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></radialGradient></defs>
    ${bulbs()}
    <path id="pull" fill="url(#draught)" opacity="0" d="M-20 0L-150 -470H150L20 0Z"/>
    <g id="ghosts">${[0, 1, 2, 3, 4, 5].map(ghost).join('')}</g>
    <g id="hero"><ellipse cx="0" cy="2" rx="54" ry="9" fill="#1E0F1C" opacity=".45"/>${centred('hero', 500, 712)}</g>
    <g id="nozzle">${centred('nozzle', 550, 616)}</g>
    <g id="bursts"></g>`,
  props: `<button type="button" class="arcade" data-outline="#hero image, #nozzle image" ${at(0, 0, 1000, 760)} aria-label="Hold to pull ghosts in, let go to throw. On a keyboard: arrow keys move, hold Space to pull, let go to throw."></button>`,

  enter({ stage, say, calm, play }) {
    const pad = stage.querySelector<HTMLElement>('.arcade')!, bursts = stage.querySelector('#bursts')!
    const hero = stage.querySelector('#hero')!, nozzle = stage.querySelector('#nozzle')!, pull = stage.querySelector('#pull')!
    type Ghost = { el: Element; x: number; y: number; vx: number; vy: number; state: 'free' | 'held' | 'thrown' | 'gone'; age: number; lag: number }
    const ghosts: Ghost[] = [...stage.querySelectorAll('.ghost')].map((el, i) => ({ el, x: 0, y: 0, vx: 0, vy: 0, state: 'gone', age: 0, lag: i * 1.7 }))
    let x = 500, target = 500, aim = { x: 500, y: 200 }, pulling = false, clock = 0, popped = 0
    const keys = new Set<string>()

    const reset = () => ghosts.forEach((g, i) => Object.assign(g, { x: 130 + i * 148, y: 210 + (i % 3) * 95, vx: (i % 2 ? 1 : -1) * 46, vy: 0, state: 'free', age: 0 }))
    const pop = (g: Ghost) => {
      g.state = 'gone'
      popped++
      play('pop')
      const star = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      star.setAttribute('d', 'M0 -52L13 -18L49 -16L21 7L30 42L0 22L-30 42L-21 7L-49 -16L-13 -18Z')
      star.setAttribute('fill', '#FFCF6B')
      bursts.append(star)
      gsap.set(star, { x: g.x, y: g.y })
      gsap.fromTo(star, { scale: 0.3, rotation: -20 }, { scale: 1.15, rotation: 24, opacity: 0, duration: calm ? 0.2 : 0.5, ease: 'power2.out', onComplete: () => star.remove() })
      const left = ghosts.filter((o) => o.state !== 'gone').length
      say(left ? `<p>Popped: ${popped}. Ghosts left: ${left}.</p>` : '<p><b>Stage clear!</b> More ghosts are on their way.</p>')
      if (!left) gsap.delayedCall(1.8, reset)
    }
    const angle = () => Math.atan2(aim.x - x - 50, Math.max(60, 600 - aim.y)) // from straight up
    const release = () => {
      if (!pulling) return
      pulling = false
      const a = Math.max(-1.1, Math.min(1.1, angle()))
      ghosts.filter((g) => g.state === 'held').forEach((g, i) => Object.assign(g, { state: 'thrown', age: -i * 0.09, x: x + 50 + Math.sin(a) * 90, y: 606 - Math.cos(a) * 90, vx: Math.sin(a) * 980, vy: -Math.cos(a) * 980 }))
    }
    const put = (part: Element, x: number, y: number, turn = 0) => part.setAttribute('transform', `translate(${x} ${y}) rotate(${turn})`)
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms / 1000, 0.04)
      clock += dt
      if (keys.size) { target = Math.max(80, Math.min(920, x + (+keys.has('ArrowRight') - +keys.has('ArrowLeft')) * 90)); aim = { x: target, y: 200 } }
      x += (target - x) * (1 - Math.exp(-dt * 7))
      const a = Math.max(-1.1, Math.min(1.1, angle())), turn = (a * 180) / Math.PI
      put(hero, x, 712)
      put(nozzle, x + 50, 616, turn)
      put(pull, x + 50 + Math.sin(a) * 84, 616 - Math.cos(a) * 84, turn)
      pull.setAttribute('opacity', String(pulling ? 0.2 + 0.08 * Math.sin(clock * 22) : 0))
      const held = ghosts.filter((g) => g.state === 'held').length
      for (const g of ghosts) {
        if (g.state === 'free') {
          const dx = x + 50 - g.x, dy = 566 - g.y, far = Math.hypot(dx, dy)
          const inside = pulling && held < 3 && far < 520 && Math.abs(Math.atan2(-dx, dy) - a) < 0.42
          g.vx += (inside ? (dx / far) * 1500 : Math.cos(clock * 0.7 + g.lag) * 60) * dt
          g.vy += (inside ? (dy / far) * 1500 : Math.sin(clock * 1.3 + g.lag) * 90 + (250 - g.y) * 0.5) * dt
          const drag = Math.exp(-dt * (inside ? 1.2 : 1.6))
          g.vx *= drag
          g.vy *= drag
          if (!inside && Math.abs(g.vx) < 30) g.vx += Math.sign(g.vx || 1) * 60 * dt
          if (g.x < 60 || g.x > 940) { g.vx = -Math.sign(g.x - 500) * Math.abs(g.vx); g.x = Math.max(60, Math.min(940, g.x)) }
          if (inside && far < 66) { g.state = 'held'; g.vx = g.vy = 0; play('catch'); say(`<p>Caught ${held + 1}. Let go to throw.</p>`) }
        } else if (g.state === 'thrown') {
          g.age += dt
          if (g.age < 0) continue
          if (g.x < 40 || g.x > 960) g.vx *= -1
          if (g.y < 30) g.vy = Math.abs(g.vy)
          for (const other of ghosts) if (other.state === 'free' && Math.hypot(other.x - g.x, other.y - g.y) < 70) pop(other)
          if (g.age > 1.15) { pop(g); continue }
        }
        if (g.state === 'free' || g.state === 'thrown') { g.x += g.vx * dt; g.y += g.vy * dt }
        put(g.el, g.x, g.y, g.state === 'thrown' ? g.age * 900 : g.vx * 0.05)
        g.el.setAttribute('visibility', g.state === 'free' || (g.state === 'thrown' && g.age >= 0) ? 'visible' : 'hidden')
      }
    }
    const point = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); aim = { x: ((e.clientX - r.x) / r.width) * 1000, y: ((e.clientY - r.y) / r.height) * 760 }; target = Math.max(80, Math.min(920, x + (aim.x - x) * 0.8)) }
    pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); point(e); pulling = true })
    pad.addEventListener('pointermove', point)
    pad.addEventListener('pointerup', release)
    pad.addEventListener('pointercancel', release)
    pad.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault() } else if (e.key === ' ') { pulling = true; e.preventDefault() } })
    pad.addEventListener('keyup', (e) => { keys.delete(e.key); if (e.key === ' ') { release(); e.preventDefault() } })
    pad.addEventListener('blur', () => { keys.clear(); release() })
    reset()
    gsap.ticker.add(tick)
    const lamps = calm ? null : gsap.to(stage.querySelectorAll('.bulb'), { opacity: 1, duration: 0.9, yoyo: true, repeat: -1, stagger: { each: 0.11, from: 'random' } })
    return () => { gsap.ticker.remove(tick); lamps?.kill(); gsap.killTweensOf(reset) }
  },
}
