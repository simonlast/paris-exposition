import { places, type Place } from '../model.ts'
import { Finish, type Mass } from './mass.ts'

// Roofs for the pavilions that have no model of their own, read plot by plot
// from the aerial photographs of 24 May 1925: A-145_0002 straight down and
// A-144_0025 at a slant (IGN). Pavilions that gain a model leave this list.
type Cover =
  | 'hip' // Four slopes to a short ridge
  | 'long' // A ridge from end to end, with glazing on it
  | 'sheds' // Rows of glazed ridges
  | 'terrace' // A flat lead roof behind a parapet, with a skylight
  | 'lantern' // A terrace carrying a raised, glazed attic
  | 'dome'
const tile = 0x8c5a40,
  rose = 0xa27157,
  slate = 0x565d66,
  lead = 0x868d90,
  zinc = 0x9a9f9f,
  glazing = 0xa3a39b,
  stone = 0xd8ccb5,
  cream = 0xd6ccb8
const covers: Record<string, [Cover, number]> = {
  '63': ['long', lead],
  '67': ['hip', slate],
  '70': ['hip', rose],
  '71': ['hip', slate],
  '72': ['hip', tile],
  '73': ['hip', lead],
  '74': ['lantern', lead],
  '78': ['dome', cream],
  '79': ['terrace', zinc],
  '80': ['hip', rose],
  '81': ['hip', slate],
  '82': ['terrace', slate],
  '85': ['sheds', glazing],
  '85b': ['sheds', zinc],
  '86': ['hip', tile],
  '87': ['lantern', tile],
  '89': ['hip', zinc],
  '94': ['long', lead],
  '96': ['terrace', lead],
  '97': ['terrace', zinc],
  '101': ['long', zinc],
  '103': ['hip', lead],
  '122': ['long', zinc],
  '123': ['long', glazing],
  '124': ['terrace', stone],
  '125': ['terrace', rose],
  '126': ['hip', tile],
  '127': ['long', tile],
  '131': ['long', zinc],
  '28': ['long', zinc],
  '31': ['hip', zinc],
  '33': ['long', zinc],
  '34': ['long', zinc],
  '35': ['hip', tile],
  '38': ['hip', lead],
  '42': ['lantern', lead],
  '45': ['terrace', lead],
  '53': ['long', zinc],
  '59': ['long', zinc],
  '60': ['hip', lead],
}

