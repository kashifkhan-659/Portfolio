import gsap from 'gsap'
import { projects, skills } from '../data/portfolio.ts'
import { esc } from '../ui/plain-list.ts'
import { at, type Room } from '../ui/room.ts'
import dragon from '../world/dragon.svg?raw'

// The walkable castle: throne hall, corridor, kitchen. One long strip, 3,480 units wide, with the floor at y 640.
const END = 3480, FLOOR = 668
const GLASS = ['#C9763C', '#B8432F', '#7E9B5E', '#E6A23C', '#7C5573', '#4F8F88', '#D08A62', '#9C3A34']
const JAR = { x: 1936, y: 70, w: 152, h: 150, gapX: 170, gapY: 184 }
const jarAt = (i: number) => [JAR.x + (i % 5) * JAR.gapX, JAR.y + Math.floor(i / 5) * JAR.gapY] as const
const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? ''
const jars = skills.map((skill, i) => {
  const [x, y] = jarAt(i), color = GLASS[(i * 3 + Math.floor(i / 5)) % GLASS.length]
  return `<g><path fill="#F7E3BD" opacity=".5" d="M${x + 8} ${y + 34}q0 -12 12 -12h112q12 0 12 12v104q0 12 -12 12h-112q-12 0 -12 -12z"/><path fill="${color}" d="M${x + 14} ${y + 52}h124v84q0 8 -8 8h-108q-8 0 -8 -8z"/><path fill="#8A5A3A" d="M${x + 22} ${y}h108v24h-108z"/><path fill="#6E4530" d="M${x + 92} ${y}h38v24h-38z"/></g>`
}).join('')
const windowAt = (x: number) => `<path fill="#8F6A66" d="M${x - 92} 470V170C${x - 92} 90 ${x - 40} 40 ${x} 12C${x + 40} 40 ${x + 92} 90 ${x + 92} 170V470Z"/><path fill="#F3C98B" d="M${x - 78} 466V174C${x - 78} 104 ${x - 34} 58 ${x} 34C${x + 34} 58 ${x + 78} 104 ${x + 78} 174V466Z"/><path fill="#E58E5B" d="M${x - 78} 320q80 -26 156 6V466H${x - 78}Z"/><path fill="#B7677A" d="M${x - 78} 410q70 -40 156 -8V466H${x - 78}Z"/><path fill="none" stroke="#8F6A66" stroke-width="9" d="M${x} 20V470M${x - 84} 190h168M${x - 84} 330h168"/>`
const torch = (x: number) => `<circle class="firelight" cx="${x}" cy="240" r="150" fill="#F2A33C" opacity=".13"/><path fill="#4A3230" d="M${x - 9} 262h18l-5 96h-8z"/><path fill="#6E4530" d="M${x - 20} 250h40v16h-40z"/><g class="flame"><path fill="#E2703A" d="M${x - 19} 252C${x - 28} 222 ${x - 4} 214 ${x - 3} 178C${x + 20} 200 ${x + 28} 224 ${x + 19} 252Z"/><path fill="#FFCF6B" d="M${x - 10} 252C${x - 13} 234 ${x} 228 ${x} 208C${x + 11} 222 ${x + 14} 236 ${x + 10} 252Z"/></g>`
const pan = (x: number, r: number) => `<path fill="none" stroke="#4A3230" stroke-width="6" d="M${x} 34v${70 - r / 2}"/><circle cx="${x}" cy="${104 + r / 2}" r="${r}" fill="#C9763C"/><circle cx="${x}" cy="${104 + r / 2}" r="${r * 0.74}" fill="#E09355"/>`
const pillar = (x: number) => `<path fill="#C9A48B" d="M${x - 46} -1500h92v2168h-92z"/><path fill="#A97F72" d="M${x + 14} -1500h32v2168h-32zM${x - 60} 640h120v28h-120z"/>`
const group = (name: string) => { const doc = new DOMParser().parseFromString(dragon, 'image/svg+xml'); return doc.querySelector('.' + name)!.outerHTML }

