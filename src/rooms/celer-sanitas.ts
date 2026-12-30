import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { armOf, person } from './people.ts'

// Celer Sanitas asks before the visit, then gives the doctor a short summary with 2 to 3 flagged items to check in person.
const zones = {
  head: { name: 'Head', path: 'M382 176a50 54 0 1 0 100 0a50 54 0 1 0 -100 0Z', box: [366, 104, 132, 134], flags: ['Headache for three days', 'Worse in bright light'] },
  chest: { name: 'Chest', path: 'M356 266Q432 238 508 266L500 356H364Z', box: [364, 239, 136, 127], flags: ['Tightness on the stairs', 'Began this morning', 'A parent had heart trouble'] },
  stomach: { name: 'Stomach', path: 'M364 360H500L494 452H370Z', box: [364, 366, 136, 127], flags: ['Pain after meals', 'Little appetite for two days'] },
  arm: { name: 'Arm', path: 'M512 268Q542 282 550 334L572 470L538 478L508 366ZM352 268Q322 282 314 334L292 470L326 478L356 366Z', box: [501, 262, 128, 224], flags: ['Fell on the elbow', 'Swollen since yesterday'] },
  leg: { name: 'Leg', path: 'M370 456H494L502 660H450L432 500L414 660H362Z', box: [352, 493, 160, 176], flags: ['Knee hurts on stairs', 'Old injury on the same side', 'Stiff in the morning'] },
} as const
// The figure is drawn a little smaller than its zones are measured, so the head stays clear on short phones.
const K = 0.9, FOOT = [432, 662] as const
const onMap = ([x, y, w, h]: readonly [number, number, number, number]) => at(FOOT[0] + (x - FOOT[0]) * K, FOOT[1] + (y - FOOT[1]) * K, w * K, h * K)
const archway = (x: number) => `<path fill="#D8CDBE" d="M${x - 118} 560V170C${x - 118} 70 ${x - 60} 10 ${x} -20C${x + 60} 10 ${x + 118} 70 ${x + 118} 170V560Z"/><path fill="#CDE5DC" d="M${x - 98} 560V176C${x - 98} 90 ${x - 48} 40 ${x} 12C${x + 48} 40 ${x + 98} 90 ${x + 98} 176V560Z"/><path fill="#F5D3CA" d="M${x - 98} 360Q${x} 330 ${x + 98} 356V560H${x - 98}Z"/><path fill="#93BDB4" d="M${x - 98} 470Q${x} 420 ${x + 98} 462V560H${x - 98}Z"/>`
const lantern = (x: number, y: number) => `<path fill="none" stroke="#8A6660" stroke-width="4" d="M${x} -900V${y}"/><path fill="#5B9A92" d="M${x - 24} ${y + 8}L${x} ${y - 14}L${x + 24} ${y + 8}Z"/><path fill="#FFE9B8" d="M${x - 18} ${y + 8}h36v44h-36z"/><path fill="#5B9A92" d="M${x - 24} ${y + 52}h48v8h-48z"/>`
const bough = (x: number, y: number, flip: number) => `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path fill="none" stroke="#8A6660" stroke-width="13" stroke-linecap="round" d="M-200 -70C-90 -60 20 -30 110 36M-40 -46C10 -80 60 -84 100 -74"/><path fill="#F2BDB6" d="M60 40a34 34 0 0 1 20 -52a38 38 0 0 1 66 8a32 32 0 0 1 6 58a40 40 0 0 1 -62 14a32 32 0 0 1 -30 -28ZM54 -66a28 28 0 0 1 28 -36a34 34 0 0 1 58 6a26 26 0 0 1 -4 44a36 36 0 0 1 -52 8a26 26 0 0 1 -30 -22ZM-90 -40a26 26 0 0 1 24 -38a30 30 0 0 1 48 10a24 24 0 0 1 -8 38a34 34 0 0 1 -44 4a22 22 0 0 1 -20 -14Z"/><path fill="#E09F9C" d="M92 48a26 24 0 0 0 44 -4a28 28 0 0 1 -44 4ZM84 -44a22 20 0 0 0 40 -2a24 24 0 0 1 -40 2Z"/></g>`

