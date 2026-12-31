import gsap from 'gsap'
import { projects, skills } from '../data/portfolio.ts'
import { esc } from '../ui/plain-list.ts'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/kitchen/places.json'

// The walkable castle: throne hall, corridor, kitchen. One long strip, 3,480 units wide, with the floor at y 640.
const END = 3480, FLOOR = 668
const pictures = album('kitchen', places)
// The jars themselves are part of the background, art/room_kitchen.py puts them there
const JAR = { x: 1936, y: 70, w: 152, h: 150, gapX: 170, gapY: 184 }
const jarAt = (i: number) => [JAR.x + (i % 5) * JAR.gapX, JAR.y + Math.floor(i / 5) * JAR.gapY] as const
const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? ''
/** A picture around the traveller's feet. */
const worn = (name: string) => pictures.image(name, -places['traveller-at'][0], -places['traveller-at'][1])
const torch = (x: number, i: number) => `<circle class="firelight" cx="${x}" cy="236" r="170" fill="url(#warmth)" opacity=".5"/><g class="flame">${pictures.image(`torch-${i}`)}</g>`

// The traveller: a small hooded figure, so anyone can be them
const traveller = `<g id="traveller"><g class="stride"><g class="leg back">${worn('leg-back')}</g><g class="leg front">${worn('leg-front')}</g>${worn('traveller')}</g></g>`

