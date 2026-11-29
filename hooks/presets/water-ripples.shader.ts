import { buffer, clamp, cos, dot, dt, exp, fresh, length, max, picture, pointers, scene, shader, sin, size, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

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
  let push = vec2(0)
  let glint = 0

  // One ring a press: it starts under the press and is gone within a second.
  for (const press of pointers) {
    const away = vec2((p.uv - press.where.xy) * wide)
    const far = length(away)
    const gap = far - press.age * 0.5 * v.reach
    const band = exp((-gap * gap) / (0.0005 * v.reach * v.reach)) * v.glow * press.down * clamp(1 - press.age, 0, 1)

    push = vec2(push + (away / max(far, 0.001)) * band)
    glint = glint + band
  }

  return vec4(push, glint, 1)
})

const water = picture(raw => {
  const p = soaked(raw, v.liquid)
  // The rings the presses send out: which way they push the floor, and how much light.
  const ring = touched.sample(p.uv)
  const push = vec2(ring.xy)
  const glint = ring.z

  // The slow sway of the surface, and the light it gathers on the floor.
  const sway = vec2(sin(p.uv.y * 14 + time * 0.35), cos(p.uv.x * 12 + time * 0.3))
  const floor = small.sample(vec2(p.uv + sway * 0.006 + push * 0.02))
  const net =
    sin(p.uv.x * 22 + time * 0.4 + sin(p.uv.y * 9 + time * 0.2) * 2) *
    sin(p.uv.y * 19 - time * 0.3 + sin(p.uv.x * 7) * 2)
  const lit = max(net, 0)

  return glisten(raw.uv, v.liquid, vec4(clamp(floor.rgb + lit * lit * lit * 0.07 + glint * 0.12, 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, small, touched, water] })
