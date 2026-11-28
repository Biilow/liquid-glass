import { expect, test } from 'claude-code/testing'

import { DEFAULTS, applyCommand, parseOptions, parseSize } from './options'

const KNOWN = ['grainy-gradients', 'water-ripples', 'photo-wash']

test('empty input gives defaults', () => {
  expect(parseOptions({}, KNOWN)).toEqual({
    backdrop: 'grainy-gradients',
    tint: '',
    strength: 'medium',
    blur: 'regular',
    motion: 'calm',
    pointer: 'glow',
    pointerSize: 1,
    glassMessages: true,
  })
})

test('pointer size is a number from 0.5 to 3, snapped to a quarter', () => {
  expect(parseSize(1.3)).toBe(1.25)
  expect(parseSize('2x')).toBe(2)
  expect(parseSize(' 1.5× ')).toBe(1.5)
  expect(parseSize(9)).toBe(3)
  expect(parseSize(0)).toBe(0.5)
  for (const bad of ['', 'big', null, NaN, Infinity, '1.5.2']) {
    expect(parseSize(bad)).toBeUndefined()
  }
  expect(parseOptions({ pointerSize: 'huge' }, KNOWN).pointerSize).toBe(1)
  expect(parseOptions({ pointerSize: 2.5 }, KNOWN).pointerSize).toBe(2.5)
  expect(applyCommand(DEFAULTS, 'size 1.75', KNOWN)).toEqual({ options: { ...DEFAULTS, pointerSize: 1.75 }, text: 'Pointer size set to 1.75×.' })
})

test('unknown backdrop from an older version falls to the default', () => {
  expect(parseOptions({ backdrop: 'lava-lamp' }, KNOWN).backdrop).toBe('grainy-gradients')
  expect(parseOptions({ backdrop: 'water-ripples' }, KNOWN).backdrop).toBe('water-ripples')
})

test('tint must be six-digit hex', () => {
  for (const bad of ['blue', '#fff', ' #12345g', 42, null]) {
    expect(parseOptions({ tint: bad }, KNOWN).tint).toBe('')
  }
  expect(parseOptions({ tint: ' #A1B2C3 ' }, KNOWN).tint).toBe('#a1b2c3')
})

test('bad picker values fall to defaults', () => {
  const o = parseOptions({ strength: 'x', blur: 3, motion: '', glassMessages: 'yes' }, KNOWN)

  expect([o.strength, o.blur, o.motion, o.glassMessages]).toEqual(['medium', 'regular', 'calm', true])
  expect(parseOptions({ glassMessages: false }, KNOWN).glassMessages).toBe(false)
  expect(parseOptions({ pointer: 'splash' }, KNOWN).pointer).toBe('glow')
  expect(parseOptions({ pointer: 'liquid' }, KNOWN).pointer).toBe('liquid')
})


test('/glass sets one setting and says so', () => {
  expect(applyCommand(DEFAULTS, 'motion lively', KNOWN).options.motion).toBe('lively')
  expect(applyCommand(DEFAULTS, 'backdrop Water Ripples', KNOWN).options.backdrop).toBe('water-ripples')
  expect(applyCommand(DEFAULTS, '  strength   frosted ', KNOWN).options.strength).toBe('frosted')
  expect(applyCommand(DEFAULTS, 'blur deep', KNOWN).text).toBe('Blur set to deep.')
  expect(applyCommand(DEFAULTS, 'messages off', KNOWN).options.glassMessages).toBe(false)
  expect(applyCommand(DEFAULTS, 'pointer liquid', KNOWN)).toEqual({ options: { ...DEFAULTS, pointer: 'liquid' }, text: 'Pointer set to liquid.' })
  expect(applyCommand(DEFAULTS, 'pointer off', KNOWN).options.pointer).toBe('off')
  expect(applyCommand(DEFAULTS, 'tint #A1B2C3', KNOWN).options.tint).toBe('#a1b2c3')
  expect(applyCommand({ ...DEFAULTS, tint: '#a1b2c3' }, 'tint none', KNOWN).options.tint).toBe('')
  expect(applyCommand({ ...DEFAULTS, blur: 'deep' }, 'reset', KNOWN).options).toEqual(DEFAULTS)
})

test('/glass refuses what it does not know and changes nothing', () => {
  for (const bad of ['', 'colour red', 'motion fast', 'backdrop lava-lamp', 'tint blue', 'messages maybe', 'blur', 'pointer splash', 'size big', 'size']) {
    const { options, text } = applyCommand(DEFAULTS, bad, KNOWN)

    expect(options).toEqual(DEFAULTS)
    expect(text.length).toBeGreaterThan(20)
  }
  expect(applyCommand(DEFAULTS, 'motion fast', KNOWN).text.includes('still, calm, lively')).toBe(true)
  expect(applyCommand(DEFAULTS, 'pointer splash', KNOWN).text.includes('off, glow, liquid')).toBe(true)
  expect(applyCommand(DEFAULTS, 'colour red', KNOWN).text.includes('motion, pointer, size, messages')).toBe(true)
})
