// All music and effects are original and performed live by the browser, so there are no audio files.
// Each region has a short score; rain and wind follow the weather. Silent until the visitor turns it on.
import type { Mood } from '../world/regions.ts'

type Score = {
  key: number // the scale's home note, as a MIDI number
  step: number // seconds per step
  bar: (number | null)[] // which note of the chord each step plays; null rests
  chords: number[][] // semitones above the key
  voice: 'string' | 'bell'
  drum?: number[] // steps with a soft drum
  bass?: boolean
  pad: number
}
const major = [0, 4, 7, 12, 16], minor = [0, 3, 7, 12, 15]
const on = (chord: number[], root: number) => chord.map((n) => n + root)
const scores: Record<string, Score> = {
  cliff: { key: 50, step: 0.44, voice: 'string', bar: [0, null, 2, null, 4, null, 3, 1], chords: [minor, on(major, -4), on(major, 3), on(major, -2)], pad: 1 },
  castle: { key: 50, step: 0.31, voice: 'string', bar: [0, 2, 3, 4, 3, 2, 1, 2], chords: [major, on(major, -5), on(minor, -3), on(major, -7)], drum: [0, 5], bass: true, pad: 0.9 },
  grounds: { key: 55, step: 0.235, voice: 'string', bar: [0, 3, 2, 3, 1, 3, 2, 4], chords: [major, on(major, -7), major, on(major, -5)], drum: [0, 3, 6], bass: true, pad: 0.4 },
  sanctuary: { key: 53, step: 0.5, voice: 'bell', bar: [0, null, 2, 4, null, 3, null, null], chords: [[0, 4, 7, 11, 16], [2, 6, 9, 14, 18], on(minor, -3), [0, 4, 7, 11, 14]], pad: 1.2 },
  tavern: { key: 57, step: 0.2, voice: 'string', bar: [0, 2, 3, 4, 3, 2], chords: [minor, on(major, -2), minor, on(major, -7)], drum: [0, 3, 5], bass: true, pad: 0.35 },
  woods: { key: 52, step: 0.56, voice: 'string', bar: [0, null, null, 2, null, null, 1, null], chords: [minor, on(major, -4), minor, on(minor, -5)], drum: [0], pad: 1.3 },
  tower: { key: 59, step: 0.52, voice: 'bell', bar: [4, null, null, 2, null, 3, null, null], chords: [minor, on(major, -4), on(minor, 5), on(major, -2)], pad: 1.1 },
}
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Works with a live or an offline audio context; the offline one is how levels are tested. */
export const createEngine = (ctx: BaseAudioContext) => {
  const rate = ctx.sampleRate
  const out = ctx.createDynamicsCompressor(), music = ctx.createGain(), effects = ctx.createGain(), hall = ctx.createConvolver(), wet = ctx.createGain()
  out.threshold.value = -16
  out.ratio.value = 5
  music.gain.value = 0.8
  effects.gain.value = 0.9
  wet.gain.value = 0.32
  music.connect(out)
  effects.connect(out)
  hall.connect(wet).connect(out)
  music.connect(hall)
  effects.connect(hall)
  out.connect(ctx.destination)

  const noise = ctx.createBuffer(1, rate * 3, rate), hiss = noise.getChannelData(0)
  for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1
  const echo = ctx.createBuffer(2, rate * 2.4, rate)
  for (const side of [0, 1]) { const d = echo.getChannelData(side); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 }
  hall.buffer = echo

  // A plucked string: a burst of noise going round a loop as long as the note (Karplus-Strong)
  const strings = new Map<number, { buffer: AudioBuffer; tune: number }>()
  const string = (note: number) => {
    let made = strings.get(note)
    if (!made) {
      const loop = Math.round(rate / hertz(note) - 0.5), buffer = ctx.createBuffer(1, Math.floor(rate * 2.4), rate), d = buffer.getChannelData(0)
      let soft = 0
      for (let i = 0; i < loop; i++) d[i] = soft = soft * 0.45 + (Math.random() * 2 - 1) * 0.55
      const middle = d.subarray(0, loop).reduce((a, b) => a + b, 0) / loop
      for (let i = 0; i < loop; i++) d[i] -= middle
      for (let i = loop; i < d.length; i++) d[i] = (d[i - loop] + d[i - loop + 1]) * 0.4985
      for (let i = 0; i < 4000; i++) d[d.length - 1 - i] *= i / 4000
      strings.set(note, (made = { buffer, tune: hertz(note) / (rate / (loop + 0.5)) }))
    }
    return made
  }
  const shaped = (at: number, peak: number, attack: number, length: number, to: AudioNode) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    g.connect(to)
    return g
  }
  const pluck = (note: number, at: number, peak: number) => {
    const { buffer, tune } = string(note), source = ctx.createBufferSource(), g = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = tune
    g.gain.value = peak
    source.connect(g).connect(music)
    source.start(at)
  }
  const tone = (type: OscillatorType, from: number, to: number, at: number, peak: number, attack: number, length: number, into: AudioNode = effects) => {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, at)
    o.frequency.exponentialRampToValueAtTime(to, at + length)
    o.connect(shaped(at, peak, attack, length, into))
    o.start(at)
    o.stop(at + length + 0.02)
    return o
  }
  const bell = (note: number, at: number, peak: number, into: AudioNode = music) => {
    for (const [k, level, length] of [[1, 1, 2.4], [2.76, 0.32, 1.3], [5.4, 0.12, 0.6]]) tone('sine', hertz(note) * k, hertz(note) * k, at, peak * level, 0.006, length, into)
  }
  const air = (kind: BiquadFilterType, from: number, to: number, at: number, peak: number, attack: number, length: number, q = 1, into: AudioNode = effects) => {
    const source = ctx.createBufferSource(), f = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    f.type = kind
    f.Q.value = q
    f.frequency.setValueAtTime(from, at)
    f.frequency.exponentialRampToValueAtTime(to, at + length)
    source.connect(f).connect(shaped(at, peak * 2.4, attack, length, into)) // filtering takes most of the noise away
    source.start(at, Math.random() * 2)
    source.stop(at + length + 0.02)
  }
  const pad = (notes: number[], at: number, length: number, peak: number) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'
    f.frequency.value = 760
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(peak, at + length * 0.4)
    g.gain.linearRampToValueAtTime(0, at + length * 1.35) // overlaps the next chord, so regions melt into each other
    f.connect(g).connect(music)
    for (const note of notes) for (const cents of [-6, 6]) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = hertz(note)
      o.detune.value = cents
      o.connect(f)
      o.start(at)
      o.stop(at + length * 1.4)
    }
  }
  const drum = (at: number, peak: number) => { tone('sine', 128, 52, at, peak, 0.004, 0.24, music); air('lowpass', 900, 300, at, peak * 0.13, 0.003, 0.07, 1, music) }

  // Rain and wind never stop; the weather sets how loud they are
  const bed = (kind: BiquadFilterType, frequency: number, q: number) => {
    const source = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    source.buffer = noise
    source.loop = true
    f.type = kind
    f.frequency.value = frequency
    f.Q.value = q
    g.gain.value = 0
    source.connect(f).connect(g).connect(effects)
    source.start()
    return { g: g.gain, f: f.frequency }
  }
  const rain = bed('bandpass', 2600, 0.35), wind = bed('bandpass', 340, 0.9)

  let next = 0, step = 0, bars = 0, place = 'cliff', score = scores.cliff
  return {
    effects: {
      wing: (t: number) => air('bandpass', 260, 620, t, 0.09, 0.05, 0.26, 0.9),
      whoosh: (t: number) => air('bandpass', 260, 1700, t, 0.3, 0.3, 0.85, 0.8),
      roar: (t: number) => {
        for (const [from, to, peak] of [[118, 62, 0.34], [176, 88, 0.2], [61, 40, 0.3]]) { const o = tone('sawtooth', from, to, t, peak, 0.09, 1.15), shake = ctx.createOscillator(), depth = ctx.createGain(); shake.frequency.value = 27; depth.gain.value = 16; shake.connect(depth).connect(o.frequency); shake.start(t); shake.stop(t + 1.2) }
        air('bandpass', 900, 380, t, 0.3, 0.1, 1.1, 0.7)
      },
      thunder: (t: number) => { air('lowpass', 1500, 90, t, 0.5, 0.012, 0.5, 0.6); air('lowpass', 210, 60, t + 0.12, 0.85, 0.12, 2.7, 0.5) },
      land: (t: number) => { tone('sine', 96, 40, t, 0.5, 0.005, 0.4); air('lowpass', 700, 160, t, 0.25, 0.01, 0.45) },
      reveal: (t: number) => [62, 66, 69, 74, 78].forEach((note, i) => bell(note + 12, t + i * 0.09, 0.09, effects)),
      yes: (t: number) => { bell(79, t, 0.12, effects); bell(84, t + 0.11, 0.12, effects) },
      no: (t: number) => { tone('triangle', 196, 180, t, 0.26, 0.01, 0.2); tone('triangle', 147, 131, t + 0.17, 0.26, 0.01, 0.34) },
      horn0: (t: number) => horn([62, 69], t), horn1: (t: number) => horn([66, 74], t), horn2: (t: number) => horn([64, 71], t), horn3: (t: number) => horn([59, 67], t),
      pop: (t: number) => { tone('square', 420, 980, t, 0.09, 0.004, 0.12); bell(88, t + 0.05, 0.08, effects) },
      catch: (t: number) => tone('triangle', 700, 190, t, 0.2, 0.01, 0.2),
      stone: (t: number) => { tone('sine', 310, 170, t, 0.4, 0.002, 0.09); air('bandpass', 1900, 1100, t, 0.18, 0.002, 0.05) },
      paper: (t: number) => { air('highpass', 2400, 5200, t, 0.12, 0.05, 0.2); air('highpass', 3000, 1800, t + 0.16, 0.09, 0.04, 0.2) },
      caw: (t: number) => [0, 0.27].forEach((d) => { tone('sawtooth', 640, 470, t + d, 0.1, 0.02, 0.2); air('bandpass', 1500, 1100, t + d, 0.2, 0.02, 0.2, 3) }),
      fire: (t: number) => { air('lowpass', 300, 1500, t, 0.4, 0.25, 1.1); for (let i = 0; i < 7; i++) air('bandpass', 2600, 1700, t + 0.3 + i * 0.13 * Math.random(), 0.14, 0.002, 0.03, 2) },
    },
    /** Queues music up to a moment in time. A new region takes over at the next bar. */
    schedule(until: number) {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.06
      while (next < until) {
        if (step === 0) {
          score = scores[place] ?? scores.castle
          const chord = score.chords[bars % score.chords.length], length = score.step * score.bar.length
          pad(chord.slice(0, 3).map((n) => n + score.key), next, length, 0.05 * score.pad)
          if (score.bass) pluck(score.key + chord[0] - 12, next, 0.34)
          // now and then, a small phrase on top
          if (bars % 4 === 1 || bars % 4 === 3) for (let i = 0, n = 2 + (bars % 3); i < n; i++) (score.voice === 'bell' ? bell : pluck)(score.key + chord[2 + ((i * 2 + bars) % 3)] + 12, next + score.step * (2 + i * 2), score.voice === 'bell' ? 0.055 : 0.17)
        }
        const chord = score.chords[bars % score.chords.length], note = score.bar[step]
        const at = next + Math.random() * 0.012, touch = 0.75 + Math.random() * 0.25
        if (note !== null) (score.voice === 'bell' ? bell : pluck)(score.key + chord[note], at, (score.voice === 'bell' ? 0.075 : 0.27) * touch)
        if (score.drum?.includes(step)) drum(at, step ? 0.13 : 0.24)
        next += score.step
        step = (step + 1) % score.bar.length
        if (!step) bars++
      }
    },
    /** Where the dragon is, what the weather does there, and how fast it flies (0 to 1). */
    tune(region: string, mood: Mood, speed: number) {
      if (region !== place) { place = region; if (scores[region] && scores[region].bar.length <= step) step = 0 }
      const now = ctx.currentTime
      rain.g.setTargetAtTime(0.17 * mood.rain, now, 0.5)
      wind.g.setTargetAtTime(0.018 + 0.085 * speed + 0.03 * mood.stars, now, 0.4)
      wind.f.setTargetAtTime(280 + 260 * speed, now, 0.5)
    },
  }
  function horn(notes: number[], t: number) {
    notes.forEach((note, i) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2300, t + i * 0.16 + 0.1); f.connect(effects); tone('sawtooth', hertz(note), hertz(note), t + i * 0.16, 0.17, 0.03, i ? 0.5 : 0.17, f) })
  }
}

type Engine = ReturnType<typeof createEngine>
export type Effect = keyof Engine['effects']

let ctx: AudioContext | null = null, engine: Engine | null = null, timer = 0, playing = false, muffled = false

export const sound = {
  get on() { return playing },
  async toggle() {
    playing = !playing
    if (playing) {
      if (!ctx) { ctx = new AudioContext(); engine = createEngine(ctx) }
      await ctx.resume()
      timer = window.setInterval(() => { if (!muffled) engine!.schedule(ctx!.currentTime + 0.4) }, 100)
    } else {
      clearInterval(timer)
      await ctx?.suspend()
    }
  },
  play(effect: Effect) { if (playing && ctx) engine!.effects[effect](ctx.currentTime + 0.01) },
  tune(region: string, mood: Mood, speed: number) { if (playing) engine!.tune(region, mood, speed) },
}
document.addEventListener('visibilitychange', () => {
  muffled = document.hidden
  if (playing) void (document.hidden ? ctx?.suspend() : ctx?.resume())
})
