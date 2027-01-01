import { plainDials, type Dials } from '../../light/dials.ts'
import { plainFinish, type FinishLook, type Pass } from '../../renderer/finish/look.ts'

// Everything that the panel can turn, by what one sees change. The numbers belong to the light and the air
// (src/light/dials.ts) or to the finish of the picture (src/renderer/finish). A setting that isn't named here
// can't be reached: tests/tuning.test.mjs checks that none is forgotten.

export type Look = Dials & FinishLook
export type Key = keyof Look
export const plain: Look = { ...plainDials, ...plainFinish }

type Row = {
  key: Key
  name: string
  /** What it runs between, and in which steps. A colour has none. */
  runs?: [from: number, to: number, step: number]
  /** The part of the finish that this turns on, whose cost is shown. */
  pass?: Pass
}
const row = (key: Key, name: string, from: number, to: number, step = 0.01, pass?: Pass): Row => ({
  key,
  name,
  runs: [from, to, step],
  pass,
})
const colour = (key: Key, name: string): Row => ({ key, name })

export const groups: { name: string; rows: Row[]; open?: true }[] = [
  {
    name: 'Light',
    open: true,
    rows: [
      row('hour', 'Time of day', 5.75, 20, 0.05),
      row('sun', 'Sun', 0, 2),
      row('sunWarmth', 'Sun warmth', -1, 1),
      row('shade', 'Light in the shade', 0.2, 2.5),
      row('shadeWarmth', 'Shade warmth', -1, 1),
      row('soft', 'Shadow softness', 0, 1),
      row('clouds', 'Veiled sky', 0, 1),
    ],
  },
  {
    name: 'Color and exposure',
    rows: [
      row('exposure', 'Exposure', -2, 2),
      row('adapts', 'Eye adapts', 0, 1),
      row('contrast', 'Contrast', 0.5, 1.6),
      row('highlights', 'Highlights', -1, 1),
      row('shadows', 'Shadows', -1, 1),
      row('black', 'Black level', -0.05, 0.1, 0.001),
      row('warmth', 'Warmth', -1, 1),
      row('tint', 'Green to magenta', -1, 1),
      row('saturation', 'Saturation', 0, 2),
      colour('lightColour', 'Tint light tones'),
      row('lightColoured', 'How much', 0, 1),
      colour('darkColour', 'Tint dark tones'),
      row('darkColoured', 'How much', 0, 1),
    ],
  },
  {
    name: 'Air and sky',
    rows: [
      row('haze', 'Haze', 0, 12, 0.05),
      row('hazeFrom', 'Haze begins at', 0, 400, 5),
      row('hazeLight', 'Haze brightness', 0.2, 2.5),
      colour('hazeColour', 'Haze color'),
      row('mist', 'Low mist', 0, 0.03, 0.0005),
      row('sky', 'Sky brightness', 0.3, 2),
      row('skyBlue', 'Sky blue', 0, 2),
    ],
  },
  {
    name: 'Magic',
    open: true,
    rows: [
      row('bloom', 'Bloom', 0, 1.5, 0.01, 'bloom'),
      row('bloomFrom', 'Blooms from', 0.2, 3),
      row('bloomSize', 'Bloom size', 0, 1),
      row('softness', 'Dreamy softness', 0, 1),
      row('beams', 'Sunbeams', 0, 2, 0.01, 'beams'),
      row('beamsReach', 'Beams reach', 10, 200, 1),
      row('motes', 'Drifting pollen', 0, 1, 0.01, 'motes'),
    ],
  },
  {
    name: 'Film',
    rows: [
      row('autochrome', '1920s color plate', 0, 1),
      row('grain', 'Film grain', 0, 1),
      row('vignette', 'Darker corners', 0, 1),
    ],
  },
]
export const rows = groups.flatMap((g) => g.rows)

