import type { Hook } from 'claude-code'

import { buildLook } from './look'
import { DEFAULTS, parseOptions } from './options'
import type { Options } from './options'
import { PRESETS, PRESET_IDS } from './presets/index'
import type { PresetId } from './presets/types'
import { ROWS, COLUMNS, cleanPath, encodedCommand, fileName, parseBmp, parseWash } from './wash'

export type Dollar = Parameters<Hook<'session.start'>>[0]

/** The `$.store` key the settings are kept under, between sessions. */
const STORED = 'options'

// The settings in use: read from the store at session.start, which a reload runs again.
let options: Options = DEFAULTS

export const current = (): Options => options

/** The `$.store` key the photo's six colours are kept under. */
const WASH = 'wash'

// Photo wash's colours; undefined until a photo has been read.
let wash: readonly string[] | undefined

export const currentWash = (): readonly string[] | undefined => wash

// What the last try at reading a photo came to, for the panel to show under its field.
let washNote = ''

export const currentWashNote = (): string => washNote

/** Sets the whole look for the settings in use and has everything drawn again. */
async function show($: Dollar): Promise<void> {
  const preset = PRESETS[options.backdrop as PresetId]

  if (preset === undefined) {
    return
  }
  const { look, problems } = buildLook(options, preset)
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  const set = await $.theme.set(look)

  if (!set.isDrawn) {
    $.ui.status(set.reason)
  }
  $.ui.invalidate('ui.render')
}

/** Reads what an earlier session kept, and shows it. */
export async function load($: Dollar): Promise<void> {
  const stored = await $.store.get(STORED)

  wash = parseWash(await $.store.get(WASH))
  options = parseOptions(typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {}, PRESET_IDS)
  await show($)
}

/** Every change, typed or pressed, goes through here: kept, then shown. */
export async function change($: Dollar, changed: Options): Promise<void> {
  if (changed === options) {
    return
  }
  options = changed
  await $.store.set(STORED, options)
  await show($)
}

/**
 * Reads six colours from the photo at `typed` and switches to Photo wash.
 * Answers what happened, in words for the person; a failure changes nothing.
 */
export async function washFrom($: Dollar, typed: string): Promise<string> {
  washNote = await readWash($, typed)
  $.ui.invalidate('ui.render')

  return washNote
}

/** The systems Photo wash can read a photo on, as `$.session.info()` names them. */
type Reader = 'macos' | 'windows'

const ONLY = 'Photo wash reads photos on macOS and Windows only.'

async function readerOf($: Dollar): Promise<Reader | undefined> {
  const { platform } = await $.session.info()

  return platform === 'macos' || platform === 'windows' ? platform : undefined
}

// Windows' own file chooser, held in front of Claude. Fixed text, no user input.
const CHOOSE = [
  'Add-Type -AssemblyName System.Windows.Forms',
  '[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false',
  '$owner = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }',
  "$pick = New-Object System.Windows.Forms.OpenFileDialog -Property @{ Title = 'Choose a photo for Photo wash'; Filter = 'Photos|*.jpg;*.jpeg;*.png;*.gif;*.bmp;*.tif;*.tiff' }",
  "if ($pick.ShowDialog($owner) -ne 'OK') { exit 1 }",
  '[Console]::Out.Write($pick.FileName)',
].join('\n')

// Shrinks the photo to 3 by 2 with Windows' own drawing library, turned upright first.
// The two paths come in as environment variables, so no path is ever read as code.
const SHRINK = [
  "$ErrorActionPreference = 'Stop'",
  'try {',
  '  Add-Type -AssemblyName System.Drawing',
  '  $photo = [System.Drawing.Image]::FromFile($env:LG_PHOTO)',
  "  $turn = @{ 3 = 'Rotate180FlipNone'; 6 = 'Rotate90FlipNone'; 8 = 'Rotate270FlipNone' }",
  '  if ($photo.PropertyIdList -contains 274) { $way = $turn[[int]$photo.GetPropertyItem(274).Value[0]]; if ($way) { $photo.RotateFlip($way) } }',
  '  $small = New-Object System.Drawing.Bitmap 3, 2, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)',
  '  $draw = [System.Drawing.Graphics]::FromImage($small)',
  '  $draw.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic',
  '  $draw.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality',
  '  $edges = New-Object System.Drawing.Imaging.ImageAttributes',
  '  $edges.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)',
  '  $draw.DrawImage($photo, (New-Object System.Drawing.Rectangle 0, 0, 3, 2), 0, 0, [int]$photo.Width, [int]$photo.Height, [System.Drawing.GraphicsUnit]::Pixel, $edges)',
  '  $small.Save($env:LG_OUT, [System.Drawing.Imaging.ImageFormat]::Bmp)',
  '} catch { [Console]::Error.Write($_.Exception.Message); exit 1 }',
].join('\n')

