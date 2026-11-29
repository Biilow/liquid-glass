import { buffer, clamp, dot, dt, exp, floor, fract, fresh, length, max, mix, picture, pointers, scene, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

/** The spacing of the dots, and a dot's radius, in points. */
const CELL = 7
const DOT = 1.6

// Three steady random numbers for a cell: where its dot sits, and how soon it shows.
const roll = (c: vec2, a: number, b: number): number => fract(sin(c.x * a + c.y * b) * 43758.5453)

// The liquid pointer, written the same in every shader file, since a shader
// may import nothing but the language. `wake` is the water behind the pointer:
// x and y say how far each spot has been pushed, z how stirred it is, w the
// light on its slopes. It drifts along itself, spreads a little and settles in
// about a second, at a quarter of the window's sharpness, plenty for water.
const wake: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = vec2(size.x / max(size.y, 1), 1)
  const t = vec2(1 / max(wake.size.x, 1), 1 / max(wake.size.y, 1))
  const from = vec2(p.uv - wake.sample(p.uv).xy * 0.15)
  const east = wake.sample(vec2(from.x + t.x, from.y))
  const west = wake.sample(vec2(from.x - t.x, from.y))
  const north = wake.sample(vec2(from.x, from.y + t.y))
  const south = wake.sample(vec2(from.x, from.y - t.y))
  const was = vec4((wake.sample(from) * 4 + east + west + north + south) / 8)
  const settle = exp(-dt * 1.7)
  let push = vec2(was.xy * settle)
  let stir = was.z * settle

  for (const near of pointers) {
    const moved = near.age > 0 ? vec2(clamp(vec2(near.where.xy - near.where.zw), -0.04, 0.04)) : vec2(0)
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.07 * v.reach)
    const touch = exp(-far * far)

    push = vec2(push + moved * touch * 1.2)
    stir = stir + length(vec2(moved * wide)) * touch * 12
  }
  const light = clamp(dot(vec2(east.z - west.z, north.z - south.z), vec2(-0.6, 0.8)) * 3, -0.12, 0.2)

  return fresh ? vec4(0) : vec4(clamp(push, -0.05, 0.05), clamp(stir, 0, 1), light)
})

// The pixel seen through the water, `amount` of the way.
const soaked = (p: Pixel, amount: number) => {
  const uv = vec2(p.uv - wake.sample(p.uv).xy * amount)

  return { uv, point: vec2(uv * size), px: p.px }
}

// The water's light over a finished colour.
const glisten = (uv: vec2, amount: number, color: vec4): vec4 =>
  vec4(clamp(vec3(color.rgb + wake.sample(uv).w * amount), 0, 1), color.a)

// How thick the dots are at each spot: two slow waves across the sheet, and
// more under the pointer. It changes slowly from spot to spot, so it is worked
// out at a quarter of the sharpness and read back smooth.
const thickness: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = vec2(size.x / max(size.y, 1), 1)
  let swell = 0

  for (const near of pointers) {
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.16 * v.reach)

    swell = swell + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.35
  }

  return vec4(0.5 + 0.3 * sin(p.uv.x * 2.9 + time * 0.11) + 0.2 * sin(p.uv.y * 2.1 - time * 0.09 + p.uv.x * 1.5) + swell, 0, 0, 1)
})

const stipple = picture(raw => {
  const p = soaked(raw, v.liquid)
  const thick = thickness.sample(p.uv).x

  // Two grids of dots, one set half a step off the other, so no rows show.
  let ink = 0

  for (const shift of [0, 0.5]) {
    const grid = vec2(p.point / CELL + shift)
    const cell = vec2(floor(grid) + shift * 40)
    const spot = vec2(0.2 + 0.6 * roll(cell, 127.1, 311.7), 0.2 + 0.6 * roll(cell, 269.5, 183.3))
    const far = length(vec2(fract(grid) - spot)) * CELL
    const rank = roll(cell, 419.2, 371.9)
    const shown = smoothstep(rank - 0.07, rank + 0.07, thick)

    ink = max(ink, shown * smoothstep(DOT + p.px, DOT - p.px, far))
  }

  const paper = scene.sample(p.uv)
  const bright = paper.r * 0.3 + paper.g * 0.59 + paper.b * 0.11
  const dot = bright > 0.45 ? vec3(paper.rgb * 0.34) : vec3(paper.rgb * 2.4 + 0.3)

  return glisten(raw.uv, v.liquid, vec4(clamp(mix(paper.rgb, dot, ink * 0.9), 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, thickness, stipple] })
