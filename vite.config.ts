import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { owner, projects } from './src/data/portfolio.ts'
import { esc, plainList } from './src/ui/plain-list.ts'

const art = (path: string) => readFileSync(`src/${path}.svg`, 'utf8')

export default defineConfig({
  plugins: [
    {
      name: 'fill-page',
      transformIndexHtml(html, { bundle = {} }) {
        const slots: Record<string, string> = {
          // Link previews need a full address. Vercel sets this during its builds; the fallback is for local ones.
          site: process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost:4173',
          name: esc(owner.name),
          headline: esc(owner.headline),
          summary: esc(`${owner.education}. Projects: ${projects.map((p) => p.name).join(', ')}.`),
          // The cliff is the same drawing the flight uses, with the sleeping dragon added on top.
          openingArt: art('scenes/opening-sky') + art('world/places/cliff').replace('<svg', '<svg class="cliff" preserveAspectRatio="xMaxYMax slice"').replace('</svg>', art('scenes/sleeping-dragon') + '</svg>'),
          plainList: plainList(),
        }
        const filled = html.replace(/{{(\w+)}}/g, (_, slot) => {
          if (!(slot in slots)) throw new Error(`index.html asks for an unknown slot: ${slot}`)
          return slots[slot]
        })
        // Fetch the code and the models for the first flight along with the page, instead of piece by piece afterwards.
        const chunks = Object.values(bundle).filter((file) => file.type === 'chunk'), first = new Set<string>()
        const add = (file: string) => { if (!first.has(file)) { first.add(file); chunks.find((c) => c.fileName === file)?.imports.forEach(add) } }
        for (const { name, fileName, isEntry } of chunks) if (!isEntry && ['game', 'wake'].includes(name)) add(fileName)
        const models = Object.keys(bundle).filter((file) => /\/(castle|dragon|nature)-[^/]*\.(bin|webp)$/.test(file))
        const link = (attrs: Record<string, string | true>) => ({ tag: 'link', attrs: { crossorigin: true, fetchpriority: 'low', ...attrs }, injectTo: 'head' as const })
        return { html: filled, tags: [...[...first].map((file) => link({ rel: 'modulepreload', href: '/' + file })), ...models.map((file) => link({ rel: 'preload', as: 'fetch', href: '/' + file }))] }
      },
      // Entries marked `todo` must not reach the live site, not even unseen inside its code.
      generateBundle(_, bundle) {
        const hidden = [...readFileSync('src/data/portfolio.ts', 'utf8').matchAll(/name: '([^']+)'[^\n]*todo: true/g)].map(([, name]) => name)
        for (const file of Object.values(bundle)) {
          const text = file.type === 'chunk' ? file.code : String(file.source)
          for (const name of hidden) if (text.includes(name)) this.error(`${name} is not confirmed yet, but would ship in ${file.fileName}`)
        }
      },
    },
  ],
})
