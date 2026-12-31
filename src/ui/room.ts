import './room.css'
import '../rooms/rooms.css'
import { projects, type Project } from '../data/portfolio.ts'
import type { PlaceId } from '../world/regions.ts'
import type { Effect } from '../audio/sound.ts'
import { esc } from './plain-list.ts'
import type { Album } from './pictures.ts'
import { element } from './hud.ts'

type RoomTools = {
  /** The drawing and anything placed on it. */
  stage: HTMLElement
  /** Shows and announces what just happened. */
  say: (html: string) => void
  /** The visitor asked for less motion. */
  calm: boolean
  /** Plays an effect, if sound is on. */
  play: (effect: Effect) => void
  /** Moves on to another room. */
  go: (id: PlaceId) => void
}
export type Room = {
  where: string
  /** What to do here, in one or two short sentences. */
  prompt: string
  /** The room's pictures, with its background. */
  album: Album
  /** SVG drawn over the background, on a stage of 1000 by 760. */
  scene: string
  /** HTML placed over the drawing. Position it with `at`. */
  props?: string
  /** SVG drawn above the props, on the same stage. */
  over?: string
  /** Text and links for the sheet, for places that are not a project. */
  about?: string
  links?: string
  /** A place to walk through instead of a single stage: where to start, and how long it is. */
  walk?: { from: number; end: number }
  /** Another room that opens from this one. */
  next?: { id: PlaceId; label: string }
  enter: (tools: RoomTools) => (() => void) | void
}

/** Position on the stage, in the drawing's own units. */
export const at = (x: number, y: number, w: number, h: number) => `style="left:${x / 10}%;top:${y / 7.6}%;width:${w / 10}%;height:${h / 7.6}%"`

const about = (p: Project) => `
  <h2 tabindex="-1">${esc(p.name)}${p.alias ? ` <span class="alias">“${esc(p.alias)}”</span>` : ''}</h2>
  ${p.award ? `<p class="award">${esc(p.award)}</p>` : ''}
  <p>${esc(p.description)}</p>
  <p class="quiet">${esc(p.tech.join(', '))}</p>`
const linksOf = (p: Project) => `<p class="links">${p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener">Open live site</a>` : ''}<a href="${esc(p.repo)}" target="_blank" rel="noopener">Code on GitHub</a></p>`

// Hotspots are unseen buttons over a picture. What the pointer is on brightens, and what the keyboard is on gets an outline
// that follows its shape. `data-thing` says which picture belongs to a button; `data-outline` is for the outline alone.
const BRIGHT = '<feComponentTransfer in="SourceGraphic" result="bright"><feFuncR type="linear" slope="1.13" intercept=".02"/><feFuncG type="linear" slope="1.13" intercept=".02"/><feFuncB type="linear" slope="1.11" intercept=".02"/></feComponentTransfer>'
const outline = (id: string, inside: string) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
  <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="wide"/><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="slim"/>
  <feFlood flood-color="#EFE3C6"/><feComposite operator="in" in2="wide" result="pale"/><feFlood flood-color="#2B2233"/><feComposite operator="in" in2="slim" result="dark"/>${inside}</filter>`
const FILTERS = `<svg class="filters" width="0" height="0" aria-hidden="true"><filter id="lit" color-interpolation-filters="sRGB">${BRIGHT}</filter>
  ${outline('ring', BRIGHT + '<feMerge><feMergeNode in="pale"/><feMergeNode in="dark"/><feMergeNode in="bright"/></feMerge>')}
  ${outline('ring-cut', '<feMerge result="both"><feMergeNode in="pale"/><feMergeNode in="dark"/></feMerge><feComposite in="both" operator="out" in2="SourceAlpha"/>')}</svg>`
