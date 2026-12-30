import { projects } from '../data/portfolio.ts'
import { nearestPlace, regionAt, regions, type PlaceId } from '../world/regions.ts'

export const element = <T extends HTMLElement = HTMLElement>(html: string) => {
  const holder = document.createElement('template')
  holder.innerHTML = html.trim()
  return holder.content.firstElementChild as T
}

/** What a landing place is called on its card. */
const titleOf = (id: PlaceId) => {
  const project = projects.find((p) => p.id === id)
  if (project) return { name: project.name, note: project.award ?? project.tagline }
  return id === 'kitchen' ? { name: 'Castle kitchen', note: 'Skills, and what’s cooking' } : { name: 'Raven tower', note: 'Get in touch' }
}

const DRAGON = '<svg viewBox="0 0 48 30" aria-hidden="true"><path fill="#B8432F" d="M1 19c6 3 11 2 16-1L14 1c6 3 11 8 13 14 3-1 5-4 8-5 4-1 8 0 12 3-3 2-6 3-9 3-3 5-8 8-15 8-8 1-16-1-22-5z"/><path fill="#7E2A20" d="M14 1c6 3 11 8 13 14l-4 3C21 11 18 5 14 1z"/></svg>'

export const createHud = (host: HTMLElement, on: { jump: (id: string) => void; land: () => void; skip: () => void }) => {
  const corner = element(`<div class="corner"><a class="button" href="#list">Skip the game</a></div>`)
  const card = element(`<div class="card" hidden><p role="status"></p><button type="button">Land</button></div>`)
  const map = element(`
    <nav class="map" aria-label="Places to fly to">
      <ol>${regions.map((r) => `<li><button type="button" data-region="${r.id}"><span>${r.name}</span></button></li>`).join('')}</ol>
      <i class="marker">${DRAGON}</i>
    </nav>`)
  host.append(corner, card, map)
  const stops = [...map.querySelectorAll('button')], marker = map.querySelector<HTMLElement>('.marker')!
  const [status, landButton] = [card.querySelector('p')!, card.querySelector('button')!]
  corner.querySelector('a')!.addEventListener('click', (e) => { e.preventDefault(); on.skip() })
  landButton.addEventListener('click', on.land)
  stops.forEach((stop) => stop.addEventListener('click', () => on.jump(stop.dataset.region!)))

  let near: PlaceId | null = null, here = '', marked = 0
  return {
    corner,
    get near() { return near },
    update(x: number, facing: number, seen: Set<string>, flying: boolean) {
      const region = regionAt(x), index = regions.indexOf(region)
      // stops are evenly spaced, so the marker moves by share of each region
      const share = (index + Math.min(1, Math.max(0, (x - region.x) / region.width))) / regions.length
      marker.style.transform = `translateX(${share * map.clientWidth}px) scaleX(${facing})`
      if (region.id !== here || seen.size !== marked) {
        here = region.id
        marked = seen.size
        stops.forEach((stop, i) => {
          stop.toggleAttribute('data-seen', seen.has(regions[i].id))
          if (i === index) stop.setAttribute('aria-current', 'location'); else stop.removeAttribute('aria-current')
        })
      }
      const place = nearestPlace(x), id = flying && Math.abs(place.x - x) < 430 ? place.id : null
      if (id !== near) {
        near = id
        card.hidden = !near
        if (near) {
          const { name, note } = titleOf(near)
          status.replaceChildren(Object.assign(document.createElement('b'), { textContent: name }), note ? ` ${note}` : '')
        }
      }
    },
  }
}
