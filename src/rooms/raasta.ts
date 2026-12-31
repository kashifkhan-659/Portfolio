import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/raasta/places.json'

// The four formulas people quote for UET Lahore. Raasta's answer, its source and its badge are from Raasta's own data.
const shouts = ['30/70', '17/50/33', '25/45/30', '10/40/50']
const right = 1
const answer = [['Matric', 17, '#E6A23C'], ['HSSC', 50, '#7C5573'], ['Entry test', 33, '#9C3A34']] as const

const pictures = album('raasta', places), xs = [120, 300, 700, 880]
const shadow = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.17}" fill="#2B1C30" opacity=".34"/>`
const heralds = xs.map((x, i) => `${shadow(x, 706, 52)}<g id="herald-${i}"><g class="body">${pictures.image(`body-${i}`)}<g class="arm">${pictures.image(`arm-${i}`)}</g></g></g>`).join('')

export const room: Room = {
  next: { id: 'kitchen', label: 'Walk the castle' },
  where: 'Castle, throne hall',
  prompt: 'What is UET Lahore’s merit formula? Ask the four heralds, then ask Raasta.',
  album: pictures,
  scene: `${heralds}<g id="scroll">${pictures.image('scroll')}</g>`,
  props: `${xs.map((x, i) => `<button type="button" class="herald" data-herald="${i}" data-thing="#herald-${i} .body" ${at(x - 82, 440, 164, 290)}><span class="sr-only">Ask herald ${i + 1}</span><b aria-hidden="true"></b></button>`).join('')}
    <button type="button" id="ask" class="button" ${at(385, 585, 230, 84)}>Ask Raasta</button>`,

  enter({ stage, say, calm, play }) {
    const heard = new Set<number>(), speed = calm ? 0 : 1
    const arms = [...stage.querySelectorAll('[id^=herald] .arm')], way = (i: number) => (i < 2 ? 1 : -1) // the two on the right are mirrored
    const breathe = calm ? null : gsap.to(stage.querySelectorAll('[id^=herald] .body'), { y: -3, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.31 })
    arms.forEach((arm, i) => gsap.set(arm, { svgOrigin: pictures.spot(`shoulder-${i}`), rotation: 46 * way(i) }))

    const shout = (i: number, all = false) => {
      heard.add(i)
      if (!stage.dataset.done && !all) play(`horn${i as 0 | 1 | 2 | 3}`)
      const label = stage.querySelector<HTMLElement>(`[data-herald="${i}"] b`)!
      label.textContent = shouts[i]
      gsap.timeline({ defaults: { duration: 0.3 * speed } })
        .to(arms[i], { rotation: 54 * way(i), duration: 0.12 * speed, ease: 'power2.out' })
        .to(arms[i], { rotation: -34 * way(i), ease: 'back.out(1.6)' })
        .fromTo(label, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'back.out(1.8)' }, '<0.08')
        .to(arms[i], { rotation: 46 * way(i), delay: 1.1 * speed, duration: 0.5 * speed, ease: 'power2.inOut' })
      if (stage.dataset.done) return
      say(heard.size < 4 ? `<p>“It is <b>${shouts[i]}</b>!”</p>` : '<p>Four heralds, four different answers. Now ask Raasta.</p>')
    }
    stage.querySelectorAll<HTMLElement>('.herald').forEach((herald, i) => herald.addEventListener('click', () => shout(i)))

    stage.querySelector('#ask')!.addEventListener('click', () => {
      shouts.forEach((_, i) => { if (!heard.has(i)) shout(i, true) })
      play('yes')
      stage.dataset.done = 'true'
      gsap.to(stage.querySelectorAll('#scroll'), { y: -30, autoAlpha: 0, duration: 0.35 * speed, ease: 'power2.in' })
      stage.querySelectorAll('.herald').forEach((herald, i) => herald.classList.add(i === right ? 'right' : 'wrong'))
      say(`<div class="formula" role="img" aria-label="${answer.map(([name, share]) => `${name} ${share}%`).join(', ')}">${answer.map(([name, share, color]) => `<span style="flex:${share};background:${color}">${name}<b>${share}%</b></span>`).join('')}</div>
        <p><span class="badge">Reported</span> Source: the Fall 2026 prospectus, as quoted by two sources. Not yet confirmed on the official page.</p>
        <p class="demo">Listed in Raasta on 28 November 2026. Check UET’s admission portal before you apply.</p>`)
      if (!calm) gsap.from('.formula span', { scaleX: 0, transformOrigin: '0 50%', duration: 0.45, ease: 'power3.out', stagger: 0.12 })
    })
    return () => { breathe?.kill(); gsap.killTweensOf(arms) }
  },
}
