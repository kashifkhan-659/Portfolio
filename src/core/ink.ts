// Turns a coloured SVG drawing into its uncoloured ink version: same shapes, parchment fills, brown lines.
// Drawings follow two rules so this stays simple: fills are plain six-digit hex colours, and anything with
// a stroke has fill="none". Mark light, glow and shadow shapes data-ink="none" to leave them out.
const LINE = '#8A7758'
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const lightness = (hex: string) => channels(hex).reduce((sum, c, i) => sum + c * [0.3, 0.59, 0.11][i], 0)
const mix = (a: string, b: string, t: number) =>
  '#' + channels(a).map((c, i) => Math.round(c + (channels(b)[i] - c) * t).toString(16).padStart(2, '0')).join('')

export const toInk = (svg: string) => {
  const drawn = svg.replace(/<(\w+)[^>]*data-ink="none"[^>]*(\/>|>[\s\S]*?<\/\1>)/g, '')
  const shades = [...drawn.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((m) => lightness(m[1]))
  const dark = Math.min(...shades), range = Math.max(...shades) - dark || 1
  return drawn
    .replace(/stroke="#[0-9a-f]{6}"/gi, `stroke="${LINE}"`)
    .replace(/fill="(#[0-9a-f]{6})"/gi, (_, hex) => {
      const t = (lightness(hex) - dark) / range
      return `fill="${t < 0.2 ? 'url(#ink-dark)' : t < 0.52 ? 'url(#ink-shade)' : mix('#E9DDBD', '#F3EAD2', t)}" stroke="${LINE}"`
    })
    .replace(/<svg([^>]*)>/, `<svg$1 stroke-width="2.2" stroke-linejoin="round"><defs>${['shade', 'dark'].map((name, i) => `
      <pattern id="ink-${name}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)">
        <path fill="${['#EADDBB', '#DCC99C'][i]}" d="M0 0h7v7H0z"/><path fill="none" stroke="${LINE}" stroke-width="${[1, 1.7][i]}" d="M0 3.5h7"/>
      </pattern>`).join('')}</defs>`)
}
