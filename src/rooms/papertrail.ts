import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'
import { album } from '../ui/pictures.ts'
import places from './pictures/papertrail/places.json'

// PaperTrail keeps versions of a document: save, fork into two, change each one, and merge them again.
const lines = ['Start at the old gate.', 'Cross the shallow stream.', 'Rest at the tall oak.']
const changed = { left: [1, 'Cross by the new bridge.'], right: [2, 'Camp at the raven tower.'] } as const
const sheet = (id: string, title: string, edits: (readonly [number, string])[] = []) => {
  const edit = new Map(edits)
  return `<div class="scroll" id="${id}" ${at(id === 'left' ? 18 : id === 'right' ? 510 : 264, 206, 472, 312)}><img src="${pictures.url('scroll')}" alt=""><b>${title}</b><ol>${lines.map((line, i) => `<li${edit.has(i) ? ` class="new ${id === 'merged' ? (i === 1 ? 'left' : 'right') : id}"` : ''}>${edit.get(i) ?? line}</li>`).join('')}</ol></div>`
}
const pictures = album('papertrail', places)

export const room: Room = {
  where: 'Stormy woods, the forked tree',
  prompt: 'One scroll, two ideas. Fork it, then merge the changes.',
  album: pictures,
  scene: '',
  props: `${sheet('one', 'Version 1')}${sheet('left', 'Version 2a', [changed.left])}${sheet('right', 'Version 2b', [changed.right])}${sheet('merged', 'Version 3, merged', [changed.left, changed.right])}
    <button type="button" id="step" class="button" ${at(385, 600, 230, 84)}>Fork</button>`,

  enter({ stage, say, calm, play }) {
    const [one, left, right, merged] = ['one', 'left', 'right', 'merged'].map((id) => stage.querySelector<HTMLElement>('#' + id)!), button = stage.querySelector<HTMLElement>('#step')!
    const t = calm ? 0 : 1, shift = () => stage.clientWidth * 0.246
    gsap.set([left, right, merged], { autoAlpha: 0 })
    let step = 0
    button.addEventListener('click', () => {
      step = (step + 1) % 3
      play('paper')
      if (step === 1) {
        gsap.set(one, { autoAlpha: 0 })
        gsap.fromTo(left, { x: shift(), autoAlpha: 1 }, { x: 0, duration: 0.65 * t, ease: 'power3.out' })
        gsap.fromTo(right, { x: -shift(), autoAlpha: 1 }, { x: 0, duration: 0.65 * t, ease: 'power3.out' })
        say('<p><b>Two versions, one past.</b> Each scroll changed a different line. Version 1 is still saved.</p>')
        button.textContent = 'Merge'
      } else if (step === 2) {
        gsap.to(left, { x: shift(), duration: 0.5 * t, ease: 'power3.in' })
        gsap.to(right, { x: -shift(), duration: 0.5 * t, ease: 'power3.in', onComplete: () => {
          gsap.set([left, right], { autoAlpha: 0 })
          gsap.fromTo(merged, { autoAlpha: 1, scale: 1.06 }, { scale: 1, duration: 0.45 * t, ease: 'back.out(2)' })
        } })
        say('<p><b>Merged.</b> Both changes are in version 3.</p>')
        button.textContent = 'Start again'
      } else {
        gsap.set(merged, { autoAlpha: 0 })
        gsap.fromTo(one, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 * t })
        say('')
        button.textContent = 'Fork'
      }
    })
    return () => gsap.killTweensOf([one, left, right, merged])
  },
}
