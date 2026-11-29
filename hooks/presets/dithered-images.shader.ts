import { buffer, clamp, dot, dt, exp, floor, fresh, length, max, mod, picture, pointers, scene, shader, sin, size, table, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

/** A dither cell's side, in points, and the tones each color lane keeps. */
const CELL = 3
const TONES = 3
// The 4 by 4 ordered-dither pattern: which cells of a patch light first.
const ORDER = table([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5])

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

// The scene at a quarter size, which the picture reads instead of the full one:
// the art is drawn out of focus by more than a quarter-size texel, so nothing is
// lost, and the picture's many reads of it cost far less.
const small: Buffer = buffer({ scale: 0.25, filter: 'linear' }, p => scene.sample(p.uv))

// What the pointer does to each spot, worked out at a quarter of the sharpness
// and read back smooth: it changes slowly from spot to spot, and the picture
// would otherwise run the pointers for every pixel.
const touched: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = vec2(size.x / max(size.y, 1), 1)
  let lamp = 0

  for (const near of pointers) {
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.14 * v.reach)

    lamp = lamp + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.2
  }

  return vec4(lamp, 0, 0, 1)
})

const dither = picture(raw => {
  const p = soaked(raw, v.liquid)
  const cell = vec2(floor(p.point / CELL))
  const at = vec2(((cell.x + 0.5) * CELL) / max(size.x, 1), ((cell.y + 0.5) * CELL) / max(size.y, 1))

  // A lantern under the pointer, read at the cell's middle so a cell lights as one.
  const lamp = touched.sample(at).x

  // The moon rises and sinks a hair, so the tones along its edge trade places slowly.
  const seen = small.sample(vec2(at.x, at.y + sin(time * 0.11) * 0.012))
  const first = (ORDER.at(mod(cell.x, 4) + mod(cell.y, 4) * 4) + 0.5) / 16
  const flat = floor(vec3(seen.rgb + lamp) * TONES + first) / TONES

  return glisten(raw.uv, v.liquid, vec4(clamp(flat, 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, small, touched, dither] })
