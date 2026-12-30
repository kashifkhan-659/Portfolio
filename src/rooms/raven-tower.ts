import gsap from 'gsap'
import { contact, owner } from '../data/portfolio.ts'
import { esc } from '../ui/plain-list.ts'
import { at, type Room } from '../ui/room.ts'

// No backend: each scroll is a plain link, and the raven's flight never delays it.
const scrolls = [
  { id: 'email', label: 'Email', href: `mailto:${contact.email}`, x: 176 },
  { id: 'github', label: 'GitHub', href: contact.github, x: 500 },
  { id: 'linkedin', label: 'LinkedIn', href: contact.linkedin, x: 824 },
]
const raven = (id: string, x: number, flip: number) => `<g id="raven-${id}"><g transform="translate(${x} 470) scale(${flip * 1.5} 1.5)">
  <path fill="#0B1027" d="M-46 4L-92 30L-84 38L-34 24Z"/><path fill="none" stroke="#0B1027" stroke-width="5" stroke-linecap="round" d="M-6 26V44M10 24V44"/>
  <path fill="#1B2347" d="M-50 6C-44 -30 -10 -50 14 -60C18 -84 44 -90 58 -76L86 -68L60 -60C62 -20 44 20 2 28C-20 30 -40 22 -50 6Z"/>
  <g class="wing"><path fill="#0B1027" d="M-64 18C-56 -14 -22 -34 16 -34C22 -12 6 10 -20 16Z"/></g><circle cx="44" cy="-72" r="4" fill="#F1EEDC"/></g></g>`

export const room: Room = {
  where: 'Raven tower',
  prompt: 'Pick a scroll. A raven will carry your choice away.',
  ground: ['#18203F', '#39457A'],
  scene: `
    <path fill="#18203F" d="M-2000 -1500h5000v2300h-5000z"/><path fill="#222D55" d="M-2000 20Q-900 -20 200 16T2000 0T3000 14V800H-2000Z"/><path fill="#34406B" d="M-2000 230Q-900 190 200 226T2000 210T3000 224V800H-2000Z"/><path fill="#4A5A8C" d="M-2000 380Q-900 350 200 376T2000 364T3000 374V800H-2000Z"/>
    <circle cx="700" cy="70" r="142" fill="#F1EEDC" opacity=".16"/><circle cx="700" cy="70" r="96" fill="#F1EEDC"/><path fill="#D3D2D6" d="M650 50a19 19 0 1 0 38 0a19 19 0 1 0 -38 0ZM706 104a25 25 0 1 0 50 0a25 25 0 1 0 -50 0ZM716 26a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z"/>
    <path fill="#EFE3C6" d="${[[60, -60, 8], [180, 60, 6], [320, -120, 9], [420, 30, 5], [540, -190, 6], [880, -90, 7], [960, 130, 6], [-120, 20, 8], [-300, -140, 6], [1120, -30, 8], [1260, 120, 5], [240, 190, 5], [-200, 220, 6]].map(([x, y, r]) => `M${x} ${y - r}l${r * 0.24} ${r * 0.76}l${r * 0.76} ${r * 0.24}l${-r * 0.76} ${r * 0.24}l${-r * 0.24} ${r * 0.76}l${-r * 0.24} ${-r * 0.76}l${-r * 0.76} ${-r * 0.24}l${r * 0.76} ${-r * 0.24}Z`).join('')}"/>
    <path fill="#36447A" d="M-2000 470Q-1500 340 -1000 430T-100 400T700 440T1500 390T3000 430V900H-2000Z"/><path fill="#2A3664" d="M-2000 540Q-1200 450 -400 500T600 480T1500 510T3000 480V900H-2000Z"/>
    <path fill="#566397" d="M-2000 548h5000v900h-5000z"/><path fill="#7583B2" d="M-2000 514h5000v46h-5000z"/><path fill="#455180" d="M-2000 552h5000v10h-5000z"/>
    <path fill="#4B5789" d="${Array.from({ length: 30 }, (_, i) => `M${-1200 + i * 118} ${590 + (i % 3) * 52}h62v22h-62z`).join('')}"/>
    ${scrolls.map(({ id, x }, i) => raven(id, x, i === 2 ? -1 : 1)).join('')}`,
  props: scrolls.map(({ id, label, href, x }) => `<a class="missive" data-scroll="${id}" href="${esc(href)}"${id === 'email' ? '' : ' target="_blank" rel="noopener"'} ${at(x - 128, 548, 256, 128)}>${label}</a>`).join(''),
  about: `
    <h2 tabindex="-1">Get in touch</h2>
    <p>${esc(owner.name)}</p><p>${esc(owner.headline)}</p><p class="quiet">${esc(owner.education)}</p>
    <p class="quiet">No form to fill in: each scroll is a plain link.</p>`,
  links: `<p class="links"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a><button type="button" class="button" id="copy-address">Copy email</button></p>`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage)
    const bob = calm ? null : gsap.to(find('[id^=raven-] > g'), { y: '-=5', duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.4 })
    stage.querySelectorAll<HTMLElement>('.missive').forEach((scroll) => scroll.addEventListener('click', () => {
      const id = scroll.dataset.scroll!, bird = find(`#raven-${id}`)
      play('caw')
      say(`<p>The raven leaves with your choice: <b>${scroll.textContent}</b>.</p>`)
      if (calm) return
      gsap.killTweensOf(bird)
      gsap.killTweensOf(find(`#raven-${id} .wing`))
      gsap.fromTo(find(`#raven-${id} .wing`), { scaleY: 1, svgOrigin: '-6 -14' }, { scaleY: -1.7, duration: 0.13, yoyo: true, repeat: 17, ease: 'sine.inOut' })
      gsap.timeline().to(bird, { y: 12, duration: 0.14 }).to(bird, { x: id === 'linkedin' ? -760 : 620, y: -640, scale: 0.35, transformOrigin: '50% 50%', duration: 1.8, ease: 'power1.in' })
        .set(bird, { x: 0, y: -60, scale: 1, autoAlpha: 0 }).to(bird, { y: 0, autoAlpha: 1, delay: 1.2, duration: 0.5, ease: 'power2.out' })
    }))
    const copy = stage.closest('.room')!.querySelector<HTMLElement>('#copy-address')!
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(contact.email); say('<p><b>Email copied.</b></p>') } catch { say(`<p>Copying is blocked in this browser. The address is ${esc(contact.email)}</p>`) }
    })
    return () => { bob?.kill(); gsap.killTweensOf(find('[id^=raven-], .wing')) }
  },
}
