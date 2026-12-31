// The kingdom as data: one long strip, flown left to right.
// Units are the drawings' own: at rest the bottom of the screen is y 900, and up is negative.
import type { ProjectId } from '../data/portfolio.ts'

export type PlaceId = ProjectId | 'raven-tower' | 'kitchen'
type Colour = [number, number, number]

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Colour

// Colours run from far to near. `sky` goes from the top of the sky to the horizon.
// `sun` and `moon` are x from the middle of the screen, y, radius and strength.
// `light` holds the sunlight, the light of the sky and the light thrown back by the land; `shine` is where the sunlight
// comes from (x, up, towards the viewer) and how strong it is.
const mood = (sky: string, land: string, light: string, shine: number[], more: Partial<typeof calm> = {}) => {
  const [cloud, far, hills, near, ground, front] = land.split(' ').map(rgb), [sunlight, skylight, bounce] = light.split(' ').map(rgb)
  return { ...calm, sky: sky.split(' ').map(rgb), cloud, far, hills, near, ground, front, sunlight, skylight, bounce, shine, ...more }
}
const calm = {
  sun: [0, 420, 70, 0], sunColour: rgb('#FBE9BE'), moon: [380, 330, 90, 0], stars: 0,
  skyPower: 1, air: 1, dust: 0, petals: 0, sparks: 0, rain: 0,
}
export type Mood = ReturnType<typeof mood>

export const regions = [
  {
    id: 'cliff', name: 'Cliff', x: 0, width: 1900, stop: 1250,
    mood: mood('#232A4E #2F3A64 #4B4A7A #8A6790 #D9A08F', '#C9A0B4 #7A5F8E #5E5488 #4C4A7C #45456F #2E2C54', '#FFA98A #7180C8 #4A4070', [-0.85, 0.42, 0.6, 3], { stars: 1, sun: [-620, 700, 70, 0], skyPower: 1.1 }),
  },
  {
    id: 'castle', name: 'Castle', x: 1900, width: 2200, stop: 2560,
    mood: mood('#8FA6C8 #C9B7C4 #F2CFA0 #F3B073 #E88F62', '#FFE2C2 #D99078 #B5727C #97667C #84647C #5A4464', '#FFC68C #B58CC0 #9A6A78', [-0.8, 0.46, 0.55, 4.4], { sun: [-560, 480, 78, 1], skyPower: 0.85 }),
  },
  {
    id: 'grounds', name: 'Training grounds', x: 4100, width: 2100, stop: 4820,
    mood: mood('#5FA8D3 #7BBADD #9CCDE6 #C3E1EA #EFF0DC', '#FFFFFF #8FB4C4 #9DB57E #B4B267 #B99A56 #7F7A3A', '#FFF1D2 #9CC4E8 #B7A25E', [0.55, 0.75, 0.45, 4.4], { sun: [400, 150, 64, 1], sunColour: rgb('#FFF3C4'), dust: 1 }),
  },
  {
    id: 'sanctuary', name: 'Sanctuary', x: 6200, width: 2100, stop: 6920,
    mood: mood('#9CCBC9 #B4D9D3 #CDE5DC #E9E4D9 #F5D3CA', '#FFF8F0 #A9CBC6 #86B5A9 #6CA394 #5F9685 #3C6E62', '#FFE9D2 #BFE0DA #8FB8A6', [0.5, 0.55, 0.6, 3.6], { sun: [320, 400, 70, 0.9], sunColour: rgb('#FFF4E2'), petals: 1, air: 1.7 }),
  },
  {
    id: 'tavern', name: 'Tavern', x: 8300, width: 2100, stop: 9020,
    mood: mood('#2A1E3F #43294F #6E3A60 #B4565A #E9973F', '#A85E78 #7A4268 #64385C #573252 #4E2E4A #2A1830', '#FF9A5C #7A4A8C #5A3050', [-0.7, 0.35, 0.5, 2], { sun: [-300, 720, 80, 0], stars: 0.6, sparks: 1 }),
  },
  {
    id: 'woods', name: 'Stormy woods', x: 10400, width: 3500, stop: 10960,
    mood: mood('#1F2B33 #2B3B43 #3A5054 #4F6864 #6C8279', '#5B6F73 #4A6560 #3E5B54 #35504A #2F4842 #16241F', '#B7D0D2 #5F7C80 #2C3F3C', [-0.3, 0.9, 0.4, 1.5], { rain: 1, air: 1.5 }),
  },
  {
    id: 'tower', name: 'Raven tower', x: 13900, width: 2000, stop: 14600,
    mood: mood('#10162F #18203F #222D55 #34406B #5B6E9E', '#6274AA #3E4E86 #33427A #2B386A #27325E #121838', '#A9C0FF #3F4F96 #20284E', [0.6, 0.65, 0.45, 2], { stars: 1, moon: [360, 230, 92, 1] }),
  },
]

export const WORLD = { width: 15900, top: -1300, bottom: 1000 }

// Landmarks along the strip, each centred on x and standing on its own patch of land, which is given as left, right, back and
// front in units of 100, with its middle `z` behind the plane of flight. `path` is where its path meets the road.
export type Landmark = { file: string; x: number; z: number; patch: [number, number, number, number]; path: number }
export const art: Landmark[] = [
  { file: 'castle', x: 2950, z: -2.8, patch: [-11.34, 11.34, -13.86, 2.86], path: -5.04 },
  { file: 'grounds', x: 5150, z: -2.8, patch: [-9.4, 9.4, -11, 2.86], path: 0.55 },
  { file: 'sanctuary', x: 7250, z: -2.8, patch: [-9.4, 9.4, -11, 2.86], path: -0.7 },
  { file: 'tavern', x: 9350, z: -2.8, patch: [-9.4, 9.4, -11, 2.86], path: 1.2 },
  { file: 'woods-beacon', x: 11200, z: -2.8, patch: [-5, 5, -9.5, 2.86], path: -0.7 },
  { file: 'woods-board', x: 12200, z: -2.8, patch: [-5, 5, -9.5, 2.86], path: 0.7 },
  { file: 'woods-tree', x: 13200, z: -2.8, patch: [-5, 5, -9.5, 2.86], path: 0.5 },
  { file: 'tower', x: 14900, z: -2.8, patch: [-9.4, 9.4, -11, 2.86], path: -1.2 },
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

/** The game counts down from the top; the 3D world counts up, in units of 100. */
export const up = (y: number) => (900 - y) / 100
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
