// The kingdom as data: one long strip, flown left to right.
// Units are the drawings' own: at rest the bottom of the screen is y 900, and up is negative.
import type { ProjectId } from '../data/portfolio.ts'

export type PlaceId = ProjectId | 'raven-tower' | 'kitchen'
type Colour = [number, number, number]

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Colour
export const toNumber = ([r, g, b]: Colour) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)

// Colours run from far to near. `sky` goes from the top of the sky to the horizon.
// `sun` and `moon` are x from the middle of the screen, y, radius and strength.
const mood = (sky: string, land: string, more: Partial<typeof calm> = {}) => {
  const [cloud, cloudShade, far, hills, near, ground, front] = land.split(' ').map(rgb)
  return { ...calm, sky: sky.split(' ').map(rgb), cloud, cloudShade, far, hills, near, ground, front, ...more }
}
const calm = {
  sun: [0, 420, 70, 0], sunColour: rgb('#FBE9BE'), moon: [380, 330, 90, 0], stars: 0,
  dust: 0, petals: 0, sparks: 0, rain: 0, mist: 0,
}
export type Mood = ReturnType<typeof mood>

export const regions = [
  {
    id: 'cliff', name: 'Cliff', x: 0, width: 1900, stop: 1250,
    mood: mood('#232A4E #2F3A64 #4B4A7A #8A6790 #D9A08F', '#D2A3A4 #A98299 #8A6B90 #77668F #5D4F78 #3A3350 #2E2842', { stars: 1, sun: [-620, 700, 70, 0] }),
  },
  {
    id: 'castle', name: 'Castle', x: 1900, width: 2200, stop: 2560,
    mood: mood('#F8E4BE #F6D7A4 #F3C98B #EFAE6C #E58E5B', '#FBE6C0 #F4CB94 #D08272 #B7677A #7C5573 #3A3350 #2B2540', { sun: [-400, 500, 82, 1] }),
  },
  {
    id: 'grounds', name: 'Training grounds', x: 4100, width: 2100, stop: 4820,
    mood: mood('#5FA8D3 #7BBADD #9CCDE6 #C3E1EA #EFF0DC', '#FDFBF0 #DCEBEE #9FC3CF #A9BE86 #DDBD6B #9A7A3C #6E5630', { sun: [400, 150, 64, 1], sunColour: rgb('#FFF3C4'), dust: 1 }),
  },
  {
    id: 'sanctuary', name: 'Sanctuary', x: 6200, width: 2100, stop: 6920,
    mood: mood('#9CCBC9 #B4D9D3 #CDE5DC #E9E4D9 #F5D3CA', '#F7EFE6 #DCE3DC #B5D0CB #93BDB4 #6FA199 #44766F #2F5853', { sun: [320, 400, 70, 0.9], sunColour: rgb('#FFF4E2'), petals: 1, mist: 1 }),
  },
  {
    id: 'tavern', name: 'Tavern', x: 8300, width: 2100, stop: 9020,
    mood: mood('#2A1E3F #43294F #6E3A60 #B4565A #E9973F', '#8E4C68 #6E3A60 #6B3B60 #55304F #432643 #2C1A33 #1E1226', { sun: [-300, 720, 80, 0], stars: 0.6, sparks: 1 }),
  },
  {
    id: 'woods', name: 'Stormy woods', x: 10400, width: 3500, stop: 10960,
    mood: mood('#1F2B33 #2B3B43 #3A5054 #4F6864 #6C8279', '#46575B #354549 #46605C #35504B #263C3A #172626 #0F1B1C', { rain: 1 }),
  },
  {
    id: 'tower', name: 'Raven tower', x: 13900, width: 2000, stop: 14600,
    mood: mood('#10162F #18203F #222D55 #34406B #5B6E9E', '#4A5A8C #37457A #36447A #2A3664 #202A52 #141B38 #0D1229', { stars: 1, moon: [360, 230, 92, 1] }),
  },
]

export const WORLD = { width: 15900, top: -1300, bottom: 1000 }

