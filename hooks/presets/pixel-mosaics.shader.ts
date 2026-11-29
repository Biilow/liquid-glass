import { buffer, clamp, cos, dot, dt, exp, floor, fract, fresh, length, max, min, picture, pointers, scene, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

/** A tile's side, in points. */
const TILE = 30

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
  const here = vec2(p.uv * size)
  let glow = 0

  for (const near of pointers) {
    const far = length(vec2(here - near.at)) / (130 * v.reach)

    glow = glow + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.16
  }

  return vec4(glow, 0, 0, 1)
})

const wall = picture(raw => {
  const p = soaked(raw, v.liquid)
  const tile = vec2(floor(p.point / TILE))
  const middle = vec2((tile + 0.5) * TILE)
  const at = vec2(middle.x / max(size.x, 1), middle.y / max(size.y, 1))

  // Each tile takes one color from the picture, which flows slowly under the wall.
  const flow = vec2(sin(at.y * 4 + time * 0.15), cos(at.x * 3.5 - time * 0.12))
  const glaze = small.sample(vec2(at + flow * 0.03))

  // No two tiles are fired alike, and each catches the light at its own pace.
  const fired = fract(sin(tile.x * 127.1 + tile.y * 311.7) * 43758.5453)
  const shine = 0.9 + 0.12 * fired + 0.04 * sin(time * 0.4 + fired * 6.283)

  // Tiles near the pointer light up, each read at its middle so it lights as one.
  const glow = touched.sample(at).x

  // A thin dark joint between tiles.
  const inside = vec2(fract(p.point / TILE))
  const joint = smoothstep(0, 0.07, min(min(inside.x, 1 - inside.x), min(inside.y, 1 - inside.y)))

  return glisten(raw.uv, v.liquid, vec4(clamp(glaze.rgb * shine * (0.86 + 0.14 * joint) + glow, 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, small, touched, wall] })