// The traveller: a small hooded figure, so anyone can be them
const traveller = `<g id="traveller"><g class="stride">
  <g class="leg back"><path fill="#3A3350" d="M-9 -58h16v46h-16z"/><path fill="#241C30" d="M-10 -14h20q8 4 8 14h-28z"/></g>
  <g class="leg front"><path fill="#4A3F5E" d="M-7 -58h16v46h-16z"/><path fill="#2B2233" d="M-8 -14h20q8 4 8 14h-28z"/></g>
  <path fill="#34406B" d="M-20 -142C-34 -110 -44 -74 -48 -46Q-6 -30 36 -44C36 -80 28 -116 18 -142Z"/><path fill="#2A3456" d="M4 -142L18 -142C28 -116 36 -80 36 -44Q22 -39 8 -37C14 -72 12 -108 4 -142Z"/><path fill="#E6A23C" d="M-16 -140h36v8h-36z"/>
  <path fill="#C98F6B" d="M-4 -186a21 22 0 1 0 42 0a21 22 0 1 0 -42 0Z"/><path fill="#34406B" d="M-30 -150C-40 -196 -20 -226 12 -222C24 -220 30 -212 32 -204C14 -206 6 -194 8 -176C9 -160 16 -152 24 -146C6 -134 -20 -136 -30 -150Z"/><path fill="#2A3456" d="M-30 -150C-40 -196 -20 -226 12 -222C-10 -212 -16 -180 -4 -142C-16 -140 -26 -144 -30 -150Z"/>
  <circle cx="26" cy="-184" r="3.2" fill="#2B2233"/><path fill="none" stroke="#2B2233" stroke-width="2.2" stroke-linecap="round" d="M22 -172q5 3 9 0"/>
</g></g>`

