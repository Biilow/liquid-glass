import { H, W, scene } from './svg'
import type { Preset } from './types'

// Held still, three ribbons of film cross the sheet: their paths.
const RIBBONS = [
  'M-100 300 C300 120 620 460 900 300 S1400 140 1700 320',
  'M-100 520 C260 700 600 360 920 540 S1380 720 1700 500',
  'M-100 760 C320 600 640 900 960 740 S1420 600 1700 780',
] as const

// The ribbons are seen out of focus: a stroke 120 wide blurred by 26. The app's
// first frames of a chat skip SVG filters, so the blur is drawn instead, as the
// same path stroked wider and wider, each faint, until across the ribbon the
// colour fades just as the blur would fade it. Every STEP out is one stroke.
const STEP = 4
const HALF = 60
const SPREAD = 26

// The error function (Abramowitz and Stegun 7.1.26), good to a few parts in a million.
const erf = (x: number): number => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)

  return x < 0 ? -y : y
}

// How much colour the blurred ribbon has `far` from its middle.
const cover = (far: number): number => 0.5 * (erf((HALF - far) / (SPREAD * Math.SQRT2)) + erf((HALF + far) / (SPREAD * Math.SQRT2)))

// Each stroke's width and strength, outermost first. Where k strokes overlap the
// colour is 1 - (1 - a1)...(1 - ak), so each stroke takes what the band it adds lacks.
const LAYERS = (() => {
  const bands: number[] = []

  for (let edge = STEP; cover(edge - STEP / 2) > 0.004; edge += STEP) {
    bands.push(edge)
  }

  return bands.reverse().map((edge, i, all) => {
    const wider = all[i - 1]
    const inner = cover(edge - STEP / 2)
    const outer = wider === undefined ? 0 : cover(wider - STEP / 2)

    return { width: edge * 2, strength: 1 - (1 - inner) / (1 - outer) }
  })
})()

const FILM = LAYERS.map(
  ({ width, strength }) =>
    `<g stroke-width="${width}" stroke-opacity="${strength.toFixed(4)}">${RIBBONS.map(d => `<path d="${d}"/>`).join('')}</g>`,
).join('')

export const iridescentShapes: Preset = {
  id: 'iridescent-shapes',
  name: 'Iridescent shapes',
  kind: 'shader',
  roles: { accent: '#7a5fd0', danger: '#c2413a', success: '#2f8a7a', warning: '#b5771a', pro: '#b04f9a' },
  light: {
    'surface-0': '#e9e7f1',
    'surface-1': '#f0eef6',
    'surface-2': '#f8f7fb',
    'text-primary': '#211f30',
    'text-secondary': '#484560',
    'text-muted': '#605d79',
  },
  dark: {
    'surface-0': '#111019',
    'surface-1': '#171621',
    'surface-2': '#1e1c2a',
    'surface-3': '#252333',
    'text-primary': '#eeedf7',
    'text-secondary': '#c8c5dc',
    'text-muted': '#a3a0bb',
  },
  minOpacity: 0.6,
  svg: motion =>
    scene({
      motion,
      defs:
        '<linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1"><stop class="a" offset="0" stop-color="#f6f4fb"/>' +
        '<stop class="b" offset="1" stop-color="#e6e9f6"/></linearGradient>' +
        (motion === 'still'
          ? '<linearGradient id="film" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9ecb"/><stop offset="0.25" stop-color="#ffd58a"/>' +
            '<stop offset="0.5" stop-color="#8ef0c9"/><stop offset="0.75" stop-color="#8ab8ff"/><stop offset="1" stop-color="#d59bff"/></linearGradient>'
          : ''),
      style: '.film{opacity:0.75}@media (prefers-color-scheme: dark){.a{stop-color:#0c0b14}.b{stop-color:#16142a}.film{opacity:0.6}}',
      body:
        `<rect width="${W}" height="${H}" fill="url(#pearl)"/>` +
        (motion === 'still'
          ? `<g class="film" fill="none" stroke="url(#film)" stroke-linecap="round">${FILM}</g>`
          : ''),
    }),
}
