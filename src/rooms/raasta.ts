import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { armOf, person } from './people.ts'

// The four formulas people quote for UET Lahore. Raasta's answer, its source and its badge are from Raasta's own data.
const shouts = ['30/70', '17/50/33', '25/45/30', '10/40/50']
const right = 1
const answer = [['Matric', 17, '#E6A23C'], ['HSSC', 50, '#7C5573'], ['Entry test', 33, '#9C3A34']] as const

const skins = ['#C98F6B', '#8D5A3C', '#E0AE86', '#B07A55'], xs = [120, 300, 700, 880]
const trumpet = (flag: string) => `
  <g class="arm">${armOf('#7C5573', '#C98F6B', [44, -112], [66, -132])}
    <path fill="#E6A23C" d="M50 -139L112 -146L132 -164V-120L112 -137L50 -128Z"/><path fill="#C07F24" d="M50 -133L112 -141L132 -120V-131L112 -137L50 -128Z"/>
    <path class="cloth" fill="${flag}" d="M66 -133L106 -138V-90L86 -102L66 -88Z"/>
  </g>`
const cap = (color: string) => `<path fill="${color}" d="M-28 -196C-26 -222 24 -226 29 -198L-28 -194Z"/><path fill="#E6A23C" d="M-29 -200L30 -204V-196L-29 -191Z"/><path fill="#EFE3C6" d="M16 -212C24 -232 40 -236 50 -230C40 -226 34 -216 26 -204Z"/>`
const heralds = xs.map((x, i) => person({
  x, y: 706, k: 1.06, flip: i > 1, id: `herald-${i}`, skin: skins[i], hairShape: (['short', 'long', 'bun', 'short'] as const)[i],
  top: ['#7C5573', '#9C3A34', '#3F5A5A', '#34406B'][i], shade: ['#6B4866', '#7F2C2B', '#334A4A', '#2A3456'][i],
  legs: '#3A3350', hat: cap(['#6B4866', '#7F2C2B', '#334A4A', '#2A3456'][i]), hold: trumpet(['#9C3A34', '#E6A23C', '#9C3A34', '#E6A23C'][i]).replaceAll('#C98F6B', skins[i]).replaceAll('#7C5573', ['#7C5573', '#9C3A34', '#3F5A5A', '#34406B'][i]),
})).join('')

const pane = (x: number) => `
  <path fill="#8F6A66" d="M${x - 92} 470V150C${x - 92} 70 ${x - 40} 20 ${x} -8C${x + 40} 20 ${x + 92} 70 ${x + 92} 150V470Z"/>
  <g clip-path="url(#pane-${x})"><path fill="#F3C98B" d="M${x - 80} -10h160v480h-160z"/><path fill="#EFAE6C" d="M${x - 80} 210q80 -30 160 0v260h-160z"/><path fill="#E58E5B" d="M${x - 80} 320q80 -20 160 6v144h-160z"/>
    ${x === 500 ? '<circle cx="500" cy="330" r="46" fill="#FBE9BE"/>' : ''}<path fill="#B7677A" d="M${x - 80} 400q70 -46 160 -8v78h-160z"/></g>
  <path fill="none" stroke="#8F6A66" stroke-width="9" d="M${x} 0V470M${x - 86} 180h172M${x - 86} 330h172"/>
  <path fill="#A97F72" d="M${x - 106} 466h212v18h-212z"/>
  <clipPath id="pane-${x}"><path d="M${x - 78} 466V154C${x - 78} 84 ${x - 34} 38 ${x} 14C${x + 34} 38 ${x + 78} 84 ${x + 78} 154V466Z"/></clipPath>`
const column = (x: number) => `<path fill="#E3C6AA" d="M${x - 26} -900h34v1420h-34z"/><path fill="#B98E80" d="M${x + 8} -900h18v1420h-18z"/><path fill="#E3C6AA" d="M${x - 38} 500h76v28h-76zM${x - 38} -26h76v22h-76z"/><path fill="#B98E80" d="M${x + 8} 500h30v28h-30zM${x + 8} -26h30v22h-30z"/>
  <g class="cloth"><path fill="#9C3A34" d="M${x - 30} 30h60v250l-30 -26l-30 26z"/><path fill="#7F2C2B" d="M${x + 12} 30h18v250l-18 -16z"/><path fill="#E6A23C" d="M${x - 34} 22h68v12h-68zM${x - 4} 80q26 18 4 40t4 44t-4 40h-8q22 -20 2 -40t-4 -42t0 -42z"/></g>`