// Drawings along the strip, each centred on x. Flags are [x, y, length, colour] and bags [x, y], in the drawing's own
// coordinates, where 900 is the middle. The cliff keeps its own corner and scale, because the opening screen shares it.
type Art = { file: string; x: number; corner?: [number, number]; k?: number; flags?: [number, number, number, string][]; bags?: [number, number][]; birds?: [x: number, y: number, count: number, color: string, size: number] }
export const art: Art[] = [
  { file: 'cliff', x: 540, corner: [-418, 345], k: 0.8 },
  {
    file: 'castle', x: 2950, birds: [900, 40, 5, '#7F2C2B', 0.42],
    flags: [[769, 234, 28, '#9C3A34'], [1065, 168, 32, '#E6A23C'], [920, 64, 46, '#9C3A34'], [1116, 380, 26, '#E6A23C'], [605, 268, 36, '#9C3A34'], [1210, 212, 40, '#9C3A34']],
  },
  { file: 'grounds', x: 5150, flags: [[806, 342, 40, '#E6A23C'], [994, 342, 40, '#3E6E9E']], bags: [[528, 614], [612, 614]], birds: [1150, 220, 4, '#5C7D93', 0.4] },
  { file: 'sanctuary', x: 7250, birds: [900, 130, 4, '#FFFFFF', 0.42] },
  { file: 'tavern', x: 9350 },
  { file: 'woods-beacon', x: 11200 },
  { file: 'woods-board', x: 12200 },
  { file: 'woods-tree', x: 13200 },
  { file: 'tower', x: 14900, birds: [910, 190, 8, '#0B1027', 0.95] },
]

// Where the dragon can land. The id is also the URL hash.
export const places: { id: PlaceId; x: number; y: number }[] = [
  { id: 'raasta', x: 2790, y: 470 },
  { id: 'kitchen', x: 3180, y: 560 },
  { id: 'gymsync', x: 5150, y: 520 },
  { id: 'celer-sanitas', x: 7250, y: 500 },
  { id: 'tumblepop', x: 9374, y: 520 },
  { id: 'outbreak-watch', x: 11200, y: 560 },
  { id: 'chess-op5', x: 12200, y: 540 },
  { id: 'papertrail', x: 13200, y: 590 },
  { id: 'raven-tower', x: 14900, y: 330 },
]

// Around the cliff the land falls away into cloud; 0 is fully gone, 1 is normal ground.
export const landRise = (x: number) => smooth(clamp((x - 1450) / 800))
export const groundAt = (x: number) => 812 + 10 * Math.sin(x / 610) + 6 * Math.sin(x / 233) + 330 * (1 - landRise(x))

export const regionAt = (x: number) => regions.findLast((r) => x >= r.x) ?? regions[0]
export const nearestPlace = (x: number) => places.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a))

export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const smooth = (t: number) => t * t * (3 - 2 * t)
// Plain mixing turns blue plus gold into grey, so keep the colour as strong as its two ends.
const mixColour = (a: Colour, b: Colour, t: number) => {
  const mixed = a.map((v, i) => v + (b[i] - v) * t), grey = (c: number[]) => (c[0] + c[1] + c[2]) / 3
  const strength = (c: number[]) => Math.hypot(...c.map((v) => v - grey(c)))
  const boost = Math.min(2.4, (strength(a) * (1 - t) + strength(b) * t) / (strength(mixed) || 1))
  return mixed.map((v) => clamp(grey(mixed) + (v - grey(mixed)) * boost, 0, 255)) as Colour
}
const blend = <T>(a: T, b: T, t: number): T => {
  if (Array.isArray(a) && a.length === 3) return mixColour(a as unknown as Colour, b as unknown as Colour, t) as T
  if (typeof a === 'number') return (a + ((b as number) - a) * t) as T
  const mixed = Object.entries(a as object).map(([key, value]) => [key, blend(value, (b as Record<string, unknown>)[key], t)])
  return (Array.isArray(a) ? mixed.map(([, value]) => value) : Object.fromEntries(mixed)) as T
}

// Light and weather change gradually: each border is mixed over 1,300 units of flight.
const REACH = 650
export const moodAt = (x: number): Mood => {
  const next = regions.find((r) => r.x > 0 && Math.abs(x - r.x) < REACH)
  if (!next) return regionAt(x).mood
  return blend(regions[regions.indexOf(next) - 1].mood, next.mood, smooth((x - next.x + REACH) / (2 * REACH)))
}