/** The command line that runs `script` in Windows PowerShell, which every Windows 10 and 11 has. */
async function powershell($: Dollar, script: string): Promise<string[]> {
  const system = await $.env.get('SystemRoot')

  if (system === undefined) {
    throw new Error('SystemRoot is not set, so PowerShell cannot be found')
  }

  return [`${system}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`, '-NoProfile', '-NonInteractive', '-STA', '-EncodedCommand', encodedCommand(script)]
}

/** Opens the system's own file chooser and reads the photo picked there. */
export async function chooseWash($: Dollar): Promise<string> {
  let picked = ''

  try {
    const system = await readerOf($)

    if (system === undefined) {
      washNote = ONLY
      $.ui.invalidate('ui.render')

      return washNote
    }
    // Fixed text, no user input. The chooser waits for the person, so it gets two minutes.
    const argv =
      system === 'macos'
        ? ['/usr/bin/osascript', '-e', 'POSIX path of (choose file of type {"public.image"} with prompt "Choose a photo for Photo wash")']
        : await powershell($, CHOOSE)
    const ran = await $.process.run(argv, { timeoutMs: 120000 })

    picked = ran.exitCode === 0 ? ran.stdout.trim() : ''
  } catch (error) {
    washNote = `The file chooser could not open (${error instanceof Error ? error.message : String(error)}).`
    $.ui.invalidate('ui.render')

    return washNote
  }
  if (picked === '') {
    washNote = 'No photo chosen.'
    $.ui.invalidate('ui.render')

    return washNote
  }

  return washFrom($, picked)
}

async function readWash($: Dollar, typed: string): Promise<string> {
  const system = await readerOf($)

  if (system === undefined) {
    return ONLY
  }
  const isWindows = system === 'windows'
  let path = cleanPath(typed, isWindows)

  if (path === '') {
    return 'Give the path of a photo: /glass-photo ~/Pictures/beach.jpg'
  }
  const shrunk = `${$.plugin.root}/.wash.bmp`
  let read: string[]

  try {
    if (path === '~' || path.startsWith('~/') || (isWindows && path.startsWith('~\\'))) {
      const home = isWindows ? await $.env.get('USERPROFILE') : await $.env.get('HOME')

      if (home === undefined) {
        return 'Your home folder could not be found, so give the whole path in place of ~.'
      }
      path = home + path.slice(1)
    }
    if (!(await $.fs.exists(path))) {
      return `No file at ${path}.`
    }
    // Emptied first, so an earlier photo cannot be read in place of one that was not shrunk
    // (sips skips a folder without failing).
    await $.fs.write(shrunk, '')
    // Argument lists, no shell. `--` is not sips's, so a leading dash is fenced with `./`;
    // PowerShell takes both paths as environment variables.
    const ran = isWindows
      ? await $.process.run(await powershell($, SHRINK), { env: { LG_PHOTO: path, LG_OUT: shrunk } })
      : await $.process.run(['/usr/bin/sips', '-s', 'format', 'bmp', '-z', String(ROWS), String(COLUMNS), path.startsWith('-') ? `./${path}` : path, '--out', shrunk])

    if (ran.exitCode !== 0) {
      return `That file could not be read as a picture: ${path} (${ran.stderr.trim().slice(0, 160)})`
    }
    const { base64 } = await $.fs.read(shrunk, { as: 'bytes' })

    if (base64 === '') {
      return `That file could not be read as a picture: ${path}`
    }
    read = parseBmp(base64)
  } catch (error) {
    return `Photo wash could not read the photo (${error instanceof Error ? error.message : String(error)}).`
  }
  const washed: Options = { ...options, backdrop: 'photo-wash' }

  await $.store.set(WASH, read)
  await $.store.set(STORED, washed)
  wash = read
  options = washed
  await show($)

  return `Photo wash set from ${fileName(path)}.`
}