export const room: Room = {
  next: { id: 'kitchen', label: 'Walk the castle' },
  where: 'Castle, throne hall',
  prompt: 'What is UET Lahore’s merit formula? Ask the four heralds, then ask Raasta.',
  ground: ['#D9B79A', '#6B4866'],
  scene: `
    <path fill="#D9B79A" d="M-2000 -1500h5000v2060h-5000z"/>
    <path fill="#C9A48B" d="${[[-420, 60], [40, 90], [210, 300], [604, 120], [780, 400], [-300, 380], [1090, 210], [1290, 60], [420, 505], [930, 512], [120, 515], [-120, -200], [250, -300], [640, -240], [1000, -360], [420, -480]].map(([x, y]) => `M${x} ${y}h52v18h-52zM${x + 60} ${y + 24}h38v18h-38z`).join('')}"/>
    ${[-160, 170, 500, 830, 1160].map(pane).join('')}${[-330, 5, 335, 665, 995, 1330].map(column).join('')}
    <path fill="#7C5573" d="M-2000 528h5000v900h-5000z"/><path fill="#6B4866" d="M-2000 528h5000v16h-5000zM-2000 640h5000v5h-5000zM-2000 724h5000v6h-5000z"/>
    <path fill="#9C3A34" d="M424 528H576L700 1100H300Z"/><path fill="#E6A23C" d="M424 528h10L320 1100h-20zM566 528h10L700 1100h-20z"/>
    <path class="glow" fill="#FFE39A" opacity=".16" d="M92 480h156L60 900H-220zM422 480h156L560 900H280zM752 480h156L1060 900H760z"/>
    <path fill="#4A3F5E" opacity=".35" d="${xs.map((x) => `M${x - 48} 708a48 9 0 1 0 96 0a48 9 0 1 0 -96 0Z`).join('')}M430 712a70 12 0 1 0 140 0a70 12 0 1 0 -140 0Z"/>
    ${heralds}
    <g id="stand"><path fill="#8F6A66" d="M488 560h24v140h-24z"/><path fill="#6E4D4C" d="M502 560h10v140h-10zM448 700h104l12 16H436z"/><path fill="#8F6A66" d="M432 566L568 566L580 548H420Z"/>
      <g id="scroll"><path fill="#EFE3C6" d="M424 498h152v50h-152z"/><path fill="#D9C69B" d="M424 530h152v18h-152z"/><path fill="#C9B384" d="M410 490h20v66h-20zM570 490h20v66h-20z"/><circle cx="500" cy="523" r="19" fill="#9C3A34"/><circle cx="500" cy="523" r="12" fill="#B8432F"/></g></g>`,
  props: `${xs.map((x, i) => `<button type="button" class="herald" data-herald="${i}" ${at(x - 82, 440, 164, 290)}><span class="sr-only">Ask herald ${i + 1}</span><b aria-hidden="true"></b></button>`).join('')}
    <button type="button" id="ask" class="button" ${at(385, 585, 230, 84)}>Ask Raasta</button>`,

  enter({ stage, say, calm, play }) {
    const heard = new Set<number>(), speed = calm ? 0 : 1
    const arms = stage.querySelectorAll('[id^=herald] .arm')
    const wave = calm ? null : gsap.to(stage.querySelectorAll('.cloth'), { skewX: 4, transformOrigin: '50% 0%', duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.23, from: 'random' } })
    const breathe = calm ? null : gsap.to(stage.querySelectorAll('[id^=herald] .body'), { y: -3, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.31 })
    gsap.set(arms, { svgOrigin: '22 -136', rotation: 46 })

    const shout = (i: number, all = false) => {
      heard.add(i)
      if (!stage.dataset.done && !all) play(`horn${i as 0 | 1 | 2 | 3}`)
      const label = stage.querySelector<HTMLElement>(`[data-herald="${i}"] b`)!
      label.textContent = shouts[i]
      gsap.timeline({ defaults: { duration: 0.3 * speed } })
        .to(arms[i], { rotation: 54, duration: 0.12 * speed, ease: 'power2.out' })
        .to(arms[i], { rotation: -34, ease: 'back.out(1.6)' })
        .fromTo(label, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'back.out(1.8)' }, '<0.08')
        .to(arms[i], { rotation: 46, delay: 1.1 * speed, duration: 0.5 * speed, ease: 'power2.inOut' })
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
    return () => { wave?.kill(); breathe?.kill(); gsap.killTweensOf(arms) }
  },
}
