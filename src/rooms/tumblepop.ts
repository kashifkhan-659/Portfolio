import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { person } from './people.ts'

// A tiny stage in the spirit of TumblePop: pull ghosts into the vacuum, then throw them at the others. All art is new.
const COLORS = ['#F6E4C2', '#E58A7A', '#8FD0C0']
const ghost = (i: number) => `<g class="ghost"><g class="face"><path fill="${COLORS[i % 3]}" d="M-34 34V-6C-34 -30 -18 -44 0 -44C18 -44 34 -30 34 -6V34L23 23L11 34L0 23L-11 34L-23 23Z"/><path fill="#3B2438" d="M-16 -10a5.5 7 0 1 0 11 0a5.5 7 0 1 0 -11 0ZM7 -10a5.5 7 0 1 0 11 0a5.5 7 0 1 0 -11 0Z"/></g></g>`
const machine = (x: number, screen: string, side: string) => `<path fill="${side}" d="M${x} 640V300L${x + 26} 266H${x + 150}V640Z"/><path fill="#2A1830" d="M${x + 14} 626V310H${x + 136}V626Z"/><path class="screen" fill="${screen}" d="M${x + 28} 326h94v92h-94z"/><path fill="${side}" d="M${x + 6} 452H${x + 154}L${x + 140} 484H${x + 8}Z"/><path fill="#FFCF6B" d="M${x + 40} 466a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM${x + 70} 466a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z"/><path fill="#E58A7A" d="M${x + 100} 466a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z"/>`
const bulbs = (y: number) => Array.from({ length: 34 }, (_, i) => { const x = -1160 + i * 100, k = ((x + 2000) % 500) / 500; return `<circle class="bulb" cx="${x}" cy="${y + 4 * 46 * k * (1 - k)}" r="13" fill="${['#FFCF6B', '#E58A7A', '#8FD0C0'][i % 3]}"/>` }).join('')

export const room: Room = {
  where: 'Arcade tavern',
  prompt: 'Hold anywhere to pull ghosts in. Let go to throw them at the others.',
  ground: ['#4A2B4D', '#2C1A33'],
  scene: `
    <path fill="#5B3559" d="M-2000 -1500h5000v2160h-5000z"/><path fill="#E9BE84" d="M-2000 -40h5000v420h-5000z"/><path fill="#C4915F" d="M-2000 -40h5000v30h-5000zM-2000 356h5000v24h-5000z"/>
    <path fill="#3B2438" d="${[-900, -580, -260, 40, 340, 640, 940, 1240, 1560, 1880].map((x) => `M${x} -1500h22v1900h-22z`).join('')}M-2000 -60h5000v22h-5000zM-2000 376h5000v24h-5000z"/>
    ${[-440, 160, 460, 760, 1360].map((x) => `<path fill="#3B2438" d="M${x - 2} 74h108v150h-108z"/><path class="pane" fill="#FFCF6B" d="M${x + 8} 84h88v130h-88z"/><path fill="none" stroke="#3B2438" stroke-width="6" d="M${x + 52} 84v130M${x + 8} 149h88"/>`).join('')}
    <path fill="#6E3A60" d="M-2000 400h5000v240h-5000z"/><path fill="#5B2F50" d="M-2000 470h5000v6h-5000zM-2000 556h5000v6h-5000z"/>
    <path fill="none" stroke="#3B2438" stroke-width="5" d="${Array.from({ length: 8 }, (_, i) => `M${-1500 + i * 500} -10q250 184 500 0`).join('')}"/>${bulbs(-2)}
    ${machine(-170, '#8FD0C0', '#9A3F48')}${machine(-350, '#E58A7A', '#3F5A7A')}${machine(1020, '#E58A7A', '#3F5A7A')}${machine(1200, '#8FD0C0', '#9A3F48')}
    <path fill="#8C5F43" d="M-2000 636h5000v900h-5000z"/><path fill="#74492F" d="M-2000 636h5000v14h-5000zM-2000 700h5000v5h-5000zM-2000 744h5000v6h-5000z"/>
    <path fill="#A8774C" d="M130 330h210v20h-210zM660 330h210v20h-210z"/><path fill="#74492F" d="M130 344h210v8h-210zM660 344h210v8h-210zM150 352h14v26h-14zM306 352h14v26h-14zM680 352h14v26h-14zM836 352h14v26h-14z"/>
    <path id="pull" fill="#FFF6DD" opacity="0" d="M0 0L-150 -470H150Z"/>
    <g id="ghosts">${[0, 1, 2, 3, 4, 5].map(ghost).join('')}</g>
    <g id="hero">${person({ x: 0, y: 0, k: 0.92, skin: '#C98F6B', hairShape: 'short', hair: '#9A3F48', top: '#3F5A7A', shade: '#334A66', trim: '#FFCF6B', legs: '#3B2438', under: '<path fill="#8FD0C0" d="M-58 -152q0 -16 16 -16h18v98h-18q-16 0 -16 -16z"/><path fill="#6FB0A2" d="M-58 -112h34v10h-34z"/>' })}</g>
    <g id="nozzle"><path fill="none" stroke="#3F5A7A" stroke-width="16" stroke-linecap="round" d="M-30 -10L0 6"/><circle cx="0" cy="4" r="10" fill="#C98F6B"/><path fill="none" stroke="#3B2438" stroke-width="13" stroke-linecap="round" d="M0 0V-44"/><path fill="#8FD0C0" d="M-13 -40L-30 -84H30L13 -40Z"/><path fill="#6FB0A2" d="M4 -40L12 -84H30L13 -40Z"/></g>
    <g id="bursts"></g>`,
  props: `<button type="button" class="arcade" ${at(0, 0, 1000, 760)} aria-label="Hold to pull ghosts in, let go to throw. On a keyboard: arrow keys move, hold Space to pull, let go to throw."></button>`,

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
    const lamps = calm ? null : gsap.to(stage.querySelectorAll('.bulb'), { opacity: 0.55, duration: 0.8, yoyo: true, repeat: -1, stagger: { each: 0.11, from: 'random' } })
    return () => { gsap.ticker.remove(tick); lamps?.kill(); gsap.killTweensOf(reset) }
  },
}
