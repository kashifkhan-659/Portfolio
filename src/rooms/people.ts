// Paper-doll people shared by the rooms. Feet stand on y 0; they are about 215 units tall.
export type Look = { x: number; y: number; k?: number; flip?: boolean; id?: string; skin?: string; hair?: string; top?: string; shade?: string; trim?: string; legs?: string; hat?: string; hold?: string; under?: string; hairShape?: 'short' | 'long' | 'bun' | 'scarf' }

const HAIR = {
  short: 'M-26 -184C-30 -214 -10 -222 4 -218C24 -216 30 -200 26 -182C20 -196 6 -202 -6 -200C-16 -200 -24 -194 -26 -184Z',
  long: 'M-27 -170C-34 -216 -8 -224 4 -220C28 -216 32 -194 28 -166C30 -150 26 -142 20 -140C24 -168 22 -192 8 -198C-6 -202 -18 -194 -19 -178C-20 -162 -18 -148 -20 -140C-28 -146 -28 -158 -27 -170Z',
  bun: 'M-26 -184C-30 -214 -10 -222 4 -218C24 -216 30 -200 26 -182C20 -196 6 -202 -6 -200C-16 -200 -24 -194 -26 -184ZM-26 -214a13 13 0 1 1 18 8z',
  scarf: 'M-29 -176C-34 -218 -8 -226 4 -222C30 -218 34 -194 30 -168C28 -154 24 -146 30 -132C10 -122 -14 -122 -32 -132C-26 -146 -28 -160 -29 -176ZM-19 -182C-18 -160 -8 -154 2 -154C14 -154 21 -164 21 -182C20 -196 10 -202 1 -202C-10 -202 -19 -196 -19 -182Z',
}
export const person = (o: Look) => `
  <g${o.id ? ` id="${o.id}"` : ''} transform="translate(${o.x} ${o.y}) scale(${(o.flip ? -1 : 1) * (o.k ?? 1)} ${o.k ?? 1})"><g class="body">
    ${o.under ?? ''}
    <path fill="${o.legs ?? '#4A3F5E'}" d="M-21 -72H-3L-4 -8H-20ZM3 -72H21L20 -8H4Z"/>
    <path fill="#2B2233" d="M-22 -12H-3V0H-32Q-31 -8 -22 -12ZM4 -12H22Q31 -8 32 0H4Z"/>
    <path fill="${o.top ?? '#9C3A34'}" d="M-27 -146Q0 -160 27 -146L37 -58Q0 -48 -37 -58Z"/>
    <path fill="${o.shade ?? '#7F2C2B'}" d="M12 -153L27 -146L37 -58Q26 -54 12 -52Z"/>
    <path fill="${o.trim ?? '#E6A23C'}" d="M-32 -98H32L33 -88H-33ZM-37 -62Q0 -52 37 -62L38 -55Q0 -45 -38 -55Z"/>
    <path fill="${o.skin ?? '#C98F6B'}" d="M-9 -164H9V-146Q0 -140 -9 -146ZM0 -208A25 26 0 0 1 25 -182A25 26 0 0 1 -25 -182A25 26 0 0 1 0 -208Z"/>
    <path fill="${o.hair ?? '#2B2233'}" fill-rule="evenodd" d="${HAIR[o.hairShape ?? 'short']}"/>
    <path fill="#2B2233" d="M4 -184a3 3.6 0 1 0 6 0a3 3.6 0 1 0 -6 0ZM-10 -184a3 3.6 0 1 0 6 0a3 3.6 0 1 0 -6 0Z"/>
    <path fill="none" stroke="#2B2233" stroke-width="2.4" stroke-linecap="round" d="M-5 -171Q1 -167 7 -171"/>
    ${o.hat ?? ''}${o.hold ?? ''}
  </g></g>`

/** An arm from the shoulder to a hand, bending at the elbow. */
export const armOf = (sleeve: string, skin: string, elbow: [number, number], hand: [number, number], side = 1) =>
  `<path fill="none" stroke="${sleeve}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" d="M${22 * side} -136L${elbow.join(' ')}L${hand.join(' ')}"/><circle cx="${hand[0]}" cy="${hand[1]}" r="9.5" fill="${skin}"/>`
