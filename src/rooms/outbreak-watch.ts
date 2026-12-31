import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/outbreak-watch/places.json'

// OutBreak-Watch looks for 3 or more matching reports from nearby areas within 72 hours.
const NEEDED = 3
const huts = [[84, 640, 1.08], [238, 554, 0.92], [392, 650, 1.08], [566, 550, 0.9]] as const
const pictures = album('outbreak-watch', places), [fireX, fireY] = places['fire-at']

export const room: Room = {
  where: 'Stormy woods, the beacon hill',
  prompt: 'Each lantern is a home. Tap one to report the same illness there.',
  album: pictures,
  scene: `<g id="lit" opacity="0">${pictures.image('lit')}</g>${huts.map((_, i) => `<g class="alarm" id="alarm-${i}" opacity="0">${pictures.image(`alarm-${i}`)}</g>`).join('')}
    <g id="fire">${pictures.image('fire')}</g>
    <g id="rain" fill="none" stroke="#C4D8DA" stroke-width="2" stroke-linecap="round" opacity=".32">${[0, 1].map((n) => `<path d="${Array.from({ length: 90 }, (_, i) => `M${((i * 397 + n * 200) % 3200) - 1100} ${((i * 233 + n * 90) % 1500) - 700}l-11 48`).join('')}"/>`).join('')}</g>`,
  props: huts.map((_, i) => pictures.cut(`home-${i}`)).join('') + huts.map(([x, y, k], i) => `<button type="button" data-home="${i}" data-thing="#cut-home-${i}" ${at(x - 72 * k, y - 150 * k, 180 * k, 166 * k)}><span class="sr-only">Report from home ${i + 1}</span></button>`).join('')
    + `<button type="button" id="douse" class="button" hidden ${at(690, 640, 230, 78)}>Start again</button>`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage), reported = new Set<number>(), again = stage.querySelector<HTMLElement>('#douse')!
    gsap.set(find('#fire'), { scale: 0, svgOrigin: `${fireX} ${fireY + 8}` })
    const rain = calm ? null : gsap.fromTo(find('#rain'), { x: 90, y: -400 }, { x: 0, y: 0, duration: 0.42, ease: 'none', repeat: -1 })
    let burning: gsap.core.Timeline | null = null
    const report = (i: number) => {
      if (reported.has(i) || reported.size >= NEEDED) return
      reported.add(i)
      play(reported.size < NEEDED ? 'stone' : 'fire')
      gsap.to(find(`#alarm-${i}`), { opacity: 1, duration: calm ? 0 : 0.3 })
      if (reported.size < NEEDED) return say(`<p><b>${reported.size} of ${NEEDED} matching reports.</b> ${reported.size === 1 ? 'One case is not a pattern yet.' : 'One more nearby will light the beacon.'}</p>`)
      say('<p><b>3 matching reports from nearby areas within 72 hours.</b> The warning beacon is lit.</p>')
      again.hidden = false
      burning = gsap.timeline()
        .to(find('#fire'), { scale: 1, duration: calm ? 0 : 0.6, ease: 'back.out(1.8)' })
        .to(find('#lit'), { opacity: 1, duration: calm ? 0 : 0.6 }, '<0.1')
      if (!calm) burning.to(find('#fire'), { scaleY: 1.09, scaleX: 0.95, duration: 0.24, yoyo: true, repeat: -1, ease: 'sine.inOut' }).to(find('#lit'), { opacity: 0.82, duration: 0.31, yoyo: true, repeat: -1, ease: 'sine.inOut' }, '<')
    }
    stage.querySelectorAll<HTMLElement>('[data-home]').forEach((home, i) => home.addEventListener('click', () => report(i)))
    again.addEventListener('click', () => {
      burning?.kill()
      reported.clear()
      gsap.set(find('.alarm, #lit'), { opacity: 0 })
      gsap.set(find('#fire'), { scale: 0 })
      again.hidden = true
      say('')
      stage.querySelector<HTMLElement>('[data-home]')!.focus()
    })
    return () => { rain?.kill(); burning?.kill() }
  },
}
