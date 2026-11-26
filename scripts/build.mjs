// Builds everything in /assets (header, footer, project cards, tech chips, GB Nodes card)
// in one black-and-red theme, then rewrites the stack block in README.md between the
// <!-- stack --> markers. Text is converted to outlines (Quantico) so it renders the same
// for every visitor instead of falling back to a system font.
//
//   npm install
//   npm run build
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const font = (file) => opentype.loadSync(path.join(root, 'scripts/fonts', file))

// Quantico (Google Fonts, OFL) for everything drawn into the SVGs.
const FONTS = {
  bold: font('Quantico-Bold.ttf'),
  semibold: font('Quantico-Bold.ttf'),
  medium: font('Quantico-Regular.ttf'),
  mono: font('Quantico-Regular.ttf'),
}

// ---- edit these -----------------------------------------------------------
const COPY = {
  logo: 'assets/logo.png', // square image, shown in a circle top-left of the header
  name: 'Bummble Bee',
  site: 'github.com/Bummblebeedev',
  // [word] is drawn hollow in red, {word} is filled red.
  headline: ['I build [full-stack]', 'web apps, from the', 'database to the UI{.}'],
  ticker: ['Full-stack web apps', 'React and Next.js', 'APIs and realtime', 'Databases', 'Mobile apps', 'Desktop tools', 'AI and automation'],
  tickerSeconds: 46,
}

// Project cards, written to assets/projects/<file>.svg
const PROJECTS = [
  {
    file: 'lyricsoverlay',
    name: 'LyricsOverlay',
    kind: 'WINDOWS APP',
    text: 'Word-by-word synced lyrics on your desktop, a beat-reactive edge light and a glass player with Apple Music-style lyrics.',
    tags: ['C#', 'JavaScript', 'CSS'],
  },
  {
    file: 'netwatch',
    name: 'NetWatch',
    kind: 'NETWORK MONITOR',
    text: 'Per-app network traffic and bandwidth monitor for Windows, with a native C/C++ engine and a React interface.',
    tags: ['C', 'C++', 'React'],
  },
]

// [label, icon] per group. Icons are simple-icons slugs from scripts/icons.json,
// or one of the hand-drawn glyphs in CUSTOM further down.
const STACK = [
  ['Languages', [['TypeScript', 'typescript'], ['JavaScript', 'javascript'], ['Python', 'python'], ['Dart', 'dart'], ['Lua', 'lua'], ['C#', 'dotnet']]],
  ['Frontend', [['React', 'react'], ['Next.js', 'nextdotjs'], ['Tailwind CSS', 'tailwindcss'], ['Vite', 'vite'], ['shadcn/ui', 'shadcnui'], ['GSAP', 'greensock'], ['Motion', 'framer'], ['Lenis', 'lenis'], ['Three.js', 'threedotjs']]],
  ['Backend', [['Node.js', 'nodedotjs'], ['Bun', 'bun'], ['Hono', 'hono'], ['Express', 'express'], ['FastAPI', 'fastapi'], ['Socket.IO', 'socketdotio'], ['GraphQL', 'graphql'], ['Zod', 'zod'], ['Better Auth', 'betterauth']]],
  ['Data', [['PostgreSQL', 'postgresql'], ['Drizzle', 'drizzle'], ['Prisma', 'prisma'], ['Payload CMS', 'payloadcms'], ['MongoDB', 'mongodb'], ['MySQL', 'mysql'], ['Redis', 'redis'], ['Supabase', 'supabase'], ['Firebase', 'firebase'], ['PocketBase', 'pocketbase']]],
  ['Mobile and desktop', [['Flutter', 'flutter'], ['React Native', 'react'], ['Expo', 'expo'], ['Capacitor', 'capacitor'], ['Electron', 'electron'], ['.NET', 'dotnet']]],
  ['Game and creative', [['Discord.js', 'discorddotjs'], ['Godot', 'godotengine'], ['Unity', 'unity'], ['Blender', 'blender'], ['Remotion', 'remotion'], ['Rive', 'rive']]],
  ['AI and automation', [['Claude', 'claude'], ['Gemini', 'googlegemini'], ['Playwright', 'playwright'], ['Puppeteer', 'puppeteer']]],
  ['Shipping', [['Linux', 'linux'], ['Docker', 'docker'], ['Caddy', 'caddy'], ['PM2', 'pm2'], ['Vercel', 'vercel'], ['Railway', 'railway'], ['GitHub', 'github'], ['Git', 'git'], ['pnpm', 'pnpm'], ['Vitest', 'vitest']]],
]

