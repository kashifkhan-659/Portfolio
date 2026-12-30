import { Sprite, Texture } from 'pixi.js'

/** Draws an SVG once at `scale` pixels per unit, placed so its own coordinates still apply. */
export const drawing = async (svg: string, scale: number) => {
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)![1].split(' ').map(Number)
  const k = Math.min(scale, 4096 / Math.max(w, h))
  const image = new Image(), canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * k)
  canvas.height = Math.ceil(h * k)
  image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg width="${canvas.width}" height="${canvas.height}"`))
  await image.decode()
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  const sprite = new Sprite(Texture.from(canvas))
  sprite.scale.set(1 / k)
  sprite.position.set(x, y)
  return sprite
}
