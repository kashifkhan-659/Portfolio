const $ = (id: string) => document.getElementById(id)!

let game: ReturnType<typeof load> | undefined
const load = async () => {
  const { createGame } = await import('./core/game.ts')
  const made = await createGame(opening, (entry) => { if (sounding) void toggleSound(); history.replaceState(null, '', '#' + entry); $(entry).scrollIntoView({ behavior: 'instant' }) })
  if (location.search === '?debug') Object.assign(window, { kingdom: made.debug })
  return made
}

const page = document.documentElement, opening = document.querySelector<HTMLElement>('.opening')!

// The dragon opens an eye and watches the cursor, or a finger once it taps. Left alone, it dozes off again.
let doze = 0
const ready = async () => game?.catch(() => undefined)
const watch = async ({ clientX: x, clientY: y }: PointerEvent) => {
  clearTimeout(doze)
  doze = setTimeout(async () => { page.classList.remove('watching'); (await ready())?.watch(null) }, 6000)
  page.classList.add('watching')
  ;(await ready())?.watch({ x, y })
}
opening.addEventListener('pointermove', watch)
opening.addEventListener('pointerdown', watch)

// Get the game ready as soon as the page has painted, unless the visitor is saving data. Until then a still picture
// of the same scene is shown.
const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const linked = location.hash.slice(1), visiting = ['raven-tower', 'kitchen'].includes(linked) || document.querySelector('article[id="' + CSS.escape(linked) + '"]')
if (!saving && !visiting) requestAnimationFrame(() => setTimeout(() => { if (!game) { game = load(); game.then((made) => { if (!page.classList.contains('awake')) made.doze() }, () => {}) } }))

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
  if (page.classList.contains('awake')) return // a double click
  page.classList.add('awake')
  scrollTo(0, 0)
  const patience = setTimeout(() => { $('wake-note').textContent = 'The dragon is waking up…' }, 500)
  let left = false // for the list, while the game was still loading
  const list = opening.querySelector('.actions a')!, leave = () => { left = true }
  list.addEventListener('click', leave)
  try {
    const made = await (game ??= load())
    clearTimeout(patience)
    $('wake-note').textContent = ''
    list.removeEventListener('click', leave)
    if (left) made.doze(); else await made.fly()
  } catch (error) {
    clearTimeout(patience)
    console.warn(error)
    $('wake-note').textContent = 'This browser cannot show the flight. Everything is in the list below.'
  } finally {
    page.classList.remove('awake')
  }
})

// A link such as #raasta opens that place in the game. Without the game, the browser shows its list entry.
if (visiting) (game = load()).then((made) => made.visit(linked as Parameters<typeof made.visit>[0])).catch(console.warn)

$('copy-email').addEventListener('click', async () => {
  const email = document.querySelector('.email')!.textContent!
  try {
    await navigator.clipboard.writeText(email)
    $('copy-note').textContent = 'Email copied.'
  } catch {
    $('copy-note').textContent = `Copying is blocked in this browser. The address is ${email}`
  }
})