// 'brand': each icon in its own brand colour (as on the original profile).
// 'red': every icon in the accent red.
const ICON_COLOR = 'brand'

const PARTNER = {
  image: 'assets/gbnodes.png',
  line: 'FiveM, game, web, bot and Minecraft hosting',
  note: 'NETWORK ASN  AS213574',
}

const C = {
  bg: '#050505',
  border: '#2b0b0d',
  text: '#f5f5f5',
  soft: '#8c8c8c',
  red: '#e5161d',
  redDim: '#a3171c',
  line: '#2a0c0e',
  chip: '#0a0a0a',
  chipBorder: '#3b1215',
  chipText: '#ededed',
}
// ---------------------------------------------------------------------------

const W = 1280
const PAD = 72
const n = (v) => Number(v.toFixed(1))
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const width = (str, f, size, tracking = 0) => f.getAdvanceWidth(str, size, { kerning: true, letterSpacing: tracking })
const outline = (str, f, size, x, y, tracking = 0) => f.getPath(str, x, y, size, { kerning: true, letterSpacing: tracking }).toPathData(1)

function text(str, { font, size, x, y, fill, tracking = 0, align = 'left' }) {
  const w = width(str, font, size, tracking)
  const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x
  return `<path fill="${fill}" d="${outline(str, font, size, left, y, tracking)}"/>`
}

// Greedy word wrap to a pixel width.
function wrap(str, f, size, max) {
  const lines = []
  let cur = ''
  for (const word of str.split(' ')) {
    const next = cur ? `${cur} ${word}` : word
    if (cur && width(next, f, size) > max) {
      lines.push(cur)
      cur = word
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines
}

/* ----------------------------------------------------------------- header */

// One headline line; [bracketed] words are hollow red, {braced} words solid red.
function line(str, { size, x, y, tracking }) {
  let out = ''
  let cx = x
  for (const part of str.split(/(\[[^\]]+\]|\{[^}]+\})/).filter(Boolean)) {
    const hollow = part.startsWith('[')
    const red = part.startsWith('{')
    const word = hollow || red ? part.slice(1, -1) : part
    const d = outline(word, FONTS.bold, size, cx, y, tracking)
    out += hollow
      ? `<path fill="none" stroke="${C.red}" stroke-width="2.6" stroke-linejoin="round" d="${d}"/>`
      : `<path fill="${red ? C.red : C.text}" d="${d}"/>`
    cx += width(word, FONTS.bold, size, tracking)
  }
  return out
}

// Where the white mark sits inside logo.png (centre of its bounding box, as a fraction
// of the image), so it can be centred in the badge. lift moves it up (negative = down):
// a downward triangle is heavy at the top, so it sits a little low to look centred.
const LOGO = { size: 94, markX: 96 / 192, markY: 106.5 / 192, lift: -4 }

