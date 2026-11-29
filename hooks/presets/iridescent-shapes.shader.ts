import { buffer, clamp, cos, dot, dt, exp, fresh, length, max, mix, picture, pointers, scene, shader, sin, size, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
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

// The film's colour and how much of it there is at each spot. Its ribbons are
// soft, so this is worked out at a quarter of the sharpness and read back smooth.
const ribbons: Buffer = buffer({ scale: 0.25, filter: 'linear' }, p => {
  // The pointer stirs the film: its colors run on a little under it.
  const wide = vec2(size.x / max(size.y, 1), 1)
  let stir = 0

  for (const near of pointers) {
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.2 * v.reach)

    stir = stir + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.3
  }

  // Three soft ribbons. Across each, the film's thickness changes, and with it the color it throws back.
  let colour = vec3(0)
  let cover = 0

  for (const band of [0, 1, 2]) {
    const middle = 0.28 + band * 0.22 + 0.12 * sin(p.uv.x * (2.2 + band * 0.9) + time * (0.05 + band * 0.02) + band * 2.1)
    const across = (p.uv.y - middle) / (0.07 + 0.03 * sin(p.uv.x * 3 + band + time * 0.04))
    const body = exp(-across * across)
    const depth = across * 0.35 + p.uv.x * 0.9 + band * 0.31 + time * 0.03 + stir

    colour = vec3(colour + (0.5 + 0.5 * cos(6.2832 * (depth + vec3(0, 0.33, 0.67)))) * body)
    cover = cover + body
  }

  return vec4(colour / max(cover, 0.001), clamp(cover, 0, 1))
})

const film = picture(raw => {
  const p = soaked(raw, v.liquid)
  const made = ribbons.sample(p.uv)
  const thrown = vec3(made.rgb)

  // Pearly on a light sheet, deeper on a dark one.
  const sheet = scene.sample(p.uv)
  const bright = sheet.r * 0.3 + sheet.g * 0.59 + sheet.b * 0.11
  const seen = bright > 0.45 ? vec3(mix(thrown, vec3(1), 0.4)) : vec3(thrown * 0.8)

  return glisten(raw.uv, v.liquid, vec4(clamp(mix(sheet.rgb, seen, made.a * 0.85), 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, ribbons, film] })
