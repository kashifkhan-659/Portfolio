import { BufferAttribute, BufferGeometry, LinearFilter, SRGBColorSpace, Texture } from 'three'

/** Lets the browser draw a frame, if one is due, before the next bit of work. */
export const pause = () => new Promise((done) => setTimeout(done))

/** The browser prepares pictures in the background, so the flight does not wait for them. */
const texture = (bitmap: ImageBitmap) => {
  const made = new Texture(bitmap)
  made.colorSpace = SRGBColorSpace
  made.flipY = false
  made.anisotropy = 4
  made.needsUpdate = true
  return made
}
export const picture = async (url: string) => texture(await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: 'flipY' }))

const SHRINK = 8, CELL = 4 // empty parts are looked for on a small copy, in squares of 4 of its pixels

/** An SVG drawn at `scale` pixels per unit, as a shape without its empty parts. Its own coordinates still apply. */
export const drawing = async (svg: string, scale: number) => {
  const [x, y, w0, h0] = /viewBox="([^"]+)"/.exec(svg)![1].split(' ').map(Number)
  const k = Math.min(scale, 4096 / Math.max(w0, h0)), width = Math.ceil(w0 * k), height = Math.ceil(h0 * k), image = new Image()
  image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg width="${width}" height="${height}"`))
  await image.decode()
  await pause()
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
  if (!boxes.length) return null
  const [left, top] = [0, 1].map((i) => Math.min(...boxes.map((b) => b[i]))), [right, bottom] = [2, 3].map((i) => Math.max(...boxes.map((b) => b[i])))
  const corners = boxes.flatMap(([l, t, r, b]) => [[l, t], [r, t], [r, b], [l, b]]), shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(corners.flatMap(([px, py]) => [x + px / k, -(y + py / k), 0])), 3))
  shape.setAttribute('uv', new BufferAttribute(new Float32Array(corners.flatMap(([px, py]) => [(px - left) / (right - left), (py - top) / (bottom - top)])), 2))
  shape.setIndex(boxes.flatMap((_, i) => [0, 2, 1, 0, 3, 2].map((n) => i * 4 + n)))
  await pause()
  const map = texture(await createImageBitmap(image, left, top, right - left, bottom - top, { premultiplyAlpha: 'premultiply' }))
  map.generateMipmaps = false // drawn for the size it is shown at
  map.minFilter = LinearFilter
  return { shape, map }
}
