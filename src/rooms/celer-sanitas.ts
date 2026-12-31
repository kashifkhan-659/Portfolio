import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/celer-sanitas/places.json'

// Celer Sanitas asks before the visit, then gives the doctor a short summary with 2 to 3 flagged items to check in person.
const zones = {
  head: { name: 'Head', box: [366, 104, 132, 134], flags: ['Headache for three days', 'Worse in bright light'] },
  chest: { name: 'Chest', box: [364, 239, 136, 127], flags: ['Tightness on the stairs', 'Began this morning', 'A parent had heart trouble'] },
  stomach: { name: 'Stomach', box: [364, 366, 136, 127], flags: ['Pain after meals', 'Little appetite for two days'] },
  arm: { name: 'Arm', box: [501, 262, 128, 224], flags: ['Fell on the elbow', 'Swollen since yesterday'] },
  leg: { name: 'Leg', box: [352, 493, 160, 176], flags: ['Knee hurts on stairs', 'Old injury on the same side', 'Stiff in the morning'] },
} as const
// The figure stands a little smaller than its zones are measured, so the head stays clear on short phones.
const K = 0.9, FOOT = [432, 662] as const
const onMap = ([x, y, w, h]: readonly [number, number, number, number]) => at(FOOT[0] + (x - FOOT[0]) * K, FOOT[1] + (y - FOOT[1]) * K, w * K, h * K)
const pictures = album('celer-sanitas', places)

export const room: Room = {
  where: 'Healers’ sanctuary',
  prompt: 'Tap where it hurts on the body map.',
  album: pictures,
  scene: `${Object.keys(zones).map((id) => `<g id="zone-${id}" opacity="0">${pictures.image(`zone-${id}`)}</g>`).join('')}
    <g id="note" opacity="0"><path fill="#C9B384" d="M407 384h56v70h-56z"/><path fill="#FBF4E4" d="M404 380h56v70h-56z"/><path fill="#8DB9B0" d="M412 392h38v5h-38zM412 406h30v5h-30zM412 420h36v5h-36zM412 434h22v5h-22z"/></g>
    <ellipse cx="820" cy="707" rx="84" ry="13" fill="#23403C" opacity=".32"/><g id="doctor"><g class="body">${pictures.image('doctor')}</g></g>`,
  props: Object.keys(zones).map((id) => pictures.cut(id)).join('') + Object.entries(zones).map(([id, { name, box }]) => `<button type="button" data-zone="${id}" data-thing="#cut-${id}" ${onMap(box)}><span class="sr-only">${name}</span></button>`).join('')
    + `<button type="button" data-zone="arm" data-thing="#cut-arm" tabindex="-1" aria-hidden="true" ${onMap([235, 262, 128, 224])}></button>`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage)
    const breathe = calm ? null : gsap.to(find('#doctor'), { scaleY: 1.007, transformOrigin: '50% 100%', duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    const choose = (id: keyof typeof zones) => {
      const zone = zones[id]
      play('paper')
      gsap.killTweensOf(find('[id^=zone-], #note'))
      gsap.set(find('[id^=zone-]'), { opacity: 0 })
      gsap.fromTo(find(`#zone-${id}`), { opacity: calm ? 1 : 0.2 }, { opacity: 1, duration: 0.3, ease: 'power2.out' })
      stage.querySelectorAll('[data-zone]').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.zone === id)))
      say(`<p><b>For the doctor.</b> Where: ${zone.name.toLowerCase()}. Check in person:</p><ul class="flags">${zone.flags.map((f) => `<li>${f}</li>`).join('')}</ul><p class="demo">Celer Sanitas does not diagnose. That is the doctor’s job.</p>`)
      if (calm) return
      const { x, y, width, height } = (stage.querySelector(`#zone-${id}`) as SVGGraphicsElement).getBBox()
      gsap.timeline().fromTo(find('#note'), { x: x + width / 2 - 432, y: y + height / 2 - 415, scale: 0.3, opacity: 1, transformOrigin: '50% 50%' }, { x: 340, y: 130, scale: 0.8, duration: 0.7, ease: 'power2.inOut' }).to(find('#note'), { opacity: 0, duration: 0.15 })
        .fromTo(find('#doctor .body'), { y: 0 }, { y: -8, duration: 0.14, yoyo: true, repeat: 1 }, '<')
    }
    stage.querySelectorAll<HTMLElement>('[data-zone]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.zone as keyof typeof zones)))
    return () => { breathe?.kill(); gsap.killTweensOf(find('#note, [id^=zone-], .body')) }
  },
}