function header() {
  const H = 580
  const BAND = 62 // ticker strip along the bottom edge
  const TRACK = -0.05
  const plain = COPY.headline.map((l) => l.replace(/[[\]{}]/g, ''))
  // size the headline so its widest line spans the card
  const size = Math.min(124, ...plain.map((l) => (124 * (W - PAD * 2)) / width(l, FONTS.bold, 124, TRACK)))
  const lead = size * 0.98
  const first = 134 + size * 0.86

  // ticker: one cycle of the phrase list, repeated and slid left by one cycle
  const TS = 17
  const TT = 0.16
  let tx = 0
  let words = ''
  let dots = ''
  for (const item of COPY.ticker) {
    const label = item.toUpperCase()
    words += outline(label, FONTS.mono, TS, tx, 0, TT)
    tx += width(label, FONTS.mono, TS, TT) + 30
    dots += `M${n(tx)} -6.2a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z`
    tx += 6 + 30
  }
  const span = n(tx)
  const copies = Math.ceil(W / span) + 2

  const label = `${COPY.name}. ${plain.join(' ')}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<defs>
<clipPath id="card"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="23"/></clipPath>
<radialGradient id="glow" cx="1" cy="0" r="1"><stop offset="0" stop-color="${C.red}" stop-opacity=".22"/><stop offset=".55" stop-color="${C.red}" stop-opacity=".04"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
<linearGradient id="edge" x1="0" x2="1"><stop offset="0" stop-color="#000"/><stop offset=".09" stop-color="#fff"/><stop offset=".91" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<linearGradient id="rule" x1="0" x2="1"><stop offset="0" stop-color="${C.red}" stop-opacity="0"/><stop offset=".5" stop-color="${C.red}"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></linearGradient>
<mask id="fade"><rect y="${H - BAND}" width="${W}" height="${BAND}" fill="url(#edge)"/></mask>
<path id="t" d="${words}"/>
<path id="d" d="${dots}"/>
</defs>
<style>
.run{animation:run ${COPY.tickerSeconds}s linear infinite}
@keyframes run{to{transform:translateX(-${span}px)}}
.pulse{animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.run,.pulse{animation:none}}
</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>
<g clip-path="url(#card)"><rect width="${W}" height="${H}" fill="url(#glow)"/></g>
<clipPath id="logo"><circle cx="${PAD + 28}" cy="78" r="28"/></clipPath>
<image href="data:image/png;base64,${fs.readFileSync(path.join(root, COPY.logo)).toString('base64')}" x="${n(PAD + 28 - LOGO.size * LOGO.markX)}" y="${n(78 - LOGO.size * LOGO.markY - LOGO.lift)}" width="${LOGO.size}" height="${LOGO.size}" clip-path="url(#logo)"/>
<circle cx="${PAD + 28}" cy="78" r="28.5" fill="none" stroke="${C.red}" stroke-width="1.5"/>
${text(COPY.name, { font: FONTS.semibold, size: 24, x: PAD + 72, y: 86.5, fill: C.text, tracking: -0.03 })}
<circle class="pulse" cx="${n(W - PAD - width(COPY.site, FONTS.mono, 18) - 18)}" cy="78.5" r="5" fill="${C.red}"/>
${text(COPY.site, { font: FONTS.mono, size: 18, x: W - PAD, y: 84.5, fill: C.soft, align: 'right' })}
${COPY.headline.map((l, i) => line(l, { size, x: PAD - 5, y: n(first + i * lead), tracking: TRACK })).join('\n')}
<g clip-path="url(#card)">
<rect x="0" y="${H - BAND}" width="${W}" height="1.5" fill="url(#rule)"/>
<g mask="url(#fade)"><g class="run">
${Array.from({ length: copies }, (_, i) => `<use href="#t" fill="${C.soft}" x="${n(PAD + (i - 1) * span)}" y="${H - BAND / 2 + 6}"/><use href="#d" fill="${C.red}" x="${n(PAD + (i - 1) * span)}" y="${H - BAND / 2 + 6}"/>`).join('')}
</g></g>
</g>
</svg>
`
}

/* ----------------------------------------------------------------- footer */

