import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/gymsync/places.json'

// GymSync's front desk scans member IDs: an active member is checked in, a frozen one is refused.
const members = [{ id: 5, active: true, x: 66 }, { id: 6, active: false, x: 180 }, { id: 2, active: true, x: 294 }] as const
const pictures = album('gymsync', places), [lampX, lampY] = places.lamp, [eyeX, eyeY] = places.lens
const shadow = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.17}" fill="#5B4216" opacity=".32"/>`

export const room: Room = {
  where: 'Training grounds, the gate',
  prompt: 'The gatekeeper scans member IDs. Send someone to the gate.',
  album: pictures,
  scene: `<g id="door-l">${pictures.image('door-l')}</g><g id="door-r">${pictures.image('door-r')}</g>
    ${members.map((m) => `<g id="member-${m.id}"><g class="body">${shadow(m.x, 701, 50)}${pictures.image(`member-${m.id}`)}</g></g>`).join('')}
    <path id="beam" fill="#8FE0C8" opacity="0" d="M${eyeX} ${eyeY - 8}L${eyeX - 78} ${eyeY + 14}v34L${eyeX} ${eyeY + 8}Z"/>
    <circle id="lamp-glow" cx="${lampX}" cy="${lampY}" r="44" fill="#97917F" opacity="0"/><path fill="#59606E" d="M${lampX - 12} ${lampY + 9}h24v5h-24z"/><circle id="lamp" cx="${lampX}" cy="${lampY}" r="11" fill="#97917F"/><circle cx="${lampX - 3.5}" cy="${lampY - 4}" r="3" fill="#FFFFFF" opacity=".6"/>
    <g id="keeper"><g class="body">${shadow(614, 701, 54)}${pictures.image('keeper')}<g class="arm">${pictures.image('keeper-arm')}</g></g></g>`,
  props: members.map((m) => `<button type="button" data-member="${m.id}" data-thing="#member-${m.id} image" ${at(m.x - 62, 452, 124, 268)}><b>ID ${m.id}</b><span class="sr-only">: send this member to the gate</span></button>`).join(''),

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage), t = calm ? 0.01 : 1
    let busy = false
    const idle = calm ? null : gsap.to(find('#keeper .body'), { scaleY: 1.008, transformOrigin: '50% 100%', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })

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
      gsap.set(find('#lamp, #lamp-glow'), { attr: { fill: member.active ? '#3ED09A' : '#F0452E' } })
      gsap.set(find('#lamp-glow'), { opacity: 0.32 })
      if (member.active) {
        say(`<p><b>ID ${member.id}: active.</b> Checked in, and the gate opens.</p>`)
        gsap.to(find('#door-l'), { scaleX: 0.16, transformOrigin: '0% 50%', duration: 0.45 * t, ease: 'power2.inOut' })
        await gsap.to(find('#door-r'), { scaleX: 0.16, transformOrigin: '100% 50%', duration: 0.45 * t, ease: 'power2.inOut' })
        steps?.play()
        await gsap.to(body, { x: 790 - member.x, y: -74, scale: 0.77, transformOrigin: '50% 100%', duration: 0.95 * t, ease: 'none', overwrite: 'auto' })
        await gsap.to(body, { autoAlpha: 0, duration: 0.2 * t })
        await gsap.to(find('#door-l, #door-r'), { scaleX: 1, duration: 0.4 * t, ease: 'power2.inOut' })
        gsap.set(body, { x: -160, y: 0, scale: 1 })
        await gsap.to(body, { x: 0, autoAlpha: 1, duration: 0.5 * t })
      } else {
        say(`<p><b>ID ${member.id}: membership frozen.</b> The gate stays shut.</p>`)
        gsap.fromTo(find('#keeper .arm'), { rotation: 0, svgOrigin: pictures.spot('shoulder') }, { rotation: 62, duration: 0.25 * t, yoyo: true, repeat: 1, repeatDelay: 0.7 * t, ease: 'power2.out' })
        await gsap.fromTo(body, { rotation: -3, transformOrigin: '50% 100%' }, { rotation: 3, duration: 0.09 * t, yoyo: true, repeat: 5 })
        gsap.set(body, { rotation: 0 })
        steps?.play()
        await walk(member.x, 0.8)
      }
      steps?.kill()
      gsap.set(body, { clearProps: 'transform' })
      gsap.set(find('#lamp'), { attr: { fill: '#97917F' } })
      gsap.set(find('#lamp-glow'), { opacity: 0 })
      busy = false
    }
    for (const member of members) stage.querySelector(`[data-member="${member.id}"]`)!.addEventListener('click', () => scan(member))
    return () => { idle?.kill(); gsap.killTweensOf(find('.body, #beam, #door-l, #door-r, .arm')) }
  },
}
