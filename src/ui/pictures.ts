// Pictures for the rooms, made in 3D by the scripts in art/. Every picture knows its place on the stage.
const files = import.meta.glob<string>('../rooms/pictures/*/*.webp', { eager: true, query: '?url', import: 'default' })

/** What a script wrote down: left, top, width and height of each picture, and other spots such as a shoulder. */
type Places = Record<string, number[] | string[]>

export const album = (room: string, places: Places) => {
  const url = (name: string) => files[`../rooms/pictures/${room}/${name}.webp`]
  const box = (name: string) => places[name] as number[]
  return {
    url,
    /** The background, in one piece or several side by side. */
    backs: Object.keys(places).filter((name) => name.startsWith('back')).map((name) => ({ src: url(name), box: box(name) })),
    /** Colours above and below the background, for very tall screens. */
    ground: places.ground as [string, string],
    /** Every picture of the room, so they can be ready before it opens. */
    all: Object.entries(files).filter(([path]) => path.includes(`/${room}/`)).map(([, src]) => src),
    /** A picture as part of an SVG drawing, in its own place unless moved by `dx` and `dy`. */
    image: (name: string, dx = 0, dy = 0) => { const [x, y, w, h] = box(name); return `<image href="${url(name)}" x="${x + dx}" y="${y + dy}" width="${w}" height="${h}"/>` },
    /** The outline of something in the background, unseen until a hotspot lights it up. `dx` and `dy` use it for a twin elsewhere. */
    cut: (name: string, id = name, dx = 0, dy = 0) => { const [x, y, w] = box('cut-' + name); return `<img class="cut" id="cut-${id}" src="${url('cut-' + name)}" alt="" style="left:${(x + dx) / 10}%;top:${(y + dy) / 7.6}%;width:${w / 10}%">` },
    /** A spot as x and y. */
    spot: (name: string) => box(name).join(' '),
  }
}
export type Album = ReturnType<typeof album>

/** Loads pictures, but never keeps a visitor waiting for more than five seconds. */
export const ready = (pictures: string[]) => Promise.race([
  Promise.all(pictures.map((src) => { const image = new Image(); image.src = src; return image.decode().catch(() => {}) })),
  new Promise((done) => setTimeout(done, 5000)),
])
