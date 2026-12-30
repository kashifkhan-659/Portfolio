import { ImageSource, Mesh, MeshGeometry, Texture } from 'pixi.js'

/** Lets the browser draw a frame, if one is due, before the next bit of work. */
export const pause = () => new Promise((done) => setTimeout(done))

const SHRINK = 8, CELL = 4 // empty parts are looked for on a small copy, in squares of 4 of its pixels

const read = async (svg: string, scale: number) => {
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)![1].split(' ').map(Number)
  const k = Math.min(scale, 4096 / Math.max(w, h)), width = Math.ceil(w * k), height = Math.ceil(h * k), image = new Image()
  image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg width="${width}" height="${height}"`))
  await image.decode()
  await pause()
  return { image, x, y, k, width, height }
}
/** The browser draws this in the background, so the flight does not wait for it. */
const paint = async (image: HTMLImageElement, x: number, y: number, w: number, h: number) =>
  new Texture({ source: new ImageSource({ resource: await createImageBitmap(image, x, y, w, h, { premultiplyAlpha: 'premultiply' }), alphaMode: 'premultiplied-alpha' }) })

/** An SVG as one picture, at `scale` pixels per unit. */
export const picture = async (svg: string, scale: number) => {
  const { image, width, height } = await read(svg, scale)
  return paint(image, 0, 0, width, height)
}

/** An SVG drawn at `scale` pixels per unit. Its own coordinates still apply, and its empty parts cost nothing. */
export const drawing = async (svg: string, scale: number) => {
  const { image, x, y, k, width, height } = await read(svg, scale)
  const w = Math.ceil(width / SHRINK), h = Math.ceil(height / SHRINK), canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0, width / SHRINK, height / SHRINK)
  const pixels = new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer)
  const holds = (x0: number, y0: number) => {
    for (let py = y0; py < Math.min(h, y0 + CELL); py++) for (let px = x0; px < Math.min(w, x0 + CELL); px++) if (pixels[py * w + px] >>> 24) return true
    return false
  }
  const boxes: number[][] = [] // left, top, right, bottom, in pixels of the full picture
  for (let cy = 0; cy < h; cy += CELL) for (let cx = 0; cx < w; cx += CELL) {
    if (!holds(cx, cy)) continue
    const from = cx
    while (cx + CELL < w && holds(cx + CELL, cy)) cx += CELL // neighbours share one box
    boxes.push([from * SHRINK, cy * SHRINK, Math.min(width, (cx + CELL) * SHRINK), Math.min(height, (cy + CELL) * SHRINK)])
  }
  if (!boxes.length) { const nothing = new Mesh({ geometry: new MeshGeometry({}), texture: Texture.EMPTY }); nothing.visible = false; return nothing }
  const [left, top] = [0, 1].map((i) => Math.min(...boxes.map((b) => b[i]))), [right, bottom] = [2, 3].map((i) => Math.max(...boxes.map((b) => b[i])))
  const corners = boxes.flatMap(([l, t, r, b]) => [[l, t], [r, t], [r, b], [l, b]])
  await pause()
  const geometry = new MeshGeometry({
    positions: new Float32Array(corners.flatMap(([px, py]) => [x + px / k, y + py / k])),
    uvs: new Float32Array(corners.flatMap(([px, py]) => [(px - left) / (right - left), (py - top) / (bottom - top)])),
    indices: new Uint32Array(boxes.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((n) => i * 4 + n))),
  })
  return new Mesh({ geometry, texture: await paint(image, left, top, right - left, bottom - top) })
}
