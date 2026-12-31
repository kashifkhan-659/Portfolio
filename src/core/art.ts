import { SRGBColorSpace, Texture } from 'three'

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
