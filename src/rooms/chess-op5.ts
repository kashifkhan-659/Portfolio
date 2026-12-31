import gsap from 'gsap'
import { projects } from '../data/portfolio.ts'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/chess-op5/places.json'

// One corner of a chess board: files d to h, ranks 5 to 8. White's rook on e5 can win at once with Re8.
const FILES = 'defgh', SIZE = 116, LEFT = 210, TOP = 238
const spot = (square: string) => [LEFT + FILES.indexOf(square[0]) * SIZE, TOP + (8 - +square[1]) * SIZE] as const
const moves = ['e6', 'e7', 'e8', 'd5', 'f5', 'g5', 'h5']
const pictures = album('chess-op5', places)
const shadow = (square: string) => { const [x, y] = spot(square); return `<ellipse cx="${x + 66}" cy="${y + 72}" rx="44" ry="24" fill="#16211F" opacity=".34"/>` }

export const room: Room = {
  where: 'Stormy woods, the stone board',
  prompt: 'White to move. One rook move ends the game. Can you find it?',
  album: pictures,
  scene: `${shadow('g8')}<g id="king-g8">${pictures.image('king')}</g><g id="rook-e5">${shadow('e5')}${pictures.image('rook')}</g>`,
  props: `<button type="button" id="rook" data-thing="#rook-e5 image" ${at(...spot('e5'), SIZE, SIZE)} aria-label="White rook on e5. Choose it to see its moves."></button>${moves.map((m) => `<button type="button" class="square" data-to="${m}" hidden ${at(...spot(m), SIZE, SIZE)} aria-label="Rook to ${m}"></button>`).join('')}`,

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
