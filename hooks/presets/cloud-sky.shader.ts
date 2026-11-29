import { buffer, clamp, dot, dt, exp, floor, fract, fresh, length, max, mix, picture, pointers, scene, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer, Pixel } from 'claude-code/shader'

const v = values({ lively: [0, 1], glow: [0, 1], liquid: [0, 1], reach: [0.5, 3] })

// A steady random number for each whole-number corner.
const corner = (c: vec2): number => fract(sin(c.x * 127.1 + c.y * 311.7) * 43758.5453)

// Smooth noise: the four corners around a point, blended.
const noise = (q: vec2): number => {
  const i = vec2(floor(q))
  const f = vec2(fract(q))
  const u = vec2(f * f * (3 - 2 * f))

  return mix(
    mix(corner(i), corner(vec2(i.x + 1, i.y)), u.x),
    mix(corner(vec2(i.x, i.y + 1)), corner(vec2(i.x + 1, i.y + 1)), u.x),
    u.y,
  )
}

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

// How cloudy each spot is, less around the pointer: four sizes of noise laid over each other, drifting with
// a light wind. Clouds are soft, so this is worked out at a quarter of the sharpness
// and read back smooth, a sixteenth of the work of doing it for every pixel.
const clouds: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = vec2(size.x / max(size.y, 1), 1)
  let at = vec2(p.uv * wide * 2.6 + vec2(time * 0.012, time * 0.003))
  let cover = 0
  let weight = 0.5

  for (let layer = 0; layer < 4; layer++) {
    cover = cover + weight * noise(at)
    at = vec2(at * 2.03 + 7.1)
    weight = weight * 0.5
  }

  // The clouds part around the pointer.
  let gap = 0

  for (const near of pointers) {
    const far = length(vec2((p.uv - near.where.xy) * wide)) / (0.18 * v.reach)

    gap = gap + v.glow * exp(-far * far) * clamp(1 - near.gone, 0, 1) * 0.25
  }

  return vec4(cover - gap, 0, 0, 1)
})

const sky = picture(raw => {
  const p = soaked(raw, v.liquid)
  const cloud = smoothstep(0.47, 0.76, clouds.sample(p.uv).x)

  // White by day; by night the sky's own blue, lifted.
  const air = scene.sample(p.uv)
  const bright = air.r * 0.3 + air.g * 0.59 + air.b * 0.11
  const lit = bright > 0.45 ? vec3(1) : vec3(air.rgb * 2 + 0.14)

  return glisten(raw.uv, v.liquid, vec4(clamp(mix(air.rgb, lit, cloud * 0.9), 0, 1), 1))
})

export default shader({ fps: 30, passes: [wake, clouds, sky] })
