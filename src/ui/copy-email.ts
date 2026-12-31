import { contact } from '../data/portfolio.ts'

/** Makes a button copy the email address. The address itself is shown only if the browser refuses to copy it. */
export const copiesEmail = (button: HTMLElement, note: HTMLElement) => {
  const text = button.textContent
  let back = 0
  button.addEventListener('click', async () => {
    clearTimeout(back)
    try {
      await navigator.clipboard.writeText(contact.email)
      button.textContent = note.textContent = 'Email copied' // the note is what screen readers announce
      note.className = 'copy-note sr-only'
      back = setTimeout(() => { button.textContent = text; note.textContent = '' }, 2000)
    } catch {
      button.textContent = text
      note.className = 'copy-note'
      note.replaceChildren('Copying is blocked in this browser. The address is ', Object.assign(document.createElement('b'), { textContent: contact.email }))
    }
  })
}
