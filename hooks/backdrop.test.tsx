import { expect, test } from 'claude-code/testing'
import type { Engine, TestBody } from 'claude-code/testing'

type On = Parameters<TestBody>[1]

import { DEFAULTS } from './options'
import { SIZE_SLIDER } from './panel'
import { PRESETS, PRESET_IDS } from './presets/index'

const GLASS = { blur: 24, opacity: 0.1 }

test('draws the chosen preset', async $ => {
  const ui = await $.ui.mount({
    plugin: 'liquid-glass',
    surface: 'desktop',
    component: 'Backdrop',
    props: { plugin: 'liquid-glass', scene: 'grainy-gradients', glass: GLASS },
  })
  const svg = await ui.find({ type: 'Svg' })

  expect(String(svg?.props.source).includes('xMidYMid slice')).toBe(true)
  expect(svg?.props.alt).toBe('Grainy gradients backdrop')
  await ui.unmount()
})

test("leaves another mod's scene alone", async $ => {
  const ui = await $.ui.mount({
    plugin: 'liquid-glass',
    surface: 'desktop',
    component: 'Backdrop',
    props: { plugin: 'other', scene: 'grainy-gradients', glass: GLASS },
  })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('an unknown scene of ours draws nothing', async $ => {
  const ui = await $.ui.mount({
    plugin: 'liquid-glass',
    surface: 'desktop',
    component: 'Backdrop',
    props: { plugin: 'liquid-glass', scene: 'lava-lamp', glass: GLASS },
  })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

const ripples = { plugin: 'liquid-glass', scene: 'water-ripples', glass: GLASS }
const mountRipples = ($: Engine) =>
  $.ui.mount({ plugin: 'liquid-glass', surface: 'desktop', component: 'Backdrop', props: ripples })

// Stands for the engine beneath the mod; `kept` is the mod's store, holding
// at first what an earlier session saved. Returns it, to read what was written.
const start = async ($: Engine, on: On, kept: Record<string, unknown>, platform = 'macos') => {
  on('session.info', () => ({ value: { platform } as never }))
  on('store.get', (_, e) => ({ value: kept[e.key] }))
  on('store.set', (_, e) => {
    kept[e.key] = e.value

    return { value: undefined }
  })
  on('command.register', (_, e) => ({ value: { command: e.name } as never }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', () => ({ value: { isDrawn: true } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  return kept
}

test('stored still draws the bare svg for a shader preset', async ($, on) => {
  await start($, on, { options: { motion: 'still' } })
  const ui = await mountRipples($)

  expect(await ui.find({ type: 'Shader' })).toBeUndefined()
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Water ripples backdrop')
  await ui.unmount()
})

test('calm, the default, wraps in a shader with lively 0 and the glow on', async ($, on) => {
  await start($, on, {})
  const ui = await mountRipples($)

  expect((await ui.find({ type: 'Shader' }))?.props.values).toEqual({ lively: 0, glow: 1, liquid: 0, reach: 1 })
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test('/glass motion lively sets lively 1 and is kept', async ($, on) => {
  const kept = await start($, on, {})
  const ran = await $.command.run({ command: 'glass', args: 'motion lively' } as never)

  expect(ran.text).toBe('Motion set to lively.')
  expect(kept.options).toEqual({ ...DEFAULTS, motion: 'lively' })
  const ui = await mountRipples($)

  expect((await ui.find({ type: 'Shader' }))?.props.values).toEqual({ lively: 1, glow: 1, liquid: 0, reach: 1 })
  await ui.unmount()
})

const grain = { plugin: 'liquid-glass', scene: 'grainy-gradients', glass: GLASS }
const mountGrain = ($: Engine) =>
  $.ui.mount({ plugin: 'liquid-glass', surface: 'desktop', component: 'Backdrop', props: grain })

test('/glass pointer off keeps the moving scene and turns its pointer glow off', async ($, on) => {
  const kept = await start($, on, {})
  const ran = await $.command.run({ command: 'glass', args: 'pointer off' } as never)

  expect(ran.text).toBe('Pointer set to off.')
  expect(kept.options).toEqual({ ...DEFAULTS, pointer: 'off' })
  const ui = await mountRipples($)

  expect((await ui.find({ type: 'Shader' }))?.props.values).toEqual({ lively: 0, glow: 0, liquid: 0, reach: 1 })
  await ui.unmount()
})

test('liquid swaps the glow for the liquid wake on a moving scene', async ($, on) => {
  await start($, on, { options: { pointer: 'liquid', motion: 'lively' } })
  const ui = await mountRipples($)

  expect((await ui.find({ type: 'Shader' }))?.props.values).toEqual({ lively: 1, glow: 0, liquid: 1, reach: 1 })
  await ui.unmount()
})

test('liquid reaches a plain svg scene through the liquid shader', async ($, on) => {
  await start($, on, { options: { pointer: 'liquid' } })
  const ui = await mountGrain($)

  expect((await ui.find({ type: 'Shader' }))?.props.module).toBe('hooks/presets/liquid.shader.ts')
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Grainy gradients backdrop')
  await ui.unmount()
})

test('/glass size scales the pointer on shader scenes and plain ones alike', async ($, on) => {
  const kept = await start($, on, { options: { pointer: 'liquid' } })
  const ran = await $.command.run({ command: 'glass', args: 'size 2' } as never)

  expect(ran.text).toBe('Pointer size set to 2×.')
  expect(kept.options).toEqual({ ...DEFAULTS, pointer: 'liquid', pointerSize: 2 })
  const ripples = await mountRipples($)

  expect((await ripples.find({ type: 'Shader' }))?.props.values).toEqual({ lively: 0, glow: 0, liquid: 1, reach: 2 })
  await ripples.unmount()
  const grain = await mountGrain($)

  expect((await grain.find({ type: 'Shader' }))?.props.values).toEqual({ reach: 2 })
  await grain.unmount()
})

test('the panel draws its preview over soft art, which the engine accepts', async ($, on) => {
  await start($, on, { options: { backdrop: 'thermal-gradients' } })
  const ui = await $.ui.mount(PANEL)

  const alts = (await ui.findAll({ type: 'Svg' })).map(found => (found.props as { alt: string }).alt)

  expect(alts.includes('Your glass over Thermal gradients')).toBe(true)
  await ui.unmount()
})

test('the size slider follows a drag and keeps the size where the button comes up', async ($, on) => {
  const kept = await start($, on, {})
  const ui = await $.ui.mount(PANEL)
  // Nothing is stored until the first change, so the default stands till then.
  const size = () => (kept.options as typeof DEFAULTS | undefined)?.pointerSize ?? DEFAULTS.pointerSize
  const slider = { in: SIZE_SLIDER }

  expect(await ui.find({ type: 'Client', key: SIZE_SLIDER })).toBeDefined()
  // Laid out 28 cells wide, as the panel asks: 0.5× at the left edge, 3× at the right.
  await ui.resize({ columns: 28, rows: 1, ...slider })
  await ui.pointer({ type: 'down', x: 0, y: 0, button: 'left', ...slider })
  await ui.pointer({ type: 'move', x: 20, y: 0, button: 'left', ...slider })
  // Nothing is kept while the button is held.
  expect(size()).toBe(1)
  // Past the right end the slider stops at its most.
  await ui.pointer({ type: 'move', x: 60, y: 0, button: 'left', ...slider })
  await ui.pointer({ type: 'up', x: 60, y: 0, button: 'left', ...slider })
  expect(size()).toBe(3)
  expect(await ui.find({ type: 'Text', text: '3×' })).toBeDefined()
  // A press in the middle and straight up lands near the middle, snapped to a quarter.
  await ui.pointer({ type: 'down', x: 11, y: 0, button: 'left', ...slider })
  await ui.pointer({ type: 'up', x: 11, y: 0, button: 'left', ...slider })
  expect(size()).toBe(1.5)
  await ui.key({ key: 'right', ...slider })
  expect(size()).toBe(1.75)
  await ui.key({ key: 'left', ...slider })
  await ui.key({ key: 'left', ...slider })
  expect(size()).toBe(1.25)
  await ui.unmount()
})

test('what the slider posts is checked before it is kept', async ($, on) => {
  const kept = await start($, on, {})
  const ui = await $.ui.mount(PANEL)
  // Nothing is stored until the first change, so the default stands till then.
  const size = () => (kept.options as typeof DEFAULTS | undefined)?.pointerSize ?? DEFAULTS.pointerSize

  for (const bad of [{ value: 'huge' }, { value: null }, 'big', [], { value: Number.NaN }]) {
    await ui.post(bad as never, { in: SIZE_SLIDER })
  }
  expect(size()).toBe(1)
  await ui.post({ value: 99 }, { in: SIZE_SLIDER })
  expect(size()).toBe(3)
  await ui.unmount()
})

test('a plain svg scene stays a bare svg without liquid', async ($, on) => {
  await start($, on, {})

  for (const pointer of ['glow', 'off']) {
    await $.command.run({ command: 'glass', args: `pointer ${pointer}` } as never)
    const ui = await mountGrain($)

    expect(await ui.find({ type: 'Shader' })).toBeUndefined()
    await ui.unmount()
  }
})

test('still holds everything still, liquid included', async ($, on) => {
  await start($, on, { options: { pointer: 'liquid', motion: 'still' } })

  for (const mount of [mountRipples, mountGrain]) {
    const ui = await mount($)

    expect(await ui.find({ type: 'Shader' })).toBeUndefined()
    await ui.unmount()
  }
})

const PANEL = {
  plugin: 'liquid-glass',
  surface: 'desktop',
  component: 'Pane',
  requestId: 'liquid-glass-settings',
  props: {
    title: 'Liquid Glass',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('/glass alone opens the settings panel', async ($, on) => {
  await start($, on, {})

  expect((await $.command.run({ command: 'glass', args: '' } as never)).text).toBe('Liquid Glass settings opened.')
})

test('the panel previews every backdrop and a press on one is applied and kept', async ($, on) => {
  const kept = await start($, on, { options: { blur: 'deep' } })
  const ui = await $.ui.mount(PANEL)

  const alts = (await ui.findAll({ type: 'Svg' })).map(svg => svg.props.alt)

  expect(alts.includes('Your glass over Grainy gradients')).toBe(true)
  for (const id of PRESET_IDS) {
    expect(await ui.find({ type: 'Button', key: `backdrop:${id}` })).toBeDefined()
    expect(alts.includes(`${PRESETS[id]!.name} preview`)).toBe(true)
  }
  await ui.press({ key: 'backdrop:water-ripples' })
  expect(kept.options).toEqual({ ...DEFAULTS, blur: 'deep', backdrop: 'water-ripples' })
  await ui.unmount()
})

test('the panel sets glass, motion, pointer and tint with one press each', async ($, on) => {
  const kept = await start($, on, {})
  const ui = await $.ui.mount(PANEL)
  const now = () => kept.options as typeof DEFAULTS

  for (const key of ['strength:frosted', 'blur:deep', 'motion:lively', 'pointer:liquid', 'messages:off', 'tint:#7aa2ff']) {
    await ui.press({ key })
  }
  expect(now()).toEqual({ ...DEFAULTS, strength: 'frosted', blur: 'deep', motion: 'lively', pointer: 'liquid', glassMessages: false, tint: '#7aa2ff' })
  await ui.press({ key: 'tint:none' })
  expect(now().tint).toBe('')
  await $.ui.input({ plugin: 'liquid-glass', key: 'tint', text: '#A1B2C3' })
  expect(now().tint).toBe('#a1b2c3')
  await $.ui.input({ plugin: 'liquid-glass', key: 'tint', text: 'blue' })
  expect(now().tint).toBe('#a1b2c3')
  await ui.press({ key: 'reset' })
  expect(now()).toEqual(DEFAULTS)
  await ui.unmount()
})

test('the terminal, which draws no pictures, still gets every control', async ($, on) => {
  await start($, on, {})
  const ui = await $.ui.mount({ ...PANEL, surface: 'terminal' })

  expect(await ui.find({ type: 'Button', key: 'backdrop:halftone' })).toBeDefined()
  expect(await ui.find({ type: 'Button', key: 'motion:still' })).toBeDefined()
  expect(await ui.find({ type: 'Button', key: 'pointer:off' })).toBeDefined()
  expect(await ui.find({ type: 'Client', key: SIZE_SLIDER })).toBeDefined()
  await ui.unmount()
})

test('every shader preset plays its own shader when moving', async ($, on) => {
  await start($, on, {})
  for (const id of PRESET_IDS.filter(one => PRESETS[one]!.kind === 'shader')) {
    const ui = await $.ui.mount({
      plugin: 'liquid-glass',
      surface: 'desktop',
      component: 'Backdrop',
      props: { plugin: 'liquid-glass', scene: id, glass: GLASS },
    })

    expect((await ui.find({ type: 'Shader' }))?.props.module).toBe(`hooks/presets/${id}.shader.ts`)
    await ui.unmount()
  }
})

// What sips wrote for a blue picture shrunk to 3 by 2.
const SIPS = 'Qk1OAAAAAAAAADYAAAAoAAAAAwAAAP7///8BABgAAAAAABIAAAATCwAAEwsAAAAAAAAAAAAA8bl69LOB8757AAAA7Klh77Bw7q9xAAAA'

test('/glass-photo reads six colours, switches to Photo wash and draws them', async ($, on) => {
  const ran: string[][] = []

  on('fs.exists', () => ({ value: true }))
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/Users/me' : undefined }))
  on('process.run', (_, e) => {
    ran.push([...e.argv])

    return { value: { exitCode: 0, stdout: '', stderr: '' } as never }
  })
  on('fs.write', () => ({ value: undefined }))
  on('fs.read', () => ({ value: { base64: SIPS } }))
  const kept = await start($, on, {})
  const answer = await $.command.run({ command: 'glass-photo', args: '~/Pictures/my\\ beach.jpg' } as never)

  expect(answer.text).toBe('Photo wash set from my beach.jpg.')
  expect(ran[0]?.[0]).toBe('/usr/bin/sips')
  expect(ran[0]?.includes('/Users/me/Pictures/my beach.jpg')).toBe(true)
  expect(kept.wash).toEqual(['#7ab9f1', '#81b3f4', '#7bbef3', '#61a9ec', '#70b0ef', '#71afee'])
  expect((kept.options as { backdrop: string }).backdrop).toBe('photo-wash')
  const ui = await $.ui.mount({
    plugin: 'liquid-glass',
    surface: 'desktop',
    component: 'Backdrop',
    props: { plugin: 'liquid-glass', scene: 'photo-wash', glass: GLASS },
  })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg?.props.alt).toBe('Photo wash backdrop')
  expect(String(svg?.props.source).includes('#61a9ec')).toBe(true)
  await ui.unmount()
})

test('/glass-photo with no path, a missing file or a file sips refuses changes nothing', async ($, on) => {
  let isThere = false

  on('fs.exists', () => ({ value: isThere }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: 'no' } as never }))
  on('fs.write', () => ({ value: undefined }))
  const kept = await start($, on, {})
  expect((await $.command.run({ command: 'glass-photo', args: ' ' } as never)).text?.includes('path')).toBe(true)
  expect((await $.command.run({ command: 'glass-photo', args: '/no/such.jpg' } as never)).text).toBe('No file at /no/such.jpg.')
  isThere = true
  expect((await $.command.run({ command: 'glass-photo', args: '/notes.txt' } as never)).text?.includes('could not be read')).toBe(true)
  expect(kept.wash).toBeUndefined()
  expect(kept.options).toBeUndefined()
})

test('/glass-photo on a folder, which sips skips without failing, keeps the earlier photo out', async ($, on) => {
  let written = SIPS

  on('fs.exists', () => ({ value: true }))
  on('fs.write', (_, e) => {
    written = e.text

    return { value: undefined }
  })
  // sips exits 0 and writes nothing.
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: 'skipping' } as never }))
  on('fs.read', () => ({ value: { base64: written } }))
  const kept = await start($, on, {})
  const answer = await $.command.run({ command: 'glass-photo', args: '/Users/me/Pictures' } as never)

  expect(answer.text).toBe('That file could not be read as a picture: /Users/me/Pictures')
  const ui = await $.ui.mount(PANEL)

  expect(await ui.find({ type: 'Text', text: answer.text ?? '' })).toBeDefined()
  await ui.unmount()
  expect(kept.wash).toBeUndefined()
})

test('two quick presses in the panel both stick', async ($, on) => {
  const kept = await start($, on, {})
  const ui = await $.ui.mount(PANEL)

  await Promise.all([ui.press({ key: 'blur:deep' }), ui.press({ key: 'strength:frosted' })])
  expect(kept.options).toEqual({ ...DEFAULTS, blur: 'deep', strength: 'frosted' })
  await ui.unmount()
})

test('Choose a photo opens the chooser and reads the photo picked; cancelling changes nothing', async ($, on) => {
  let picked = '/Users/me/Pictures/beach.jpg\n'
  let code = 0

  on('fs.exists', () => ({ value: true }))
  on('fs.write', () => ({ value: undefined }))
  on('process.run', (_, e) =>
    e.argv[0] === '/usr/bin/osascript'
      ? { value: { exitCode: code, stdout: picked, stderr: '' } as never }
      : { value: { exitCode: 0, stdout: '', stderr: '' } as never },
  )
  on('fs.read', () => ({ value: { base64: SIPS } }))
  const kept = await start($, on, {})
  const ui = await $.ui.mount(PANEL)

  code = 1
  picked = ''
  await ui.press({ key: 'photo:choose' })
  expect(kept.wash).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'No photo chosen.' })).toBeDefined()
  code = 0
  picked = '/Users/me/Pictures/beach.jpg\n'
  await ui.press({ key: 'photo:choose' })
  expect((kept.options as { backdrop: string }).backdrop).toBe('photo-wash')
  expect(await ui.find({ type: 'Text', text: 'Photo wash set from beach.jpg.' })).toBeDefined()
  await ui.unmount()
})

