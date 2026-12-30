import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'

// OutBreak-Watch looks for 3 or more matching reports from nearby areas within 72 hours.
const NEEDED = 3
const huts = [[84, 640, 1.08], [238, 554, 0.92], [392, 650, 1.08], [566, 550, 0.9]] as const
const hut = ([x, y, k]: readonly [number, number, number], i: number) => `<g transform="translate(${x} ${y}) scale(${k})">
  <path fill="#6B5547" d="M-54 -78h92v78h-92z"/><path fill="#52413A" d="M10 -78h28v78h-28z"/><path fill="#1B2A2A" d="M-70 -74L-8 -138L54 -74Z"/><path fill="#0F1B1C" d="M-8 -138L54 -74H12Z"/><path fill="#FFE39A" d="M-36 0V-34a14 14 0 0 1 28 0V0Z"/>
  <path fill="none" stroke="#52413A" stroke-width="7" stroke-linecap="round" d="M62 0V-104q0 -14 16 -14"/><path fill="#1B2A2A" d="M66 -104h28l-5 -11h-18zM68 -62h24v6h-24z"/><circle class="halo" id="halo-${i}" cx="80" cy="-83" r="46" fill="#D2513A" opacity="0"/><path class="flame" id="flame-${i}" fill="#FFE39A" d="M69 -104h22v42h-22z"/></g>`
const tree = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#1F3432" d="M-120 -250a60 60 0 0 1 60 -70a80 80 0 0 1 130 -10a62 62 0 0 1 56 84a50 50 0 0 1 -40 46H-80a46 46 0 0 1 -40 -50Z"/><path fill="#364543" d="M-26 0C-10 -60 -30 -110 -14 -170L-60 -214L-50 -224L-4 -192L2 -236H16L14 -188L62 -226L70 -214L22 -166C10 -110 24 -60 34 0Z"/><path fill="#2E4C47" d="M-84 -262a44 44 0 0 1 60 -44a50 50 0 0 1 60 40a30 30 0 0 1 -30 30H-60a26 26 0 0 1 -24 -26Z"/></g>`

