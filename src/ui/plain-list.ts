// The plain list as an HTML string. vite.config.ts writes it into index.html at build time,
// so it works without JavaScript and search engines can read it.
import { contact, experience, owner, projects, skills, type Project } from '../data/portfolio.ts'

export const esc = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`)

const link = (href: string, label: string, about = '') =>
  `<a href="${esc(href)}">${label}${about && `<span class="sr-only"> for ${esc(about)}</span>`}</a>`

const entry = (p: Project) => `
  <article class="row" id="${p.id}">
    <h3>${esc(p.name)}${p.alias ? ` <span class="alias">“${esc(p.alias)}”</span>` : ''}</h3>
    <div>
      ${p.award ? `<p class="award">${esc(p.award)}</p>` : ''}
      <p>${esc(p.description)}</p>
      <p class="quiet">${esc(p.tech.join(', '))}</p>
      <p class="links">
        ${p.demo ? link(p.demo, 'Open live site', p.name) : ''}
        ${link(p.repo, 'Code on GitHub', p.name)}
      </p>
    </div>
  </article>`

const nameOf = (id: string) => projects.find((p) => p.id === id)?.name

export const plainList = () => `
  <header class="intro">
    <p>${esc(owner.education)}</p>
    <nav aria-label="Plain list">
      <a href="#projects">Projects</a>
      <a href="#skills">Skills</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>

  <section id="projects">
    <h2 class="sr-only">Projects</h2>${projects.map(entry).join('')}
  </section>
${experience.length ? `
  <section class="row" id="experience">
    <h2>Experience</h2>
    <dl>${experience.map((e) => `<div><dt>${esc(e.name)}</dt><dd>${esc(e.description)}</dd></div>`).join('')}</dl>
  </section>` : ''}
  <section class="row" id="skills">
    <h2>Skills</h2>
    <dl>${skills.map((s) => `
      <div><dt>${esc(s.name)}</dt><dd>${esc(s.usedIn.map(nameOf).filter(Boolean).join(', '))}</dd></div>`).join('')}
    </dl>
  </section>

  <section id="contact">
    <h2>Contact</h2>
    <p class="email"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p>
    <p class="links">
      <button type="button" id="copy-email">Copy email</button>
      ${link(contact.github, 'GitHub')}
      ${link(contact.linkedin, 'LinkedIn')}
    </p>
    <p role="status" id="copy-note"></p>
  </section>`