// What Windows' drawing library writes for the same blue picture: 24 bits, bottom row first.
const GDI = 'Qk1OAAAAAAAAADYAAAAoAAAAAwAAAAIAAAABABgAAAAAABgAAADEDgAAxA4AAAAAAAAAAAAA7Klh77Bw7q9xAAAA8bl69LOB8757AAAA'

test('on Windows /glass-photo shrinks the photo with PowerShell, the paths kept out of the script', async ($, on) => {
  const ran: { argv: string[]; env?: Record<string, string> }[] = []

  on('fs.exists', () => ({ value: true }))
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:\\Users\\me' : e.name === 'SystemRoot' ? 'C:\\Windows' : undefined }))
  on('process.run', (_, e) => {
    ran.push({ argv: [...e.argv], env: e.init?.env })

    return { value: { exitCode: 0, stdout: '', stderr: '' } as never }
  })
  on('fs.write', () => ({ value: undefined }))
  on('fs.read', () => ({ value: { base64: GDI } }))
  const kept = await start($, on, {}, 'windows')
  const answer = await $.command.run({ command: 'glass-photo', args: '~\\Pictures\\my beach.jpg' } as never)

  expect(answer.text).toBe('Photo wash set from my beach.jpg.')
  expect(ran[0]?.argv[0]).toBe('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe')
  expect(ran[0]?.argv.includes('-EncodedCommand')).toBe(true)
  expect(ran[0]?.argv.some(one => one.includes('beach'))).toBe(false)
  expect(ran[0]?.env?.LG_PHOTO).toBe('C:\\Users\\me\\Pictures\\my beach.jpg')
  expect(kept.wash).toEqual(['#7ab9f1', '#81b3f4', '#7bbef3', '#61a9ec', '#70b0ef', '#71afee'])
  expect((kept.options as { backdrop: string }).backdrop).toBe('photo-wash')
})

