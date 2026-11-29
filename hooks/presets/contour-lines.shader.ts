import { abs, buffer, clamp, cos, dot, dt, exp, floor, fresh, fwidth, length, max, mix, picture, pointers, scene, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

/** Lines for each unit of height. */
const LINES = 6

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

// What the pointer does to each spot, worked out at a quarter of the sharpness
// and read back smooth: it changes slowly from spot to spot, and the picture
// would otherwise run the pointers for every pixel.
const touched: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = vec2(size.x / max(size.y, 1), 1)
  let hill = 0

  for (const near of pointers) {
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.2 * v.reach)

    hill = hill + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.3
  }

  return vec4(hill, 0, 0, 1)
})

const map = picture(raw => {
  const p = soaked(raw, v.liquid)
  const wide = vec2(size.x / max(size.y, 1), 1)
  const q = vec2(p.uv * wide)

  // The pointer raises a hill under itself.
  const hill = touched.sample(p.uv).x

  // The land: a few long swells, moving so slowly that a line takes minutes to cross a spot.
  const t = time * 0.03
  const height =
    sin(q.x * 3.1 + t) * cos(q.y * 2.7 - t * 0.7) +
    0.5 * sin(q.x * 5.3 - q.y * 4.1 + t * 1.3) +
    0.25 * cos(q.y * 9.7 + q.x * 2.2 - t) +
    hill
  const level = height * LINES
  const off = abs(level - floor(level + 0.5))
  const line = 1 - smoothstep(0, max(fwidth(level) * 1.5, 0.0001), off)

  // The line is the paper's own color, darker on a light map and lighter on a dark one.
  const paper = scene.sample(p.uv)
  const bright = paper.r * 0.3 + paper.g * 0.59 + paper.b * 0.11
  const ink = bright > 0.45 ? vec3(paper.rgb * 0.55) : vec3(paper.rgb * 2 + 0.12)

  return glisten(raw.uv, v.liquid, vec4(clamp(mix(paper.rgb, ink, line * 0.7), 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, touched, map] })