function roof(m: Mass, cover: Cover, color: number, wide: number, deep: number, y: number) {
  const finish =
    color === glazing
      ? Finish.glassRoof
      : [tile, rose, slate].includes(color)
        ? Finish.slate
        : Finish.lead
  const parapet = (w: number, d: number, at: number, high: number) => {
    for (const s of [-1, 1]) {
      m.box(0, at, (s * (d - 0.3)) / 2, w, high, 0.3, stone)
      m.box((s * (w - 0.3)) / 2, at, 0, 0.3, high, d - 0.6, stone)
    }
  }
  const skylight = (x: number, z: number, w: number, d: number, at: number) => {
    m.box(x, at, z, w, 0.35, d, zinc, Finish.lead)
    if (w >= d) m.roof(x, at + 0.35, z, w, d * 0.22, d, 0.2, glazing, Finish.glassRoof)
    else m.at(x, 0, z, 90, () => m.roof(0, at + 0.35, 0, d, w * 0.22, w, 0.2, glazing, Finish.glassRoof))
  }
  // Every ridge runs along the longer side.
  if (deep > wide) {
    m.at(0, 0, 0, 90, () => roof(m, cover, color, deep, wide, y))
    return
  }
  if (cover === 'hip' || cover === 'long') {
    const w = wide + 1.3,
      d = deep + 1.3
    const rise = d * (cover === 'hip' ? 0.27 : 0.2)
    m.roof(0, y, 0, w, rise, d, cover === 'hip' ? Math.min(d * 0.5, w * 0.46) : 0.01, color, finish)
    // A gutter, and lead rolled over the ridge.
    m.box(0, y - 0.12, 0, w + 0.24, 0.16, d + 0.24, zinc, Finish.lead, Finish.lead)
    const ridge = cover === 'hip' ? Math.max(0.5, w - d) : w - 0.2
    m.box(0, y + rise - 0.08, 0, ridge, 0.2, 0.34, zinc, Finish.lead, Finish.lead)
    if (cover === 'long') {
      const n = Math.max(1, Math.round(w / 11))
      for (let i = 0; i < n; i++)
        m.box(
          (i + 0.5 - n / 2) * (w / n),
          y + rise - 0.3,
          0,
          1.4,
          1,
          1.1,
          zinc,
          Finish.lead,
          Finish.lead,
        )
    }
    return
  }
  if (cover === 'sheds') {
    const n = Math.max(2, Math.round(wide / 5)),
      size = wide / n
    m.box(0, y, 0, wide, 0.3, deep, lead, Finish.lead, Finish.lead)
    for (let i = 0; i < n; i++)
      m.at((i + 0.5) * size - wide / 2, 0, 0, 90, () =>
        m.roof(0, y + 0.3, 0, deep - 0.4, size * 0.3, size, 0.1, color, finish),
      )
    return
  }
  m.box(0, y, 0, wide - 0.4, 0.12, deep - 0.4, color, finish, finish)
  parapet(wide + 0.5, deep + 0.5, y, 0.75)
  if (cover === 'terrace') {
    skylight(wide * 0.1, 0, wide * 0.42, deep * 0.42, y + 0.1)
    m.box(-wide * 0.33, y, deep * 0.18, 1.5, 1.6, 1.2, stone)
  } else if (cover === 'lantern') {
    const w = wide * 0.52,
      d = deep * 0.56
    m.box(0, y, 0, w, 2.1, d, stone)
    m.box(0, y + 0.7, 0, w + 0.06, 0.9, d + 0.06, 0x2a2f30, Finish.window)
    m.box(0, y + 2.1, 0, w + 0.7, 0.25, d + 0.7, stone, Finish.stone, Finish.lead)
    if (color === tile) m.roof(0, y + 2.35, 0, w + 0.7, d * 0.25, d + 0.7, d * 0.35, tile, Finish.slate)
    else skylight(0, 0, w * 0.6, d * 0.6, y + 2.3)
  } else {
    // Turkey: an eight-sided cream dome over the western half and a flat
    // roof over the other. Size and place from the air and from A45418.
    const at = -wide * 0.3,
      off = 1.4,
      r = deep * 0.26
    m.box(at, y, 0, wide * 0.45, 0.9, deep, stone)
    m.box(at, y + 0.9, off, r * 2.2, 0.5, r * 2.2, cream)
    m.box(at, y + 1.4, off, r * 2.34, 0.16, r * 2.34, cream)
    m.turned(
      at,
      off,
      [
        [r, y + 1.5],
        [r * 0.985, y + 1.5 + r * 0.3],
        [r * 0.9, y + 1.5 + r * 0.6],
        [r * 0.74, y + 1.5 + r * 0.84],
        [r * 0.5, y + 1.5 + r * 1.02],
        [r * 0.22, y + 1.5 + r * 1.12],
        [0.1, y + 1.5 + r * 1.17],
      ],
      8,
      color,
      Finish.stone,
      false,
    )
    const top = y + 1.5 + r * 1.15
    m.turned(
      at,
      off,
      [
        [0.16, top],
        [0.07, top + 0.2],
        [0.2, top + 0.42],
        [0.2, top + 0.56],
        [0.05, top + 0.76],
        [0.1, top + 0.9],
        [0, top + 1.25],
      ],
      8,
      0xb98f3e,
      Finish.lead,
    )
  }
}

// The shopping galleries carried a flat lead roof with a strip of glass.
function strip(m: Mass, x: number, z: number, wide: number, long: number, y: number) {
  // The deck ends inside the stone bands, a centimetre from every face of theirs.
  m.box(x, y + 0.01, z, wide - 0.02, 0.11, long - 0.02, lead, Finish.lead, Finish.lead)
  for (const s of [-1, 1]) m.box(x + (s * (wide - 0.3)) / 2, y, z, 0.3, 0.45, long, stone)
  const n = Math.round(long / 10)
  for (let i = 0; i < n; i++)
    m.at(x, 0, z + (i + 0.5 - n / 2) * (long / n), 90, () => {
      m.box(0, y, 0, 6.4, 0.4, 2.6, zinc, Finish.lead)
      m.roof(0, y + 0.4, 0, 6.4, 0.5, 2.6, 0.2, glazing, Finish.glassRoof)
    })
}

export const plain = (p: Place) =>
  !!covers[p.ref] &&
  (['hall', 'gallery'].includes(p.kind) || p.ref === '63') &&
  !(p.ref === '78' && p.d > 20)

export function plainRoofs(m: Mass) {
  strip(m, -64.43, 181.42, 8.7, 108.8, 6.27)
  m.at(-94.04, 0, 129.72, 90, () => strip(m, 0, 0, 8.7, 53.4, 6.27))
  strip(m, 63.01, 163, 8.7, 74, 6.27)
  for (const p of places)
    if (plain(p)) m.at(p.x, 0, p.z, p.rot, () => roof(m, ...covers[p.ref], p.w, p.d, p.h + 0.27))
}