// Closing mark: the name set huge and hollow in red, fading out toward the bottom edge.
function footer() {
  const TRACK = -0.055
  const size = (300 * (W - 40)) / width(COPY.name, FONTS.bold, 300, TRACK)
  const H = Math.round(size * 0.78) // baseline sits just above the bottom edge, descenders are cut
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${COPY.name}">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient>
<mask id="m"><rect width="${W}" height="${H}" fill="url(#g)"/></mask>
</defs>
<path mask="url(#m)" fill="none" stroke="${C.red}" stroke-width="2.6" stroke-linejoin="round" d="${outline(COPY.name, FONTS.bold, size, 8, n(size * 0.74), TRACK)}"/>
</svg>
`
}

/* --------------------------------------------------------------- projects */

function project(p) {
  const PW = 820
  const PH = 420
  const X = 56
  const body = wrap(p.text, FONTS.medium, 25, PW - X * 2)
  let tagX = X
  const tags = p.tags
    .map((t) => {
      const tw = width(t, FONTS.mono, 16, 0.04)
      const w = Math.ceil(tw + 32)
      const out = `<rect x="${tagX}" y="330" width="${w}" height="38" rx="10" fill="${C.chip}" stroke="${C.chipBorder}" stroke-width="1.5"/>${text(t, { font: FONTS.mono, size: 16, x: tagX + 16, y: 354.5, fill: C.chipText, tracking: 0.04 })}`
      tagX += w + 10
      return out
    })
    .join('\n')
  // arrow in the top-right corner
  const ax = PW - X - 22
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}" height="${PH}" role="img" aria-label="${esc(`${p.name}. ${p.text}`)}">
<defs>
<clipPath id="c"><rect x="2" y="2" width="${PW - 4}" height="${PH - 4}" rx="27"/></clipPath>
<radialGradient id="glow" cx="1" cy="0" r="1"><stop offset="0" stop-color="${C.red}" stop-opacity=".2"/><stop offset=".6" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
</defs>
<rect x="1" y="1" width="${PW - 2}" height="${PH - 2}" rx="28" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>
<g clip-path="url(#c)"><rect width="${PW}" height="${PH}" fill="url(#glow)"/><rect x="0" y="0" width="6" height="${PH}" fill="${C.red}"/></g>
${text(p.kind, { font: FONTS.mono, size: 17, x: X, y: 78, fill: C.red, tracking: 0.14 })}
<path fill="none" stroke="${C.text}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M${ax} 82L${ax + 22} 60M${ax + 4} 60H${ax + 22}V78"/>
${text(p.name, { font: FONTS.bold, size: 58, x: X - 2, y: 150, fill: C.text, tracking: -0.04 })}
${body.map((l, i) => text(l, { font: FONTS.medium, size: 25, x: X, y: 205 + i * 36, fill: C.soft, tracking: -0.01 })).join('\n')}
${tags}
</svg>
`
}

/* ------------------------------------------------------------------ chips */

const icons = JSON.parse(fs.readFileSync(path.join(root, 'scripts/icons.json'), 'utf8'))
const CUSTOM = {
  windows: { svg: `<path fill="currentColor" d="M2 4.2 10.2 3v8.4H2zM11.3 2.9 22 1.4v10H11.3zM2 12.6h8.2V21L2 19.8zM11.3 12.6H22v10l-10.7-1.5z"/>` },
  remotion: { hex: '0B84F3', svg: `<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/></g>` },
}
CUSTOM.lenis = { svg: `<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6.5v4"/></g>` }
const FALLBACK_HEX = { playwright: '2EAD33' }

const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const mix = (hex, to, t) => rgb(hex).map((v, i) => Math.round(v + (rgb(to)[i] - v) * t).toString(16).padStart(2, '0')).join('')

// Brand colour, lightened until it is readable on the black chip.
function tint(hex) {
  if (ICON_COLOR === 'red') return C.red
  if (!hex) return C.chipText
  let h = hex.toLowerCase()
  if (lum(h) < 0.02) return C.chipText
  for (let i = 0; i < 12 && lum(h) < 0.17; i++) h = mix(h, 'ffffff', 0.14)
  return '#' + h
}

