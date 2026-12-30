import gsap from 'gsap'
import { projects } from '../data/portfolio.ts'
import { at, type Room } from '../ui/room.ts'

// One corner of a chess board: files d to h, ranks 5 to 8. White's rook on e5 can win at once with Re8.
const FILES = 'defgh', RANKS = 4, SIZE = 116, LEFT = 210, TOP = 238
const spot = (square: string) => [LEFT + FILES.indexOf(square[0]) * SIZE, TOP + (8 - +square[1]) * SIZE] as const
const moves = ['e6', 'e7', 'e8', 'd5', 'f5', 'g5', 'h5']
const pieces: Record<'rook' | 'pawn' | 'king', string> = {
  rook: 'M-34 42V28L-24 18L-20 -20L-30 -28V-52H-17V-42H-7V-52H7V-42H17V-52H30V-28L20 -20L24 18L34 28V42Z',
  pawn: 'M-28 42V30Q-14 20 -10 -4H-18V-14H-9a17 17 0 1 1 18 0H18V-4H10Q14 20 28 30V42Z',
  king: 'M-30 42V30L-22 20C-46 -6 -34 -34 -8 -26L-6 -34V-44H-16V-54H-6V-64H6V-54H16V-44H6V-34L8 -26C34 -34 46 -6 22 20L30 30V42Z',
}
const piece = (kind: keyof typeof pieces, square: string, fill: string, shade: string) => { const [x, y] = spot(square); return `<g id="${kind}-${square}"><g transform="translate(${x + SIZE / 2} ${y + SIZE / 2 + 5})"><path fill="${shade}" d="${pieces[kind]}" transform="translate(5 4)"/><path fill="${fill}" d="${pieces[kind]}"/></g></g>` }
const squares = Array.from({ length: 5 * RANKS }, (_, i) => { const x = LEFT + (i % 5) * SIZE, y = TOP + Math.floor(i / 5) * SIZE; return `<path fill="${(Math.floor(i / 5) + (i % 5)) % 2 ? '#5F7270' : '#A9B6B1'}" d="M${x} ${y}h${SIZE}v${SIZE}h${-SIZE}z"/>` }).join('')
const trunk = (x: number, k: number) => `<g transform="translate(${x} 660) scale(${k} 1)"><path fill="#2F3F3D" d="M-70 0C-30 -140 -66 -300 -34 -470L-150 -700L-120 -712L-14 -540L10 -900H50L42 -540L150 -690L176 -672L62 -470C40 -300 60 -140 96 0Z"/><path fill="#263432" d="M20 0C40 -140 20 -300 34 -470L42 -540L150 -690L176 -672L62 -470C40 -300 60 -140 96 0Z"/></g>`

export const room: Room = {
  where: 'Stormy woods, the stone board',
  prompt: 'White to move. One rook move ends the game. Can you find it?',
  ground: ['#2B3B43', '#1F2F30'],
  scene: `
    <path fill="#33464D" d="M-2000 -1500h5000v2300h-5000z"/><path fill="#3F5A5A" d="M-2000 60Q-900 20 200 56T2000 40T3000 54V800H-2000Z"/><path fill="#46605C" d="M-2000 320Q-900 260 200 330T2000 290T3000 320V900H-2000Z"/>
    ${trunk(-60, 1.1)}${trunk(1070, -1.15)}${trunk(-420, -1.4)}${trunk(1440, 1.4)}
    <path fill="#1F3432" d="M-2000 -1500h5000v1330a90 90 0 0 1 -150 40a110 110 0 0 1 -190 20a120 120 0 0 1 -200 -10a110 110 0 0 1 -190 20a120 120 0 0 1 -210 0a110 110 0 0 1 -190 -10a120 120 0 0 1 -200 20a110 110 0 0 1 -190 -20a120 120 0 0 1 -200 10a110 110 0 0 1 -190 10a120 120 0 0 1 -200 -20a110 110 0 0 1 -200 20a120 120 0 0 1 -200 -10a110 110 0 0 1 -190 0Z"/>
    <path fill="#2A423F" d="M-2000 640Q-1000 560 -200 600T500 596T1200 600T3000 640V1500H-2000Z"/><path fill="#22363A" d="M-2000 734Q-900 700 200 724T3000 730V1500H-2000Z"/>
    <path fill="#4F5D5C" d="M${LEFT - 34} ${TOP - 30}h${SIZE * 5 + 68}v${SIZE * RANKS + 74}h${-SIZE * 5 - 68}z"/><path fill="#8E9D9A" d="M${LEFT - 34} ${TOP - 30}h${SIZE * 5 + 68}v${SIZE * RANKS + 56}h${-SIZE * 5 - 68}z"/><path fill="#5E8260" d="M${LEFT - 34} ${TOP + SIZE * RANKS + 26}v-60q22 6 30 34q10 14 34 26zM${LEFT + SIZE * 5 + 34} ${TOP - 30}v52q-22 -4 -26 -24q-16 -8 -26 -28z"/>
    ${squares}
    ${piece('king', 'g8', '#26302F', '#141B1B')}${['f7', 'g7', 'h7'].map((s) => piece('pawn', s, '#26302F', '#141B1B')).join('')}${piece('rook', 'e5', '#F6EFDD', '#C9BC98')}`,
  props: `<button type="button" id="rook" ${at(...spot('e5'), SIZE, SIZE)} aria-label="White rook on e5. Choose it to see its moves."></button>${moves.map((m) => `<button type="button" class="square" data-to="${m}" hidden ${at(...spot(m), SIZE, SIZE)} aria-label="Rook to ${m}"></button>`).join('')}`,

  enter({ stage, say, calm, play }) {
    const find = gsap.utils.selector(stage), rook = stage.querySelector<HTMLElement>('#rook')!, targets = [...stage.querySelectorAll<HTMLElement>('.square')]
    const demo = projects.find((p) => p.id === 'chess-op5')?.demo, t = calm ? 0 : 1
    const nudge = calm ? null : gsap.to(find('#rook-e5'), { y: -7, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    const show = (on: boolean) => { targets.forEach((b) => { b.hidden = !on }); rook.setAttribute('aria-expanded', String(on)) }
    rook.addEventListener('click', () => { nudge?.pause(0); show(rook.getAttribute('aria-expanded') !== 'true') })
    const move = async (to: string) => {
      show(false)
      rook.hidden = true
      const [x0, y0] = spot('e5'), [x, y] = spot(to)
      await gsap.to(find('#rook-e5'), { x: x - x0, y: y - y0, duration: 0.55 * t, ease: 'power2.inOut' })
      play('stone')
      if (to === 'e8') {
        await gsap.to(find('#king-g8'), { rotation: 84, svgOrigin: `${spot('g8')[0] + 88} ${spot('g8')[1] + 104}`, duration: 0.6 * t, ease: 'bounce.out' })
        play('reveal')
        say(`<p><b>Checkmate.</b> The king is trapped behind his own pawns.</p>${demo ? `<p><a href="${demo}" target="_blank" rel="noopener">Play a full game</a> against four computer levels, or a friend by room code.</p>` : ''}`)
      } else {
        say(`<p>Rook to ${to}. A legal move, but the king is still safe. Look at the last row.</p>`)
        await gsap.to(find('#rook-e5'), { x: 0, y: 0, delay: 1.1 * t, duration: 0.5 * t, ease: 'power2.inOut' })
        rook.hidden = false
        rook.focus()
      }
    }
    targets.forEach((b) => b.addEventListener('click', () => move(b.dataset.to!)))
    return () => { nudge?.kill(); gsap.killTweensOf(find('#rook-e5, #king-g8')) }
  },
}
