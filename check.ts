// Checks the content and the kingdom before every build. `npm run build` stops if something is wrong.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { contact, live, owner, projects, skills } from './src/data/portfolio.ts'
import { esc, plainList } from './src/ui/plain-list.ts'
import kitchen from './src/rooms/pictures/kitchen/places.json' with { type: 'json' }
import { WORLD, art, moodAt, places, regionAt, regions } from './src/world/regions.ts'

const source = readFileSync('src/data/portfolio.ts', 'utf8')
const html = plainList()
const shown = html.replace(/<[^>]+>/g, ' ')

assert.deepEqual(live([{ n: 1, todo: true }, { n: 2 }]), [{ n: 2 }], 'todo entries must be dropped')
assert.doesNotMatch(html, /todo|undefined/i, 'unconfirmed content is showing')

for (const p of projects) {
  assert(p.description && p.tech.length && p.repo, `${p.name} needs a description, tech list and repo`)
  for (const part of [`id="${p.id}"`, p.name, p.description, p.tech.join(', '), p.repo, p.demo ?? ''])
    assert(html.includes(part.startsWith('id=') ? part : esc(part)), `${p.name} is missing: ${part}`)
}
for (const s of skills) {
  assert(html.includes(`<dt>${esc(s.name)}</dt>`), `missing skill: ${s.name}`)
  for (const id of s.usedIn) assert(projects.some((p) => p.id === id), `${s.name} points to a hidden project: ${id}`)
}
for (const text of [owner.education, contact.github, contact.linkedin]) assert(html.includes(esc(text)), `missing: ${text}`)
assert(!html.includes(contact.email), 'the email address is copied by a button, not written on the page')

assert.doesNotMatch(source, /\d(?:[\s().-]*\d){9,}/, 'this looks like a phone number')
// Extra rules that stay on this computer, if there are any: [pattern, reason] pairs
const local = 'check.local.json'
if (existsSync(local)) for (const [pattern, reason] of JSON.parse(readFileSync(local, 'utf8'))) assert.doesNotMatch(shown, new RegExp(pattern, 'i'), reason)

// The kingdom: regions join up, every project can be visited, and light changes gradually while flying.
regions.forEach((r, i) => assert.equal(r.x, i ? regions[i - 1].x + regions[i - 1].width : 0, `gap before ${r.name}`))
assert.equal(regions.at(-1)!.x + regions.at(-1)!.width, WORLD.width, 'regions do not fill the world')
for (const p of projects) assert(places.some((place) => place.id === p.id), `${p.name} has no landing place`)
for (const { id } of places) assert(existsSync(`src/rooms/${id}.ts`), `${id} has no room`)
assert.equal(kitchen.jars[0], skills.length, 'the kitchen picture has one jar for each skill: change JARS in art/room_kitchen.py and make the pictures again')
for (const { file } of art) assert(existsSync(`src/world/models/${file}.bin`), `missing landmark: ${file}`)
const paint = (x: number) => { const m = moodAt(x); return [...m.sky, m.cloud, m.far, m.hills, m.near, m.ground].flat() }
for (let x = 0; x < WORLD.width; x += 10) {
  const now = paint(x), next = paint(x + 10), jump = Math.max(...now.map((v, i) => Math.abs(v - next[i])))
  assert(now.every(Number.isFinite) && jump < 12, `hard colour cut near x ${x} (${regionAt(x).name}): ${jump.toFixed(0)}`)
}

console.log(`Content rules pass: ${projects.length} projects, ${skills.length} skills, ${places.length} places.`)
