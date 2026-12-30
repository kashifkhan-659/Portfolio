import { BufferAttribute, BufferGeometry } from 'three'

type Column = [from: number, count: number, width: number, bytes: number]
type Listed = Record<string, Column> & { box?: number[] }
type Part = Record<string, Uint8Array | Uint16Array | Uint32Array | Float32Array>

/** Reads a model made by art/kit.py: one gzipped file with a list of its parts and their numbers. */
export const readModel = async <More = object>(url: string) => {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`)
  const bytes = new Uint8Array(await new Response(answer.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const start = 4 + new DataView(bytes.buffer).getUint32(0, true)
  const { parts: listed, ...more } = JSON.parse(new TextDecoder().decode(bytes.subarray(4, start))) as { parts: Record<string, Listed> }

  // Every column is stored as steps from one number to the next, low bytes first
  const column = ([from, count, width, wide]: Column) => {
    const all = count * width, out = wide === 1 ? new Uint8Array(all) : wide === 2 ? new Uint16Array(all) : new Uint32Array(all)
    for (let c = 0, at = start + from; c < width; c++) {
      for (let i = c, value = 0; i < all; i += width, at++) {
        let step = bytes[at]
        if (wide > 1) step |= bytes[at + all] << 8
        if (wide > 2) step |= (bytes[at + 2 * all] << 16) | (bytes[at + 3 * all] << 24)
        value = (value + step) | 0
        out[i] = value // wraps around like the numbers it was made from
      }
    }
    return out
  }
  const parts: Record<string, Part> = {}
  for (const [name, { box, ...columns }] of Object.entries(listed)) {
    const part: Part = parts[name] = {}
    for (const [key, place] of Object.entries(columns as Record<string, Column>)) part[key] = column(place)
    // positions are whole numbers inside a box
    const at = new Float32Array(part.at)
    for (let axis = 0; axis < 3; axis++) for (let i = axis, low = box![axis], unit = box![axis + 3] / 65535; i < at.length; i += 3) at[i] = low + at[i] * unit
    part.at = at
  }
  return { parts, ...(more as More) }
}

/** A part as something to draw: faces, or the lines of a pen. */
export const shapeOf = ({ at, colour, faces, pairs }: Part) => {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(at, 3))
  if (colour) shape.setAttribute('color', new BufferAttribute(colour, 4, true))
  shape.setIndex(new BufferAttribute(faces ?? pairs, 1))
  shape.computeBoundingSphere()
  return shape
}
