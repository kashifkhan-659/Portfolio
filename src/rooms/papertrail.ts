import gsap from 'gsap'
import { at, type Room } from '../ui/room.ts'

// PaperTrail keeps versions of a document: save, fork into two, change each one, and merge them again.
const lines = ['Start at the old gate.', 'Cross the shallow stream.', 'Rest at the tall oak.']
const changed = { left: [1, 'Cross by the new bridge.'], right: [2, 'Camp at the raven tower.'] } as const
const sheet = (id: string, title: string, edits: (readonly [number, string])[] = []) => {
  const edit = new Map(edits)
  return `<div class="scroll" id="${id}" ${at(id === 'left' ? 24 : id === 'right' ? 516 : 270, 214, 460, 296)}><b>${title}</b><ol>${lines.map((line, i) => `<li${edit.has(i) ? ` class="new ${id === 'merged' ? (i === 1 ? 'left' : 'right') : id}"` : ''}>${edit.get(i) ?? line}</li>`).join('')}</ol></div>`
}
const leaf = (x: number, y: number, k: number, c: string) => `<path fill="${c}" transform="translate(${x} ${y}) scale(${k})" d="M-300 40a90 90 0 0 1 40 -170a130 130 0 0 1 220 -70a150 150 0 0 1 250 40a100 100 0 0 1 90 180a90 90 0 0 1 -140 60a140 140 0 0 1 -220 10a130 130 0 0 1 -190 0a70 70 0 0 1 -50 -50Z"/>`

export const room: Room = {
  where: 'Stormy woods, the forked tree',
  prompt: 'One scroll, two ideas. Fork it, then merge the changes.',
  ground: ['#2B3B43', '#1F2F30'],
  scene: `
    <path fill="#33464D" d="M-2000 -1500h5000v2300h-5000z"/><path fill="#3F5A5A" d="M-2000 140Q-900 100 200 136T2000 120T3000 134V800H-2000Z"/><path fill="#46605C" d="M-2000 420Q-900 360 200 430T2000 390T3000 420V900H-2000Z"/>
    <path fill="#2A423F" d="M-2000 640Q-1000 560 -200 600T500 580T1200 600T3000 640V1500H-2000Z"/>
    ${leaf(500, -190, 2.5, '#243D3A')}
    <path fill="#4A5A57" d="M380 760C430 690 420 640 424 590C300 520 180 420 190 290C200 170 330 60 420 -30L410 -300H590L580 -30C670 60 800 170 810 290C820 420 700 520 576 590C580 640 570 690 620 760ZM500 540C600 480 720 400 716 290C712 200 600 110 500 30C400 110 288 200 284 290C280 400 400 480 500 540Z" fill-rule="evenodd"/>
    <path fill="#364543" d="M500 760V600L500 540C600 480 720 400 716 290C712 200 600 110 500 30V-300H590L580 -30C670 60 800 170 810 290C820 420 700 520 576 590C580 640 570 690 620 760Z"/>
    <ellipse cx="500" cy="296" rx="196" ry="216" fill="#FFE39A" opacity=".18"/>
    ${leaf(260, -170, 1.6, '#2E4C47')}${leaf(790, -180, 1.7, '#2E4C47')}${leaf(520, -270, 1.7, '#3C5F58')}
    <path fill="#22363A" d="M-2000 716Q-900 690 200 708T3000 714V1500H-2000Z"/>
    <path fill="#6C7B79" d="M60 700l26 -64l58 -20l50 34l16 50zM812 706l30 -58l64 -22l46 38l14 42z"/><path fill="#4F5D5C" d="M144 616l50 34l16 50h-50zM906 626l46 38l14 42h-46z"/>`,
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
