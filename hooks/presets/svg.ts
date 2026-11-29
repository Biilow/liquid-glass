import type { Motion } from './types'

/** The scene's viewBox, shared so every preset draws in the same space. */
export const W = 1600
export const H = 1000

/**
 * One scene: `style` always applies (colors by mode), `animation` only when
 * the scene moves, so a still scene is the markup at rest.
 */
export const scene = (parts: {
  motion: Motion
  defs?: string
  style?: string
  animation?: string
  body: string
}): string => {
  const css = (parts.style ?? '') + (parts.motion === 'still' ? '' : (parts.animation ?? ''))

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    (css === '' ? '' : `<style>${css}</style>`) +
    (parts.defs === undefined ? '' : `<defs>${parts.defs}</defs>`) +
    parts.body +
    '</svg>'
  )
}

/** Seconds for a loop: calm is the slow end, lively the quick end. */
export const pace = (motion: Motion, calm: number, lively: number): number => (motion === 'lively' ? lively : calm)

/**
 * A wide soft light that crosses a textured scene. It lies over the texture,
 * so the texture's filter is drawn once and only this circle moves.
 */
export const sheen = (motion: Motion, strength = 0.2): { defs: string; animation: string; body: string } => ({
  defs:
    `<radialGradient id="sheen"><stop offset="0" stop-color="#ffffff" stop-opacity="${strength}"/>` +
    '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>',
  animation:
    '@keyframes sheen{to{transform:translate(900px,320px)}}' +
    `.sheen{animation:sheen ${pace(motion, 80, 40)}s ease-in-out infinite alternate}`,
  body: '<circle class="sheen" cx="350" cy="320" r="720" fill="url(#sheen)"/>',
})

/** A repeatable stream of numbers from 0 up to 1, so a scattered scene is the same every draw. */
export const scatter = (seed: number): (() => number) => {
  let state = seed

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296

    return state / 4294967296
  }
}

// Where the copies of out-of-focus art lie, in units of `focus`: the middle, a near
// ring of six and a far ring of six between them, so the edge fades in thirteen steps.
const TAPS: readonly (readonly [number, number])[] = [
  [0, 0],
  ...[0, 1, 2, 3, 4, 5].map(k => [0.9 * Math.cos((k * Math.PI) / 3), 0.9 * Math.sin((k * Math.PI) / 3)] as const),
  ...[0, 1, 2, 3, 4, 5].map(k => [1.9 * Math.cos(((k + 0.5) * Math.PI) / 3), 1.9 * Math.sin(((k + 0.5) * Math.PI) / 3)] as const),
]

/**
 * Art seen out of focus by about `focus` scene units, for scenes whose picture
 * holds still. Drawn as thirteen offset copies, the nth at 1/n opacity, so each
 * counts the same: no filter element, since the app's first frames of a chat
 * are drawn without SVG filters and showed the art sharp. The art is laid a
 * little larger so the copies' rim falls outside the scene.
 */
export const focused = (focus: number | undefined, art: string): string => {
  if (focus === undefined || focus <= 0) {
    return art
  }
  const grow = 1 + (6 * focus) / H
  const copies = TAPS.map(([x, y], n) => {
    const shift = `translate(${(x * focus).toFixed(1)} ${(y * focus).toFixed(1)})`

    return `<use href="#focus-art" transform="${shift}"${n === 0 ? '' : ` opacity="${(1 / (n + 1)).toFixed(4)}"`}/>`
  })

  return (
    `<defs><g id="focus-art"><g transform="translate(${W / 2} ${H / 2}) scale(${grow.toFixed(3)}) translate(${-W / 2} ${-H / 2})">${art}</g></g></defs>` +
    copies.join('')
  )
}