export const room: Room = {
  where: 'Castle',
  walk: { from: 2010, end: END },
  prompt: 'Walk with the arrow keys, or tap where you want to go.',
  album: pictures,
  scene: `<defs><radialGradient id="warmth"><stop offset="0" stop-color="#FFB050" stop-opacity=".55"/><stop offset="1" stop-color="#FFB050" stop-opacity="0"/></radialGradient>
      <clipPath id="glass"><path d="M3256 614V224C3256 156 3296 112 3330 112C3364 112 3404 156 3404 224V614Z"/></clipPath></defs>
    ${torch(1210, 0)}${torch(1640, 1)}
    <g class="flame">${pictures.image('fire')}</g><circle class="firelight" cx="3000" cy="560" r="330" fill="url(#warmth)" opacity=".5"/>
    <g class="bubbles">${[[2946, 452, 10], [2980, 447, 13], [3022, 449, 11], [3056, 453, 9]].map(([x, y, r]) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#F0A040"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#FFE3A8"/></g>`).join('')}</g><g class="steam" fill="#F6E6D2">${[2958, 3000, 3040].map((x) => `<circle cx="${x}" cy="420" r="16" opacity="0"/>`).join('')}</g>
    <g clip-path="url(#glass)">${['mirror', 'mirror-blink', 'mirror-look'].map((name) => `<image id="${name}" href="${pictures.url(name)}" x="3252" y="106" width="156" height="518" preserveAspectRatio="xMidYMid slice"${name === 'mirror' ? '' : ' opacity="0"'}/>`).join('')}
      <path fill="#FFFFFF" opacity=".10" d="M3270 90h34L3250 330v-90zM3350 90h16L3252 560v-60z"/></g>
    <g id="cat">${pictures.image('cat')}</g>`,
  over: `<ellipse id="shade" cx="0" cy="${FLOOR + 4}" rx="44" ry="8" fill="#1B1212" opacity=".35"/>${traveller}${pictures.image('pillar-0')}${pictures.image('pillar-1')}`,
  props: `${pictures.cut('stand')}${pictures.cut('pot')}${pictures.cut('mirror')}${skills.map((_, i) => { const [x, y] = jarAt(i), [x0, y0] = jarAt(7); return pictures.cut('jar', `jar-${i}`, x - x0, y - y0) }).join('')}
    <button type="button" data-x="482" data-do="hall" data-thing="#cut-stand" ${at(370, 440, 226, 220)}><span class="hint-label">Raasta’s scroll<span class="sr-only">: meet the heralds in the throne hall</span></span></button>
    ${skills.map((s, i) => { const [x, y] = jarAt(i), used = s.usedIn.map(nameOf); return `<button type="button" class="jar" data-x="${x + 76}" data-jar="${i}" data-thing="#cut-jar-${i}" ${at(x, y, JAR.w, JAR.h)}><span class="tag"><b>${esc(s.name).replace(/([a-z])(?=[A-Z])/g, '$1<wbr>')}</b> <span class="sr-only">used in</span> <small>${esc(used.join(', '))}</small></span></button>` }).join('')}
    <button type="button" data-x="2872" data-do="pot" data-thing="#cut-pot" ${at(2890, 330, 220, 250)}><span class="hint-label">Look in the pot</span></button>
    <button type="button" data-x="3190" data-do="mirror" data-thing="#cut-mirror" ${at(3232, 70, 196, 566)}><span class="hint-label">Look in the mirror</span></button>`,

  enter({ stage, say, calm, play, go }) {
    const find = gsap.utils.selector(stage), view = stage.parentElement!, walk = room.walk!
    const [body, stride, shade, back, front] = ['#traveller', '#traveller .stride', '#shade', '.leg.back', '.leg.front'].map((s) => stage.querySelector(s)!)
    const look = find('#mirror-look'), lids = find('#mirror-blink')
    let x = walk.from, target = x, facing = 1, pace = 0, clock = 0, camera = NaN
    const held = new Set<string>(), put = (part: Element, transform: string) => part.setAttribute('transform', transform)

    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms / 1000, 0.05), pull = +(held.has('ArrowRight') || held.has('KeyD')) - +(held.has('ArrowLeft') || held.has('KeyA'))
      if (pull) target = x + pull * 110
      const gap = target - x, speed = Math.abs(gap) < 4 ? 0 : Math.sign(gap) * Math.min(430, 130 + Math.abs(gap) * 3)
      if (speed) facing = Math.sign(speed)
      x = Math.max(70, Math.min(walk.end - 70, x + speed * dt))
      pace += ((speed ? 1 : 0) - pace) * (1 - Math.exp(-dt * 12))
      clock += dt * (speed ? 9.5 : 2)
      const swing = Math.sin(clock) * 30 * pace
      put(body, `translate(${x} ${FLOOR}) scale(${facing} 1)`)
      put(stride, `translate(0 ${-Math.abs(Math.cos(clock)) * 6 * pace - Math.sin(clock) * (1 - pace)})`)
      put(front, `rotate(${swing} 0 -78)`)
      put(back, `rotate(${-swing} 0 -78)`)
      put(shade, `translate(${x} 0)`)
      const unit = stage.clientWidth / 1000, wide = view.clientWidth / unit
      const goal = Math.max(-60, Math.min(walk.end + 40 - wide, x - wide / 2 + facing * wide * 0.06))
      camera = Number.isNaN(camera) || calm ? goal : camera + (goal - camera) * (1 - Math.exp(-dt * 4))
      stage.style.transform = `translateX(${-camera * unit}px)`
    }

    const use = (button: HTMLElement) => {
      target = +button.dataset.x!
      const { jar, do: what } = button.dataset
      if (jar) {
        const { name, usedIn } = skills[+jar]
        play('stone')
        say(`<p><b>${esc(name)}</b>, used in ${esc(usedIn.map(nameOf).join(', '))}.</p>`)
        if (!calm) gsap.fromTo(button, { rotation: -4 }, { rotation: 0, duration: 0.7, ease: 'elastic.out(1.2, 0.3)', transformOrigin: '50% 100%' })
      }
      if (what === 'hall') go('raasta')
      if (what === 'pot') { play('pop'); say('<p><b>What’s cooking: this portfolio.</b> TypeScript, three.js, Blender and GSAP, stirred slowly.</p>') }
      if (what === 'mirror') {
        play('reveal')
        say('<p>The dragon looks back at you.</p>')
        // it turns its head and meets your gaze
        gsap.timeline().to(look, { opacity: 1, duration: calm ? 0 : 0.35 }).to(look, { opacity: 0, duration: calm ? 0 : 0.6, delay: 2.6 })
      }
    }
    stage.querySelectorAll<HTMLElement>('button').forEach((button) => {
      button.addEventListener('click', () => use(button))
      button.addEventListener('focus', () => { if (button.matches(':focus-visible')) target = +button.dataset.x! }) // keep what is focused in view
    })
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('button, a, .slip')) return
      target = (e.clientX - stage.getBoundingClientRect().x) / (stage.clientWidth / 1000)
    }
    const key = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return
      if (e.type === 'keydown') { held.add(e.code); e.preventDefault() } else { held.delete(e.code); if (!held.size) target = x }
    }
    const rest = () => held.clear()
    view.addEventListener('pointerdown', down)
    addEventListener('keydown', key)
    addEventListener('keyup', key)
    addEventListener('blur', rest)
    gsap.ticker.add(tick)
    tick(0, 16)

    const idle = calm ? [] : [
      gsap.to(find('.flame'), { scaleY: 1.1, scaleX: 0.95, transformOrigin: '50% 100%', duration: 0.26, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.09, from: 'random' } }),
      gsap.to(find('.firelight'), { opacity: 0.85, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.17 }),
      gsap.to(find('.bubbles g'), { scale: 0.55, transformOrigin: '50% 100%', duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.16 }),
      gsap.fromTo(find('.steam circle'), { y: 0, opacity: 0.34, scale: 0.6, transformOrigin: '50% 50%' }, { y: -190, opacity: 0, scale: 2, duration: 2.8, ease: 'power1.out', repeat: -1, stagger: 0.9 }),
      gsap.to(find('#mirror, #mirror-blink, #mirror-look'), { y: 5, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 }), // breathing
      gsap.timeline({ repeat: -1, repeatDelay: 3.4 }).to(lids, { opacity: 1, duration: 0.06 }).to(lids, { opacity: 0, duration: 0.09, delay: 0.05 }), // blinking
      gsap.to(find('#cat'), { scaleY: 1.05, transformOrigin: '50% 100%', duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    ]
    return () => {
      gsap.ticker.remove(tick)
      idle.forEach((t) => t.kill())
      gsap.killTweensOf(look)
      removeEventListener('keydown', key)
      removeEventListener('keyup', key)
      removeEventListener('blur', rest)
    }
  },
}