const hotspots = (stage: HTMLElement) => {
  const widths = [...stage.querySelectorAll('feMorphology')]
  for (const spot of stage.querySelectorAll<HTMLElement>('[data-thing], [data-outline]')) {
    const things = [...stage.querySelectorAll<HTMLElement | SVGElement>(spot.dataset.thing ?? spot.dataset.outline!)]
    let over = false
    const show = () => {
      const ring = spot.matches(':focus-visible'), lit = over && !!spot.dataset.thing
      // three pixels of ink and three of parchment, whatever the size of the drawing
      if (ring) widths.forEach((w, i) => w.setAttribute('radius', String((i % 2 ? 3 : 6) * (things[0] instanceof SVGElement ? 1000 / stage.clientWidth : 1))))
      for (const thing of things) {
        const cut = thing.matches('.cut')
        thing.classList.toggle('lit', lit && !ring)
        thing.classList.toggle('ringed', ring)
        thing.style.filter = ring ? `url(#${cut ? 'ring-cut' : 'ring'})` : lit && !cut ? 'url(#lit)' : ''
      }
    }
    // a finger only counts while it is down, so nothing stays lit after a tap
    for (const [event, on] of [['pointerenter', true], ['pointerleave', false], ['pointercancel', false]] as const) spot.addEventListener(event, () => { over = on; show() })
    spot.addEventListener('focus', show)
    spot.addEventListener('blur', show)
  }
}

/** Opens a room over the flight. The project text is there from the start, before and without playing. */
export const openRoom = (host: HTMLElement, id: PlaceId, room: Room, { leave, ...tools }: Pick<RoomTools, 'calm' | 'play' | 'go'> & { leave: () => void }) => {
  const project = projects.find((p) => p.id === id)
  const view = element(`
    <div class="room${room.walk ? ' walk' : ''}" role="dialog" tabindex="-1" aria-label="${esc(project?.name ?? room.where)}" data-room="${id}">
      <div class="room-area">
        <div class="stage">${FILTERS}${room.album.backs.map(({ src, box: [x, y, w] }) => `<img class="back" src="${src}" alt="" style="left:${x / 10}%;top:${y / 7.6}%;width:${w / 10}%">`).join('')}<svg viewBox="0 0 1000 760" aria-hidden="true">${room.scene}</svg>${room.props ?? ''}${room.over ? `<svg class="over" viewBox="0 0 1000 760" aria-hidden="true">${room.over}</svg>` : ''}</div>
        <div class="slip"><p class="prompt">${room.prompt}</p><div class="told" role="status"></div>${project ? '<p class="demo">Demo<span> with made-up examples</span></p>' : ''}</div>
      </div>
      <article class="sheet">${room.walk ? '' : `<div class="sheet-text" role="region" aria-label="About this place" tabindex="0"><p class="where">${esc(room.where)}</p>${project ? about(project) : (room.about ?? '')}</div>`}
        ${project ? linksOf(project) : (room.links ?? '')}<div class="doors">${room.next ? `<button type="button" class="button next">${esc(room.next.label)}</button>` : ''}<button type="button" class="button take-off">Take off</button></div></article>
    </div>`)
  view.style.background = `linear-gradient(${room.album.ground[0]} 50%, ${room.album.ground[1]} 50%)`
  host.append(view)
  view.querySelector('.take-off')!.addEventListener('click', leave)
  view.querySelector('.next')?.addEventListener('click', () => tools.go(room.next!.id))
  const told = view.querySelector<HTMLElement>('.told')!, text = view.querySelector('.sheet-text')
  // on small screens results go into the text sheet, so they do not cover the scene
  if (text && matchMedia('(max-width: 760px), (max-height: 480px)').matches) text.prepend(told)
  hotspots(view.querySelector('.stage')!)
  const cleanup = room.enter({ ...tools, stage: view.querySelector('.stage')!, say: (html) => { told.innerHTML = html; if (text?.contains(told)) text.scrollTop = 0 } })
  ;(view.querySelector<HTMLElement>('h2') ?? view).focus({ preventScroll: true })
  return () => { cleanup?.(); view.remove() }
}
