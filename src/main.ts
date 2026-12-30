const $ = (id: string) => document.getElementById(id)!

let game: ReturnType<typeof load> | undefined
const load = async () => {
  const { createGame } = await import('./core/game.ts')
  const made = await createGame((entry) => { if (sounding) void toggleSound(); history.replaceState(null, '', '#' + entry); $(entry).scrollIntoView({ behavior: 'instant' }) })
  if (location.search === '?debug') Object.assign(window, { kingdom: made.debug })
  return made
}

const page = document.documentElement, opening = document.querySelector<HTMLElement>('.opening')!

// The dragon opens an eye and watches the cursor, or a finger once it taps. Left alone, it dozes off again.
const eye = opening.querySelector('.eye-closed')!, pupil = opening.querySelector<SVGElement>('.pupil')!
let doze = 0
const watch = ({ clientX, clientY }: PointerEvent) => {
  const box = eye.getBoundingClientRect(), dx = clientX - box.x - box.width / 2, dy = clientY - box.y - box.height / 2
  const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 160)
  pupil.style.transform = `translate(${(dx / far) * 14 * pull}px, ${(dy / far) * 4 * pull}px)`
  page.classList.add('watching')
  clearTimeout(doze)
  doze = setTimeout(() => page.classList.remove('watching'), 6000)
}
opening.addEventListener('pointermove', watch)
opening.addEventListener('pointerdown', watch)

// Get the game ready while the visitor reads, so waking the dragon is instant.
addEventListener('load', () => setTimeout(() => { game ??= load(); game.catch(() => {}) }, 900))

// Sound stays off until asked for; its code is only fetched then.
let sounding = false
const toggleSound = async () => {
  const { sound } = await import('./audio/sound.ts')
  await sound.toggle()
  sounding = sound.on
  $('sound').textContent = sounding ? 'Sound off' : 'Sound on'
}
$('sound').addEventListener('click', toggleSound)

$('wake').addEventListener('click', async () => {
  page.classList.add('awake')
  try {
    await (await (game ??= load())).wake(opening)
  } catch (error) {
    console.warn(error)
    $('wake-note').textContent = 'This browser cannot show the flight. Everything is in the list below.'
  }
  page.classList.remove('awake')
})

// A link such as #raasta opens that place in the game. Without the game, the browser shows its list entry.
const linked = location.hash.slice(1)
if (['raven-tower', 'kitchen'].includes(linked) || document.querySelector('article[id="' + CSS.escape(linked) + '"]'))
  (game = load()).then((made) => made.visit(linked as Parameters<typeof made.visit>[0])).catch(console.warn)

$('copy-email').addEventListener('click', async () => {
  const email = document.querySelector('.email')!.textContent!
  try {
    await navigator.clipboard.writeText(email)
    $('copy-note').textContent = 'Email copied.'
  } catch {
    $('copy-note').textContent = `Copying is blocked in this browser. The address is ${email}`
  }
})