/** Looks to begin from. */
export const ready: Record<string, Partial<Look>> = {
  'Summer glow': { bloom: 0.2, bloomFrom: 0.9, beams: 0.6, motes: 0.5, saturation: 1.08 },
  'Early mist': {
    hour: 7.5,
    shadows: 0.15,
    haze: 3,
    hazeColour: '#ffecd6',
    mist: 0.003,
    bloom: 0.35,
    bloomFrom: 0.8,
    softness: 0.25,
    beams: 1,
    motes: 0.6,
  },
  'Golden evening': {
    hour: 18.5,
    sunWarmth: 0.15,
    haze: 2.5,
    hazeColour: '#ffe2bd',
    bloom: 0.25,
    bloomFrom: 0.9,
    beams: 0.6,
  },
  '1920s plate': { softness: 0.15, autochrome: 0.9, grain: 0.35, vignette: 0.3 },
}

export const changed = (look: Look) => rows.filter(({ key }) => look[key] !== plain[key])
/** What goes to the scene: nothing at all where all is as it was made. */
export function parts(look: Look) {
  const of = <P extends object>(from: P) =>
    Object.fromEntries(Object.keys(from).map((key) => [key, look[key as Key]])) as P
  const differs = (from: object) =>
    Object.keys(from).some((key) => look[key as Key] !== plain[key as Key])
  const [light, finish] = [differs(plainDials), differs(plainFinish)]
  if (!light && !finish) return
  return { dials: light ? of(plainDials) : plainDials, ...(finish && { finish: of(plainFinish) }) }
}

const isColour = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
/** A look from anything that was stored or typed: what is no setting or lies out of bounds is mended. */
export function lookOf(given: unknown): Look {
  const look = { ...plain } as Record<Key, number | string>
  for (const { key, runs } of rows) {
    const v = (given as Partial<Look> | undefined)?.[key]
    if (!runs) {
      if (isColour(v)) look[key] = v.toLowerCase()
    } else if (typeof v === 'number' && Number.isFinite(v))
      look[key] = Math.min(runs[1], Math.max(runs[0], v))
  }
  return look as Look
}
export const onlyChanged = (look: Look) =>
  Object.fromEntries(changed(look).map(({ key }) => [key, look[key]])) as Partial<Look>

/** For an address: `hour:18.25,bloom:0.4`. */
export const written = (look: Look) =>
  changed(look)
    .map(({ key }) => `${key}:${String(look[key]).replace('#', '')}`)
    .join(',')
export const read = (text: string) =>
  lookOf(
    Object.fromEntries(
      text.split(',').map((part) => {
        const [key, value = ''] = part.trim().split(':')
        return [key, typeof plain[key as Key] === 'string' ? '#' + value : value ? Number(value) : NaN]
      }),
    ),
  )

/** The number as the panel shows it. The time of day is that of a clock. */
export function shown({ key, runs }: Row, value: number | string) {
  if (typeof value === 'string' || !runs) return String(value)
  if (key === 'hour') {
    const minutes = Math.round(value * 60)
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
  }
  return String(+value.toFixed(4))
}
/** And back, or nothing where it is no number. */
export function typed({ key }: Row, text: string) {
  const clock = key === 'hour' && /^(\d{1,2}):(\d\d)$/.exec(text.trim())
  const value = clock ? +clock[1] + +clock[2] / 60 : parseFloat(text.replace(',', '.'))
  return Number.isFinite(value) ? value : undefined
}

/** What one hands on: each changed setting beside what it was. */
export const listed = (look: Look, link: string) =>
  [
    ...groups.flatMap(({ name, rows }) => {
      const own = rows.filter(({ key }) => look[key] !== plain[key])
      return own.length
        ? [
            name,
            ...own.map(
              (r) => `  ${r.name} (${r.key}): ${shown(r, look[r.key])}, was ${shown(r, plain[r.key])}`,
            ),
          ]
        : []
    }),
    link,
  ].join('\n')