export const room: Room = {
  where: 'Healers’ sanctuary',
  prompt: 'Tap where it hurts on the body map.',
  ground: ['#F4EADB', '#6FA199'],
  scene: `
    <path fill="#F4EADB" d="M-2000 -1500h5000v2120h-5000z"/>
    ${[-440, -140, 160, 700, 1000, 1300, 1600].map(archway).join('')}
    <path fill="#E8B7A9" d="M-2000 -64h5000v16h-5000z"/><path fill="#D8CDBE" d="M-2000 556h5000v18h-5000z"/>
    <path fill="#8FBDB2" d="M-2000 574h5000v900h-5000z"/><path fill="#7BABA0" d="M-2000 652h5000v6h-5000zM-2000 734h5000v7h-5000zM-300 574h6L-700 1300h-14zM240 574h5L180 1300h-14zM760 574h5L840 1300h-14zM1290 574h6L1720 1300h-14z"/>
    ${lantern(70, 96)}${lantern(842, 70)}${lantern(-240, 60)}${lantern(1220, 90)}
    <g class="bough">${bough(-20, 40, 1)}</g><g class="bough">${bough(1060, 10, -1)}</g>
    <path fill="none" stroke="#8A6660" stroke-width="15" stroke-linecap="round" d="M300 690L250 744M562 690L614 744M432 700V744"/>
    <path fill="#8A6660" d="M236 78h392v628h-392z"/><path fill="#FBF4E4" d="M252 94h360v596h-360z"/><path fill="#EADFC6" d="M252 672h360v18h-360zM594 94h18v596h-18z"/>
    <g transform="translate(${FOOT[0] * (1 - K)} ${FOOT[1] * (1 - K)}) scale(${K})">
    <path fill="#EBC4B4" d="${Object.values(zones).map((z) => z.path).join('')}"/><path fill="#EBC4B4" d="M412 214h40v46h-40z"/>
    ${Object.entries(zones).map(([id, z]) => `<path id="zone-${id}" fill="#C95F4F" opacity="0" d="${z.path}"/>`).join('')}
    <path fill="none" stroke="#D9A899" stroke-width="4" stroke-linecap="round" d="M418 190Q432 199 446 190M414 168h3M447 168h3M432 280V350M382 404Q432 414 482 404"/>
    </g>
    <path id="note" fill="#F7EBCB" opacity="0" d="M404 380h56v70h-56z"/>
    ${person({ x: 820, y: 716, k: 1.5, flip: true, id: 'doctor', skin: '#B07A55', hairShape: 'scarf', hair: '#5B9A92', top: '#FBF4E4', shade: '#DDD2BE', trim: '#5B9A92', legs: '#5B6E72', hold: `<g class="arm">${armOf('#EFE5D2', '#B07A55', [40, -104], [30, -84])}<path fill="#8A6660" d="M8 -128h50v64h-50z"/><path fill="#FFFFFF" d="M13 -121h40v52h-40z"/><path fill="#93BDB4" d="M19 -112h28v4h-28zM19 -103h22v4h-22zM19 -94h26v4h-26z"/></g>` })}`,
  props: Object.entries(zones).map(([id, { name, box }]) => `<button type="button" data-zone="${id}" ${onMap(box)}><span class="sr-only">${name}</span></button>`).join('')
    + `<button type="button" data-zone="arm" tabindex="-1" aria-hidden="true" ${onMap([235, 262, 128, 224])}></button>`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage)
    const sway = calm ? null : gsap.to(find('.bough'), { rotation: 1.6, svgOrigin: '500 -300', duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.7 })
    const choose = (id: keyof typeof zones) => {
      const zone = zones[id]
      play('paper')
      gsap.killTweensOf(find('[id^=zone-], #note'))
      gsap.set(find('[id^=zone-]'), { opacity: 0 })
      gsap.fromTo(find(`#zone-${id}`), { opacity: calm ? 0.8 : 0.2 }, { opacity: 0.8, duration: 0.3, ease: 'power2.out' })
      stage.querySelectorAll('[data-zone]').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.zone === id)))
      say(`<p><b>For the doctor.</b> Where: ${zone.name.toLowerCase()}. Check in person:</p><ul class="flags">${zone.flags.map((f) => `<li>${f}</li>`).join('')}</ul><p class="demo">Celer Sanitas does not diagnose. That is the doctor’s job.</p>`)
      if (calm) return
      const { x, y, width, height } = (stage.querySelector(`#zone-${id}`) as SVGGraphicsElement).getBBox()
      gsap.timeline().fromTo(find('#note'), { x: x + width / 2 - 432, y: y + height / 2 - 415, scale: 0.3, opacity: 1, transformOrigin: '50% 50%' }, { x: 340, y: 130, scale: 0.8, duration: 0.7, ease: 'power2.inOut' }).to(find('#note'), { opacity: 0, duration: 0.15 })
        .fromTo(find('#doctor .body'), { y: 0 }, { y: -8, duration: 0.14, yoyo: true, repeat: 1 }, '<')
    }
    stage.querySelectorAll<HTMLElement>('[data-zone]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.zone as keyof typeof zones)))
    return () => { sway?.kill(); gsap.killTweensOf(find('#note, [id^=zone-], .body')) }
  },
}