const slug = (s) => s.toLowerCase().replace(/#/g, 'sharp').replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function chip(label, icon) {
  const H = 30
  const SIZE = 12.5
  const IS = 14
  const ix = 10
  const tx = ix + IS + 7
  const tw = width(label, FONTS.medium, SIZE, 0.005)
  const CW = Math.ceil(tx + tw + 11)
  const src = CUSTOM[icon] ?? icons[icon]
  if (!src) throw new Error(`missing icon: ${icon}`)
  const glyph = src.svg ?? `<path fill="currentColor" d="${src.path}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${H}" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(label)}">
<rect x=".5" y=".5" width="${CW - 1}" height="${H - 1}" rx="8" fill="${C.chip}" stroke="${C.chipBorder}"/>
<g transform="translate(${ix} ${(H - IS) / 2}) scale(${(IS / 24).toFixed(4)})" color="${tint(src.hex ?? FALLBACK_HEX[icon])}">${glyph}</g>
<path fill="${C.chipText}" d="${outline(label, FONTS.medium, SIZE, tx, 19.4, 0.005)}"/>
</svg>
`
}

/* ---------------------------------------------------------------- partner */

function partner() {
  const PW = 820
  const PH = 420
  const png = fs.readFileSync(path.join(root, PARTNER.image)).toString('base64')
  const iw = 600
  const ih = n((iw * 1276) / 3750)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}" height="${PH}" role="img" aria-label="GB Nodes. ${PARTNER.line}.">
<rect x="1" y="1" width="${PW - 2}" height="${PH - 2}" rx="28" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>
<image href="data:image/png;base64,${png}" x="${(PW - iw) / 2}" y="62" width="${iw}" height="${ih}"/>
${text(PARTNER.line, { font: FONTS.medium, size: 25, x: PW / 2, y: 322, fill: C.text, tracking: -0.01, align: 'center' })}
${text(PARTNER.note, { font: FONTS.mono, size: 17, x: PW / 2, y: 364, fill: C.red, tracking: 0.12, align: 'center' })}
</svg>
`
}

/* ------------------------------------------------------------------- emit */

const write = (rel, svg) => {
  const file = path.join(root, 'assets', rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, svg)
  return fs.statSync(file).size
}
const log = (rel, size) => console.log(`assets/${rel}`, (size / 1024).toFixed(1) + ' KB')

log('header.svg', write('header.svg', header()))
log('footer.svg', write('footer.svg', footer()))
log('gbnodes-card.svg', write('gbnodes-card.svg', partner()))
for (const p of PROJECTS) log(`projects/${p.file}.svg`, write(`projects/${p.file}.svg`, project(p)))

fs.rmSync(path.join(root, 'assets/chips'), { recursive: true, force: true })
let rows = ''
let count = 0
for (const [group, items] of STACK) {
  rows += `<tr>\n<td width="170" valign="top"><b>${group}</b></td>\n<td>\n`
  for (const [label, icon] of items) {
    const file = `${slug(label)}.svg`
    write(`chips/${file}`, chip(label, icon))
    rows += `<img src="assets/chips/${file}" height="30" alt="${esc(label)}">\n`
    count++
  }
  rows += `</td>\n</tr>\n`
}
console.log(`assets/chips: ${count} chips`)

const readme = path.join(root, 'README.md')
const md = fs.readFileSync(readme, 'utf8')
const START = '<!-- stack:start -->'
const END = '<!-- stack:end -->'
if (!md.includes(START) || !md.includes(END)) throw new Error('README.md is missing the stack markers')
fs.writeFileSync(readme, md.slice(0, md.indexOf(START) + START.length) + `\n<table>\n${rows}</table>\n` + md.slice(md.indexOf(END)))
console.log('README.md stack block updated')
