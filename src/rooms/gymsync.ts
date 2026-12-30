import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { armOf, person } from './people.ts'

// GymSync's front desk scans member IDs: an active member is checked in, a frozen one is refused.
const members = [
  { id: 5, active: true, x: 66, skin: '#C98F6B', hairShape: 'short', top: '#3E6E9E', shade: '#31597F', legs: '#4B4F5C' },
  { id: 6, active: false, x: 180, skin: '#8D5A3C', hairShape: 'scarf', hair: '#B8432F', top: '#8FB06C', shade: '#769757', legs: '#6B4628' },
  { id: 2, active: true, x: 294, skin: '#E0AE86', hairShape: 'bun', top: '#E6A23C', shade: '#C98A2E', legs: '#4A3F5E' },
] as const
const card = `<path fill="#F7EBCB" d="M46 -128h44v30h-44z"/><path fill="#B8432F" d="M46 -128h44v8h-44z"/><path fill="#94643A" d="M51 -114h13v11h-13zM69 -113h16v4h-16zM69 -106h12v4h-12z"/>`
const logs = (from: number, to: number) => {
  let wood = '', shade = ''
  for (let x = from; x < to; x += 46) { const y = 330 + ((x * 7) % 19); wood += `M${x} 580V${y}l20 -32l20 32V580z`; shade += `M${x + 24} 580V${y - 26}l16 26V580z` }
  return `<path fill="#B98350" d="${wood}"/><path fill="#94643A" d="${shade}"/><path fill="#6B4628" d="M${from} 430H${to}v13H${from}zM${from} 520H${to}v13H${from}z"/>`
}
const post = (x: number) => `<path fill="#B98350" d="M${x} 210h78v372h-78z"/><path fill="#94643A" d="M${x + 52} 210h26v372h-26zM${x} 300h78v7h-78zM${x} 440h78v7h-78z"/><path fill="#6B4628" d="M${x - 10} 196h98v18h-98z"/><path fill="#3E6E9E" d="M${x - 22} 200L${x + 39} 84L${x + 100} 200z"/><path fill="#31597F" d="M${x + 39} 84L${x + 100} 200H${x + 54}z"/>`
const door = (x: number, id: string) => `<g id="${id}"><path fill="#A8743F" d="M${x} 306h110v276h-110z"/><path fill="#8A5C30" d="M${x + 34} 306h5v276h-5zM${x + 71} 306h5v276h-5z"/><path fill="#6B4628" d="M${x} 346h110v16h-110zM${x} 512h110v16h-110z"/></g>`