test('on Windows Choose a photo opens the Windows chooser', async ($, on) => {
  const ran: string[][] = []

  on('fs.exists', () => ({ value: true }))
  on('fs.write', () => ({ value: undefined }))
  on('env.get', (_, e) => ({ value: e.name === 'SystemRoot' ? 'C:\\Windows' : undefined }))
  on('process.run', (_, e) => {
    ran.push([...e.argv])

    return { value: { exitCode: 0, stdout: ran.length === 1 ? 'C:\\Users\\me\\beach.jpg' : '', stderr: '' } as never }
  })
  on('fs.read', () => ({ value: { base64: GDI } }))
  const kept = await start($, on, {}, 'windows')
  const ui = await $.ui.mount(PANEL)

  await ui.press({ key: 'photo:choose' })
  expect(ran[0]?.[0]?.endsWith('powershell.exe')).toBe(true)
  expect(ran.some(argv => argv[0] === '/usr/bin/osascript')).toBe(false)
  expect((kept.options as { backdrop: string }).backdrop).toBe('photo-wash')
  expect(await ui.find({ type: 'Text', text: 'Photo wash set from beach.jpg.' })).toBeDefined()
  await ui.unmount()
})

test('on Linux Photo wash says where it works and runs nothing', async ($, on) => {
  let runs = 0

  on('process.run', () => {
    runs++

    return { value: { exitCode: 0, stdout: '', stderr: '' } as never }
  })
  const kept = await start($, on, {}, 'linux')
  const answer = await $.command.run({ command: 'glass-photo', args: '~/beach.jpg' } as never)
  const ui = await $.ui.mount(PANEL)

  await ui.press({ key: 'photo:choose' })
  expect(answer.text).toBe('Photo wash reads photos on macOS and Windows only.')
  expect(await ui.find({ type: 'Text', text: answer.text ?? '' })).toBeDefined()
  expect(runs).toBe(0)
  expect(kept.wash).toBeUndefined()
  await ui.unmount()
})
