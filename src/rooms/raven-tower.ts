import gsap from 'gsap'
import { contact, owner } from '../data/portfolio.ts'
import { copiesEmail } from '../ui/copy-email.ts'
import { contactRow, esc } from '../ui/plain-list.ts'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/raven-tower/places.json'

// No backend: the first scroll copies the email address like the button beside it, the others are plain links. The raven's
// flight never delays them.
const AWAY = ' target="_blank" rel="noopener"'
const scrolls = [
  { id: 'email', label: 'Email<span class="sr-only">: copy the address</span>', href: '', x: 176 },
  { id: 'github', label: 'GitHub', href: contact.github, x: 500 },
  { id: 'linkedin', label: 'LinkedIn', href: contact.linkedin, x: 824 },
]
const pictures = album('raven-tower', places)
const raven = (id: string, i: number) => `<g id="raven-${id}"><g><ellipse cx="${scrolls[i].x}" cy="538" rx="62" ry="9" fill="#0B1027" opacity=".4" class="under"/>${pictures.image(`raven-${i}`)}<g class="wing">${pictures.image(`wing-${i}`)}</g></g></g>`

export const room: Room = {
  where: 'Raven tower',
  prompt: 'Pick a scroll. A raven will carry your choice away.',
  album: pictures,
  scene: scrolls.map(({ id }, i) => raven(id, i)).join(''),
  props: scrolls.map(({ id, label, href, x }) => { const more = `class="missive" data-scroll="${id}" data-thing="[data-scroll=${id}] img" ${at(x - 140, 534, 280, 158)}`, inside = `<img src="${pictures.url('letter')}" alt=""><span>${label}</span>`; return href ? `<a ${more} href="${esc(href)}"${AWAY}>${inside}</a>` : `<button type="button" ${more}>${inside}</button>` }).join(''),
  about: `
    <h2 tabindex="-1">Get in touch</h2>
    <p>${esc(owner.name)}</p><p class="quiet">${esc(owner.education)}</p>
    <p class="quiet">No form to fill in: copy the email address, or open GitHub or LinkedIn.</p>`,
  links: contactRow('button', AWAY),

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage)
    const bob = calm ? null : gsap.to(find('[id^=raven-] > g'), { scaleY: 1.025, transformOrigin: '50% 100%', duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.4 })
    stage.querySelectorAll<HTMLElement>('.missive').forEach((scroll) => scroll.addEventListener('click', () => {
      const id = scroll.dataset.scroll!, bird = find(`#raven-${id}`)
      play('caw')
      say(`<p>The raven leaves with your choice: <b>${id === 'email' ? 'Email' : scroll.textContent}</b>.</p>`)
      if (calm) return
      gsap.killTweensOf(bird)
      gsap.killTweensOf(find(`#raven-${id} .wing`))
      gsap.fromTo(find(`#raven-${id} .wing`), { scaleY: 1, svgOrigin: pictures.spot(`wing-at-${scrolls.findIndex((q) => q.id === id)}`) }, { scaleY: -1.5, duration: 0.13, yoyo: true, repeat: 17, ease: 'sine.inOut' })
      gsap.to(find(`#raven-${id} .under`), { opacity: 0, duration: 0.2 })
      gsap.to(find(`#raven-${id} .under`), { opacity: 0.4, delay: 3.4, duration: 0.3 })
      gsap.timeline().to(bird, { y: 12, duration: 0.14 }).to(bird, { x: id === 'linkedin' ? -760 : 620, y: -640, scale: 0.35, transformOrigin: '50% 50%', duration: 1.8, ease: 'power1.in' })
        .set(bird, { x: 0, y: -60, scale: 1, autoAlpha: 0 }).to(bird, { y: 0, autoAlpha: 1, delay: 1.2, duration: 0.5, ease: 'power2.out' })
    }))
    const sheet = stage.closest('.room')!, copy = sheet.querySelector<HTMLElement>('.copy-email')!
    copiesEmail(copy, sheet.querySelector('.copy-note')!)
    stage.querySelector('[data-scroll=email]')!.addEventListener('click', () => copy.click())
    return () => { bob?.kill(); gsap.killTweensOf(find('[id^=raven-], .wing, .under')) }
  },
}