export const room: Room = {
  where: 'Training grounds, the gate',
  prompt: 'The gatekeeper scans member IDs. Send someone to the gate.',
  ground: ['#9CCDE6', '#C9A653'],
  scene: `
    <path fill="#9CCDE6" d="M-2000 -1500h5000v2100h-5000z"/><path fill="#C3E1EA" d="M-2000 210Q-900 170 200 206T2000 190T3000 200V620H-2000Z"/><path fill="#EFF0DC" d="M-2000 330Q-900 300 200 326T2000 312T3000 320V620H-2000Z"/>
    <circle cx="150" cy="150" r="118" fill="#FFF3C4" opacity=".28"/><circle cx="150" cy="150" r="58" fill="#FFF3C4"/>
    <g class="cloth"><path fill="#FDFBF0" d="M330 176a24 24 0 0 1 30 -28a36 36 0 0 1 64 -8a28 28 0 0 1 46 20a16 16 0 0 1 2 30H344a14 14 0 0 1 -14 -14Z"/></g>
    <path fill="#9FC3CF" d="M-2000 470Q-1500 340 -1000 440T-200 420T300 430T900 400T1600 450T3000 420V620H-2000Z"/><path fill="#A9BE86" d="M-2000 520Q-1200 440 -400 500T600 480T1500 510T3000 480V620H-2000Z"/>
    ${logs(-1314, 610)}${logs(958, 2200)}
    <path fill="#EFDFAE" d="M680 306h220v276h-220z"/><path fill="#D3B160" d="M680 470Q790 440 900 470V582H680Z"/><path fill="#94643A" d="M716 520h52v8h-52zM728 528h6v34h-6zM752 528h6v34h-6zM824 500h8v64h-8zM810 516h36v7h-36z"/><circle cx="828" cy="492" r="12" fill="#F0D68C"/>
    ${door(680, 'door-l')}${door(790, 'door-r')}
    <path fill="#B98350" d="M668 262h244v44h-244z"/><path fill="#94643A" d="M668 292h244v14h-244z"/>
    <path fill="#F7EBCB" d="M700 172h180q10 0 10 10v66q0 10 -10 10h-180q-10 0 -10 -10v-66q0 -10 10 -10z"/><path fill="none" stroke="#4B4F5C" stroke-width="10" d="M744 215h92"/><path fill="#4B4F5C" d="M728 190h16v50h-16zM836 190h16v50h-16zM716 200h12v30h-12zM852 200h12v30h-12z"/>
    ${post(602)}${post(900)}
    <path fill="#DDBD6B" d="M-2000 572h5000v900h-5000z"/><path fill="#CBA855" d="M-2000 690Q-900 676 200 694T2000 684T3000 690V1500H-2000Z"/><path fill="#EEDFAF" d="M680 572H900C880 640 760 690 640 720C520 750 500 900 480 1200H-200C-100 860 120 740 330 690C520 650 660 620 680 572Z"/>
    ${members.map((m) => person({ ...m, y: 700, k: 1.02, id: `member-${m.id}`, hold: `<g class="arm">${armOf(m.top, m.skin, [40, -112], [58, -116])}${card}</g>` })).join('')}
    <path id="beam" fill="#8FE0C8" opacity="0" d="M500 556L432 586L432 616L500 590Z"/>
    <path fill="#97917F" d="M486 640h48l10 64h-68z"/><path fill="#B9B4A5" d="M492 596h36v50h-36z"/><path fill="#6B4628" d="M480 540h60v60h-60z"/><circle cx="502" cy="572" r="19" fill="#4B4F5C"/><circle cx="502" cy="572" r="12" fill="#C3E1EA"/><circle id="lamp" cx="526" cy="528" r="13" fill="#97917F"/>
    ${person({ x: 592, y: 700, k: 1.12, flip: true, id: 'keeper', skin: '#B07A55', hairShape: 'short', hair: '#5C4D4A', top: '#5C4D7A', shade: '#4A3D65', legs: '#3A3350', hold: `<g class="arm">${armOf('#5C4D7A', '#B07A55', [44, -106], [56, -92])}</g>`, hat: '<path fill="#4B4F5C" d="M-29 -194C-28 -224 26 -226 29 -194Z"/><path fill="#E6A23C" d="M-33 -198h66v9h-66z"/>' })}`,
  props: members.map((m) => `<button type="button" data-member="${m.id}" ${at(m.x - 62, 452, 124, 268)}><b>ID ${m.id}</b><span class="sr-only">: send this member to the gate</span></button>`).join(''),

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage), t = calm ? 0.01 : 1
    let busy = false
    const idle = calm ? null : gsap.to(find('.cloth'), { x: 60, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1 })

    const scan = async (member: (typeof members)[number]) => {
      if (busy) return
      busy = true
      const body = find(`#member-${member.id} .body`), steps = calm ? null : gsap.to(body, { y: -7, duration: 0.13, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      const walk = (x: number, duration: number) => gsap.to(body, { x: x - member.x, duration: duration * t, ease: 'none' })
      say(`<p>Scanning ID ${member.id}…</p>`)
      await walk(408, (408 - member.x) / 420)
      steps?.pause(0)
      gsap.set(body, { y: 0 })
      await gsap.fromTo(find('#beam'), { opacity: 0.85 }, { opacity: 0, duration: 0.22 * t, repeat: calm ? 0 : 2 })
      play(member.active ? 'yes' : 'no')
      gsap.set(find('#lamp'), { attr: { fill: member.active ? '#3E9E7A' : '#C43E2C' } })
      if (member.active) {
        say(`<p><b>ID ${member.id}: active.</b> Checked in, and the gate opens.</p>`)
        gsap.to(find('#door-l'), { scaleX: 0.16, transformOrigin: '0% 50%', duration: 0.45 * t, ease: 'power2.inOut' })
        await gsap.to(find('#door-r'), { scaleX: 0.16, transformOrigin: '100% 50%', duration: 0.45 * t, ease: 'power2.inOut' })
        steps?.play()
        await gsap.to(body, { x: 790 - member.x, y: -128, scale: 0.72, duration: 0.95 * t, ease: 'none', overwrite: 'auto' })
        await gsap.to(body, { autoAlpha: 0, duration: 0.2 * t })
        await gsap.to(find('#door-l, #door-r'), { scaleX: 1, duration: 0.4 * t, ease: 'power2.inOut' })
        gsap.set(body, { x: -160, y: 0, scale: 1 })
        await gsap.to(body, { x: 0, autoAlpha: 1, duration: 0.5 * t })
      } else {
        say(`<p><b>ID ${member.id}: membership frozen.</b> The gate stays shut.</p>`)
        gsap.fromTo(find('#keeper .arm'), { rotation: 0, svgOrigin: '22 -136' }, { rotation: -62, duration: 0.25 * t, yoyo: true, repeat: 1, repeatDelay: 0.7 * t, ease: 'power2.out' })
        await gsap.fromTo(body, { rotation: -3, transformOrigin: '50% 100%' }, { rotation: 3, duration: 0.09 * t, yoyo: true, repeat: 5 })
        gsap.set(body, { rotation: 0 })
        steps?.play()
        await walk(member.x, 0.8)
      }
      steps?.kill()
      gsap.set(body, { clearProps: 'transform' })
      gsap.set(find('#lamp'), { attr: { fill: '#97917F' } })
      busy = false
    }
    for (const member of members) stage.querySelector(`[data-member="${member.id}"]`)!.addEventListener('click', () => scan(member))
    return () => { idle?.kill(); gsap.killTweensOf(find('.body, #beam, #door-l, #door-r, .arm')) }
  },
}
