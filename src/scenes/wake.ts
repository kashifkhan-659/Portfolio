import gsap from 'gsap'
import { sound } from '../audio/sound.ts'

/** Puts the opening back as it was. */
export const settle = (page: HTMLElement) =>
  gsap.set(gsap.utils.selector(page)('.title > *, #wake, .scene, .sleeper, .sleeper-head, .sleeper-head .jaw, .roar, .roar path'), { clearProps: 'all' })

/**
 * The dragon on the page raises its head and roars. It runs on its own, so the game can get ready behind it.
 * Any press skips ahead. Resolves to false if the visitor chose the list instead.
 */
export const roar = async (page: HTMLElement) => {
  const find = gsap.utils.selector(page), head = find('.sleeper-head'), jaw = find('.sleeper-head .jaw'), waves = find('.roar path')
  const show = gsap.timeline()
    .to(find('.title > :not(.actions), #wake'), { autoAlpha: 0, duration: 0.35 })
    .to(head, { rotation: 5, svgOrigin: '505 275', duration: 0.3, ease: 'power2.inOut' }, 0.05)
    .to(head, { rotation: -26, y: -30, svgOrigin: '505 275', duration: 0.6, ease: 'power3.out' })
    .to(jaw, { rotation: 26, svgOrigin: '560 288', duration: 0.14, ease: 'power3.out' }, '-=0.12')
    .call(() => sound.play('roar'), [], '<')
    .set(find('.roar'), { visibility: 'visible' }, '<')
    .fromTo(waves, { autoAlpha: 1, x: -46 }, { autoAlpha: 0, x: 34, duration: 0.75, ease: 'power2.out', stagger: 0.14 }, '<')
    .fromTo(find('.scene'), { x: -5 }, { x: 5, duration: 0.06, ease: 'none', yoyo: true, repeat: 11 }, '<')
    .to(jaw, { rotation: 4, svgOrigin: '560 288', duration: 0.2, ease: 'power2.in' }, '<0.72')
    .to(find('.sleeper'), { scaleY: 0.88, transformOrigin: '50% 100%', duration: 0.24, ease: 'power2.inOut' }, '<')
  const list = find('.actions a')[0] as HTMLElement
  let stays = true
  const skip = (e?: Event) => { if (e?.target !== list) show.progress(1) }, leave = () => { stays = false; skip() }
  list.addEventListener('click', leave)
  addEventListener('pointerdown', skip)
  addEventListener('keydown', skip)
  await show
  list.removeEventListener('click', leave)
  removeEventListener('pointerdown', skip)
  removeEventListener('keydown', skip)
  if (!stays) settle(page)
  return stays
}