export const room: Room = {
  where: 'Stormy woods, the beacon hill',
  prompt: 'Each lantern is a home. Tap one to report the same illness there.',
  ground: ['#2B3B43', '#1F2F30'],
  scene: `
    <path fill="#2B3B43" d="M-2000 -1500h5000v2300h-5000z"/><path fill="#33464D" d="M-2000 40Q-900 0 200 36T2000 20T3000 34V800H-2000Z"/><path fill="#3F5A5A" d="M-2000 220Q-900 180 200 216T2000 200T3000 214V800H-2000Z"/><path fill="#4F6864" d="M-2000 350Q-900 320 200 346T2000 334T3000 344V800H-2000Z"/>
    <path fill="#46605C" d="M-2000 470Q-1500 340 -1000 430T-100 400T700 430T1500 390T3000 430V800H-2000Z"/>
    <path fill="#2E4643" d="M-2000 540Q-1200 440 -400 500T600 470T1500 500T3000 470V900H-2000Z"/>
    ${tree(-120, 610, 1.3)}${tree(-330, 640, 1.5)}${tree(1130, 600, 1.35)}${tree(1330, 640, 1.5)}
    <path fill="#263D3A" d="M-2000 640Q-1000 520 -200 560T500 548T1100 560T3000 600V1500H-2000Z"/>
    <g id="rays" opacity="0"><path fill="#FFCF6B" opacity=".22" d="M800 214L-900 -260V-40ZM800 214L-900 520V760ZM800 214L2600 -220V20ZM800 214L2600 480V740ZM800 214L560 -1300H740ZM800 214L900 -1300H1080Z"/></g>
    <path fill="none" stroke="#52413A" stroke-width="17" d="M716 640L752 330M884 640L848 330"/><path fill="none" stroke="#6B5547" stroke-width="11" d="M726 560L866 470M874 560L734 470M738 456L858 372M862 456L742 372M724 574H876M738 462H862"/><path fill="none" stroke="#6B5547" stroke-width="8" d="M782 640V330M818 640V330${[356, 392, 428, 464, 500, 536, 572, 608].map((y) => `M782 ${y}H818`).join('')}"/>
    <path fill="#6B5547" d="M686 312h228v22h-228z"/><path fill="#52413A" d="M686 326h228v8h-228z"/><path fill="none" stroke="#52413A" stroke-width="10" d="M700 312V160M900 312V160M698 262H902"/>
    <path fill="#1B2A2A" d="M746 246H854L830 308H770Z"/><path fill="#4F5D5C" d="M734 232h132v15h-132z"/>
    <g id="fire"><path fill="#D2513A" d="M752 234C740 190 776 176 770 134C800 150 800 170 806 176C812 160 808 150 814 140C840 166 862 196 848 234Z"/><path fill="#F2A33C" d="M770 234C762 206 786 196 784 168C804 184 806 196 812 200C826 208 836 220 830 234Z"/><path fill="#FFE39A" d="M786 234C784 218 796 212 796 200C808 208 816 220 814 234Z"/></g>
    <path fill="#1B2A2A" d="M660 164L800 78L940 164Z"/><path fill="#0F1B1C" d="M800 78L940 164H838Z"/>
    <path fill="#1C2E2D" d="M-2000 660Q-1000 610 -200 640T500 646T1100 634T3000 660V1500H-2000Z"/>
    ${huts.map(hut).join('')}
    <g id="rain" fill="none" stroke="#B7CBCD" stroke-width="2.5" stroke-linecap="round" opacity=".4">${[0, 1].map((n) => `<path d="${Array.from({ length: 90 }, (_, i) => `M${((i * 397 + n * 200) % 3200) - 1100} ${((i * 233 + n * 90) % 1500) - 700}l-11 48`).join('')}"/>`).join('')}</g>`,
  props: huts.map(([x, y, k], i) => `<button type="button" data-home="${i}" ${at(x - 72 * k, y - 150 * k, 180 * k, 166 * k)}><span class="sr-only">Report from home ${i + 1}</span></button>`).join('')
    + `<button type="button" id="douse" class="button" hidden ${at(690, 640, 230, 78)}>Start again</button>`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage), reported = new Set<number>(), again = stage.querySelector<HTMLElement>('#douse')!
    gsap.set(find('#fire'), { scale: 0, transformOrigin: '50% 100%' })
    const rain = calm ? null : gsap.fromTo(find('#rain'), { x: 90, y: -400 }, { x: 0, y: 0, duration: 0.42, ease: 'none', repeat: -1 })
    let burning: gsap.core.Timeline | null = null
    const report = (i: number) => {
      if (reported.has(i) || reported.size >= NEEDED) return
      reported.add(i)
      play(reported.size < NEEDED ? 'stone' : 'fire')
      gsap.set(find(`#flame-${i}`), { attr: { fill: '#E2563C' } })
      gsap.to(find(`#halo-${i}`), { opacity: 0.38, duration: 0.3 })
      if (reported.size < NEEDED) return say(`<p><b>${reported.size} of ${NEEDED} matching reports.</b> ${reported.size === 1 ? 'One case is not a pattern yet.' : 'One more nearby will light the beacon.'}</p>`)
      say('<p><b>3 matching reports from nearby areas within 72 hours.</b> The warning beacon is lit.</p>')
      again.hidden = false
      burning = gsap.timeline()
        .to(find('#fire'), { scale: 1, duration: calm ? 0 : 0.6, ease: 'back.out(1.8)' })
        .to(find('#rays'), { opacity: 1, duration: calm ? 0 : 0.5 }, '<0.1')
      if (!calm) burning.to(find('#fire'), { scaleY: 1.09, scaleX: 0.95, duration: 0.24, yoyo: true, repeat: -1, ease: 'sine.inOut' }).to(find('#rays'), { rotation: 5, svgOrigin: '800 214', duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }, '<')
    }
    stage.querySelectorAll<HTMLElement>('[data-home]').forEach((home, i) => home.addEventListener('click', () => report(i)))
    again.addEventListener('click', () => {
      burning?.kill()
      reported.clear()
      gsap.set(find('.flame'), { attr: { fill: '#FFE39A' } })
      gsap.set(find('.halo, #rays'), { opacity: 0 })
      gsap.set(find('#fire'), { scale: 0 })
      again.hidden = true
      say('')
      stage.querySelector<HTMLElement>('[data-home]')!.focus()
    })
    return () => { rain?.kill(); burning?.kill() }
  },
}
