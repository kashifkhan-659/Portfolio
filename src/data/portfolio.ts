// The single source for what the site says. The game and the plain list both read this file.
// Mark an entry `todo: true` to keep it off the site until it is confirmed.
export const live = <T extends { todo?: true }>(entries: T[]) => entries.filter((entry) => !entry.todo)

export type ProjectId =
  | 'raasta' | 'gymsync' | 'celer-sanitas' | 'tumblepop' | 'outbreak-watch' | 'chess-op5' | 'papertrail'

export type Project = {
  id: ProjectId // also the URL hash, such as #raasta
  name: string
  alias?: string
  award?: string
  /** A few words for the card shown while flying past. */
  tagline: string
  description: string
  tech: string[]
  repo: string
  demo?: string
  todo?: true
}

export const owner = {
  name: 'Muhammad Kashif Khan',
  headline: 'Seeking a software and AI/ML internship',
  education: 'BS Computer Science, FAST-NUCES Islamabad, expected 2029',
}

const github = 'https://github.com/kashifkhan-659'

export const contact = {
  email: 'muhammadkashif9013@gmail.com',
  github,
  linkedin: 'https://www.linkedin.com/in/m-kashif-5699b7287/',
}

// In flight order, most important first.
export const projects = live<Project>([
  {
    id: 'raasta',
    name: 'Raasta',
    award: '1st place, GDG on Campus COMSATS Lahore Hackathon',
    tagline: 'From Matric to university',
    description:
      'Helps Pakistani students go from Matric to university: 15+ universities, entry tests, scholarships, and an aggregate calculator where every number shows its source. Built in 2 days.',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Groq'],
    repo: `${github}/Raasta`,
    demo: 'https://raasta-topaz-rho.vercel.app',
  },
  {
    id: 'gymsync',
    name: 'GymSync',
    tagline: 'Desktop app for running a gym',
    description:
      'Desktop app for running a gym: memberships, workouts, trainer plans, front desk and reports.',
    tech: ['Java Swing', 'SQLite'],
    repo: `${github}/GymSync`,
  },
  {
    id: 'celer-sanitas',
    name: 'Celer Sanitas',
    tagline: 'Pre-visit patient intake',
    description:
      'Pre-visit patient intake with a body map. It gives the doctor a structured summary and does not diagnose.',
    tech: ['React', 'Node.js', 'Express', 'Firestore', 'Groq'],
    repo: `${github}/Celer-Sanitas`,
  },
  {
    id: 'tumblepop',
    name: 'TumblePop',
    tagline: 'Arcade game',
    description: 'Arcade game: vacuum up enemies and throw them.',
    tech: ['C++', 'SFML'],
    repo: `${github}/TumblePop`,
  },
  {
    id: 'outbreak-watch',
    name: 'OutBreak-Watch',
    tagline: 'Early warning for disease outbreaks',
    description:
      'Early warning for disease outbreaks in District Rawalpindi, built for AISeekho Builders Day.',
    tech: ['Flutter', 'Firestore', 'Gemini'],
    repo: `${github}/OutBreak-Watch`,
  },
  {
    id: 'chess-op5',
    name: 'Chess_OP5',
    alias: 'Gambit',
    tagline: '“Gambit”, chess in the browser',
    description: 'Chess in the browser, with four computer levels and online play by room code.',
    tech: ['C++ compiled to WebAssembly', 'JavaScript', 'Firebase'],
    repo: `${github}/Chess_OP5`,
    demo: 'https://chess-op-5.vercel.app',
  },
  {
    id: 'papertrail',
    name: 'PaperTrail',
    tagline: 'Documents with version control',
    description:
      'Terminal document explorer with version control: save, fork, merge and search, using data structures written from scratch.',
    tech: ['C++17'],
    repo: `${github}/PaperTrail--DSA`,
  },
])

// One entry per skill, because each becomes one jar on the kitchen shelves.
export const skills: { name: string; usedIn: ProjectId[] }[] = [
  { name: 'C++', usedIn: ['chess-op5', 'papertrail', 'tumblepop'] },
  { name: 'Java', usedIn: ['gymsync'] },
  { name: 'TypeScript', usedIn: ['raasta'] },
  { name: 'Next.js', usedIn: ['raasta'] },
  { name: 'JavaScript', usedIn: ['celer-sanitas', 'chess-op5'] },
  { name: 'React', usedIn: ['celer-sanitas'] },
  { name: 'Node.js', usedIn: ['celer-sanitas'] },
  { name: 'Express', usedIn: ['celer-sanitas'] },
  { name: 'Tailwind CSS', usedIn: ['raasta', 'celer-sanitas'] },
  { name: 'Flutter', usedIn: ['outbreak-watch'] },
  { name: 'Dart', usedIn: ['outbreak-watch'] },
  { name: 'Firebase', usedIn: ['celer-sanitas', 'chess-op5', 'outbreak-watch'] },
  { name: 'SQLite', usedIn: ['gymsync'] },
  { name: 'WebAssembly', usedIn: ['chess-op5'] },
  { name: 'AI APIs (Groq, Gemini)', usedIn: ['raasta', 'celer-sanitas', 'outbreak-watch'] },
]

// PURE lets the build leave this out of the game's code, which does not use it.
export const experience = /* @__PURE__ */ live<{ name: string; description: string; todo?: true }>([])