export const room: Room = {
  where: 'Castle',
  walk: { from: 2010, end: END },
  prompt: 'Walk with the arrow keys, or tap where you want to go.',
  ground: ['#6B4038', '#4A3230'],
  scene: `
    <path fill="#D9B79A" d="M-2000 -1500H1000V640H-2000Z"/><path fill="#C9A48B" d="${[[60, 90], [420, 60], [470, 420], [830, 130], [820, 460], [60, 500], [-160, 200]].map(([x, y]) => `M${x} ${y}h52v18h-52zM${x + 60} ${y + 24}h38v18h-38z`).join('')}"/>
    ${windowAt(220)}${windowAt(740)}
    <g class="cloth"><path fill="#9C3A34" d="M440 24h84v330l-42 -34l-42 34z"/><path fill="#7F2C2B" d="M498 24h26v330l-26 -21z"/><path fill="#E6A23C" d="M430 14h104v14H430zM476 90q36 26 6 56t6 62t-6 56h-11q31 -28 3 -56t-6 -59t0 -59z"/></g>
    <path fill="#8F6A66" d="M470 560h24v108h-24z"/><path fill="#8F6A66" d="M410 566H554L568 548H396Z"/><path fill="#EFE3C6" d="M402 498h160v50h-160z"/><path fill="#C9B384" d="M388 490h20v66h-20zM556 490h20v66h-20z"/><circle cx="482" cy="523" r="17" fill="#9C3A34"/>
    <path fill="#A98E86" d="M1000 -1500H1840V640H1000Z"/><path fill="#977B74" d="M1000 420H1840V640H1000Z"/><path fill="#977B74" d="${[[1080, 80], [1300, 340], [1560, 60], [1660, 330], [1100, 350], [1390, 120]].map(([x, y]) => `M${x} ${y}h60v20h-60zM${x + 70} ${y + 26}h40v20h-40z`).join('')}"/>
    <circle cx="1420" cy="250" r="96" fill="#6E4F4C"/><circle cx="1420" cy="250" r="80" fill="#EFAE6C"/><path fill="#E58E5B" d="M1340 262q80 -20 160 0a80 80 0 0 1 -160 0Z"/><circle cx="1400" cy="246" r="22" fill="#FBE9BE"/><path fill="#B7677A" d="M1346 288q70 -34 148 0a80 80 0 0 1 -148 0Z"/><path fill="none" stroke="#6E4F4C" stroke-width="8" d="M1420 160V340M1330 250H1510"/>
    ${torch(1210)}${torch(1640)}
    <path fill="#7A4A3E" d="M1840 -1500H5000V640H1840Z"/><path fill="#6B4038" d="${Array.from({ length: 30 }, (_, i) => `M${1880 + ((i * 331) % 1560)} ${-180 + ((i * 197) % 800)}h58v20h-58z`).join('')}"/>
    <path fill="#4A3230" d="M1840 -1500h5000v1494h-5000z"/><path fill="#5C3F36" d="M1840 -20h5000v30h-5000zM2180 -900h26v900h-26zM2760 -900h26v900h-26zM3340 -900h26v900h-26z"/>
    ${[0, 1, 2].map((row) => `<path fill="#8A5A3A" d="M1912 ${JAR.y + 150 + row * JAR.gapY}h880v18h-880z"/><path fill="#6E4530" d="M1912 ${JAR.y + 162 + row * JAR.gapY}h880v6h-880z"/>`).join('')}<path fill="#6E4530" d="M1902 40h18v600h-18zM2784 40h18v600h-18z"/>${jars}
    <circle class="firelight" cx="3000" cy="520" r="330" fill="#F2A33C" opacity=".14"/>
    <path fill="#8F7A70" d="M2822 640V214H3178V640Z"/><path fill="#75625A" d="M3120 214h58v426h-58zM2822 214h356v14h-356z"/><path fill="#9E8A80" d="M2800 190h400v30h-400z"/><path fill="#2A1C1C" d="M2866 640V420Q2866 300 3000 300Q3134 300 3134 420V640Z"/>
    ${pan(2850, 26)}${pan(2920, 32)}${pan(3080, 30)}${pan(3150, 24)}
    <g class="flame"><path fill="#D2513A" d="M2900 640C2880 580 2934 566 2930 510C2972 536 2970 566 2984 574C2994 546 2986 520 3002 492C3040 530 3036 556 3044 576C3058 566 3056 540 3066 524C3098 566 3112 600 3098 640Z"/></g><g class="flame"><path fill="#F2A33C" d="M2932 640C2922 602 2952 592 2954 556C2980 580 2984 600 2998 606C3006 588 3002 570 3012 552C3040 584 3046 600 3050 612C3060 604 3060 592 3066 584C3078 604 3080 624 3074 640Z"/></g><path fill="#5C3F36" d="M2886 632h228v14h-228zM2900 620l190 24l-3 12l-190 -24z"/>
    <path fill="none" stroke="#1B1212" stroke-width="7" d="M3000 300V400M2934 440Q3000 366 3066 440"/><path fill="#2B2233" d="M2916 440H3084C3092 520 3060 566 3000 566C2940 566 2908 520 2916 440Z"/><path fill="#3A3350" d="M2926 452C2926 512 2950 548 2990 556C2956 536 2944 500 2946 452Z"/><path fill="#4A3F5E" d="M2904 428h192v18h-192z"/>
    <g class="bubbles">${[[2946, 424, 13], [2980, 418, 17], [3022, 420, 15], [3056, 425, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#E6A23C"/>`).join('')}</g><g class="steam" fill="#EFE3C6">${[2958, 3000, 3040].map((x) => `<circle cx="${x}" cy="392" r="16" opacity="0"/>`).join('')}</g>
    <path fill="#A56A2A" d="M3232 640V214C3232 130 3282 84 3330 84C3378 84 3428 130 3428 214V640Z"/><path fill="#E6A23C" d="M3232 640V214C3232 130 3282 84 3330 84C3352 84 3374 94 3392 112C3336 96 3262 130 3262 226V640Z"/><circle cx="3330" cy="82" r="20" fill="#E6A23C"/><circle cx="3330" cy="82" r="11" fill="#B8432F"/>
    <clipPath id="glass"><path d="M3252 624V218C3252 148 3294 106 3330 106C3366 106 3408 148 3408 218V624Z"/></clipPath>
    <g clip-path="url(#glass)"><path fill="#4B4A7A" d="M3240 90h180v550h-180z"/><path fill="#6E5A88" d="M3240 300q90 -24 180 0v340h-180z"/><path fill="#A0738F" d="M3240 440q90 -20 180 6v194h-180z"/>
      <g id="reflection" transform="translate(3612 176) scale(-.52 .52)"><g class="drake">${group('neck')}${group('head')}</g></g><path fill="#FFFFFF" opacity=".13" d="M3270 90h34L3250 330v-90zM3350 90h16L3252 560v-60z"/></g>
    <path fill="#7C5573" d="M-2000 640H1000V1600H-2000Z"/><path fill="#6E5550" d="M1000 640H1840V1600H1000Z"/><path fill="#5C4038" d="M1840 640H5000V1600H1840Z"/><path fill="#2B2233" opacity=".22" d="M-2000 640H5000v12H-2000zM-2000 712H5000v5H-2000z"/>
    <path fill="#9C3A34" d="M-2000 660H980V704H-2000Z"/><path fill="#E6A23C" d="M-2000 660H980v5H-2000zM-2000 699H980v5H-2000z"/>
    <g id="cat"><path fill="#2B2233" d="M2664 672C2660 640 2700 626 2736 632C2768 630 2788 650 2784 672Z"/><path fill="#2B2233" d="M2762 646l4 -22l14 10h12l14 -10l2 24q-6 24 -24 22q-20 0 -22 -24z"/><path fill="none" stroke="#EFE3C6" stroke-width="2.6" stroke-linecap="round" d="M2774 648q5 5 9 0M2790 648q5 5 9 0"/><path fill="none" stroke="#2B2233" stroke-width="11" stroke-linecap="round" d="M2670 668q-26 6 -34 -10"/></g>
    `,
  over: `<ellipse id="shade" cx="0" cy="${FLOOR + 4}" rx="44" ry="8" fill="#1B1212" opacity=".35"/>${traveller}${pillar(1000)}${pillar(1840)}`,
  props: `<button type="button" data-x="482" data-do="hall" ${at(370, 440, 226, 220)}><span class="sr-only">Raasta’s scroll: meet the heralds in the throne hall</span></button>
    ${skills.map((s, i) => { const [x, y] = jarAt(i), used = s.usedIn.map(nameOf); return `<button type="button" class="jar" data-x="${x + 76}" data-jar="${i}" ${at(x, y, JAR.w, JAR.h)}><span class="tag"><b>${esc(s.name)}</b> <span class="sr-only">used in</span> <small>${esc(used.join(', '))}</small></span></button>` }).join('')}
    <button type="button" data-x="2872" data-do="pot" ${at(2890, 330, 220, 250)}><span class="sr-only">Look in the pot</span></button>
    <button type="button" data-x="3190" data-do="mirror" ${at(3232, 70, 196, 566)}><span class="sr-only">Look in the mirror</span></button>`,

  enter({ stage, say, calm, play, go }) {
    const find = gsap.utils.selector(stage), view = stage.parentElement!, walk = room.walk!
    const [body, stride, shade, back, front] = ['#traveller', '#traveller .stride', '#shade', '.leg.back', '.leg.front'].map((s) => stage.querySelector(s)!)
    const drake = find('.drake'), eye = find('.drake .eye'), pupil = find('.drake .eye path:last-child')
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
      put(body, `translate(${x} ${FLOOR}) scale(${facing * 1.12} 1.12)`)
      put(stride, `translate(0 ${-Math.abs(Math.cos(clock)) * 6 * pace - Math.sin(clock) * (1 - pace)})`)
      put(front, `rotate(${swing} 0 -58)`)
      put(back, `rotate(${-swing} 0 -58)`)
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
        // it turns its head, opens its eye wide and meets your gaze
        gsap.timeline({ defaults: { duration: calm ? 0 : 0.35, ease: 'power2.out' } })
          .to(drake, { rotation: 9, svgOrigin: '420 300' }).to(eye, { scale: 1.35, svgOrigin: '584 243' }, '<').to(pupil, { scaleX: 1.9, svgOrigin: '585 242' }, '<')
          .to(eye, { scaleY: 0.1, duration: 0.08, delay: 1.3 }).to(eye, { scaleY: 1.35, duration: 0.12 })
          .to(drake, { rotation: 0, duration: 0.7, delay: 1.2 }).to(eye, { scale: 1 }, '<').to(pupil, { scaleX: 1 }, '<')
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
      gsap.to(find('.firelight'), { opacity: 0.2, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.17 }),
      gsap.to(find('.bubbles circle'), { scale: 0.55, transformOrigin: '50% 100%', duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.16 }),
      gsap.fromTo(find('.steam circle'), { y: 0, opacity: 0.34, scale: 0.6, transformOrigin: '50% 50%' }, { y: -190, opacity: 0, scale: 2, duration: 2.8, ease: 'power1.out', repeat: -1, stagger: 0.9 }),
      gsap.to(find('.cloth'), { skewX: 3, transformOrigin: '50% 0%', duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      gsap.to(find('#reflection'), { y: '+=7', duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 }), // breathing
      gsap.timeline({ repeat: -1, repeatDelay: 3.4 }).to(eye, { scaleY: 0.1, svgOrigin: '584 243', duration: 0.07 }).to(eye, { scaleY: 1, duration: 0.11 }), // blinking
      gsap.to(find('#cat'), { scaleY: 1.05, transformOrigin: '50% 100%', duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    ]
    return () => {
      gsap.ticker.remove(tick)
      idle.forEach((t) => t.kill())
      gsap.killTweensOf([...drake, ...eye, ...pupil])
      removeEventListener('keydown', key)
      removeEventListener('keyup', key)
      removeEventListener('blur', rest)
    }
  },
}
