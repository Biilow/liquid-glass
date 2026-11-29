import { buffer, clamp, dot, dt, exp, floor, fresh, length, max, mix, picture, pointers, scene, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

/** The screen's pitch, in points, and its 45 degree turn. */
const CELL = 11
const TURN = 0.7071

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
  let swell = 0

  for (const near of pointers) {
    const far = length(vec2(here - near.at)) / (150 * v.reach)

    swell = swell + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.35
  }

  return vec4(swell, 0, 0, 1)
})

const print = picture(raw => {
  const p = soaked(raw, v.liquid)
  // The dot this pixel belongs to, on a screen turned 45 degrees.
  const turned = vec2((p.point.x + p.point.y) * TURN, (p.point.y - p.point.x) * TURN)
  const middle = vec2((floor(turned / CELL) + 0.5) * CELL)
  const centre = vec2((middle.x - middle.y) * TURN, (middle.x + middle.y) * TURN)
  const at = vec2(centre.x / max(size.x, 1), centre.y / max(size.y, 1))

  // How much ink the dot takes: two slow waves, and more under the pointer,
  // read at the dot's middle so a dot swells as one.
  const swell = touched.sample(at).x
  const tone = 0.5 + 0.28 * sin(at.x * 3.1 + time * 0.13) + 0.22 * sin(at.y * 2.3 - time * 0.1 + at.x * 1.7)
  const radius = clamp(tone + swell, 0.08, 1) * 0.6 * CELL
  const dot = smoothstep(radius + p.px, radius - p.px, length(vec2(turned - middle)))

  // The ink is the paper's own color, darker on a light paper and lighter on a dark one.
  const paper = small.sample(p.uv)
  const bright = paper.r * 0.3 + paper.g * 0.59 + paper.b * 0.11
  const ink = bright > 0.45 ? vec3(paper.rgb * 0.66) : vec3(paper.rgb * 1.6 + 0.07)

  return glisten(raw.uv, v.liquid, vec4(clamp(mix(paper.rgb, ink, dot * 0.9), 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, small, touched, print] })
