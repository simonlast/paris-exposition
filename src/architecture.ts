import { maitrise } from './maitrise.ts'
import { maitriseTrim } from './maitriseTrim.ts'
import { honour } from './honour.ts'
import { gant } from './gant.ts'
import { clichy } from './clichy.ts'
import { tourism } from './tourism.ts'
import { corne, tamise } from './restaurants.ts'
import { belgium } from './belgium.ts'
import { italy } from './italy.ts'
import { Shape, ExtrudeGeometry } from 'three'
import { petitDrum, petitSlate, petitZinc, petitRoof } from './petitDome.ts'
import { quayBoat } from './quayBoat'
import { primavera } from './primavera'
import {
  box,
  group,
  drum,
  oval,
  beam,
  both,
  cream,
  stone,
  trim,
  dark,
  gold,
  glass,
  relief,
  pick,
  zinc,
} from './kit'
import { maumejean } from './maumejean'
import { britain } from './britain'
import { places, pomoneArcade, maitriseArcade, type Place } from './model'

// A45712S and A46150S show closed gables with pale infill and dark
// edge boards. Fit them to the existing provisional plot-62 roof planes.
function gable() {
  const outline = new Shape()
  outline.moveTo(-0.5, 0)
  outline.lineTo(0.5, 0)
  outline.lineTo(0, 1)
  return new ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
}
function tower(w: number, h: number) {
  box(0, 0, 0, w * 0.91, 21, w * 0.91, cream)
  for (const a of [0, 90, 180, 270])
    group(0, 0, 0, a, () => {
      for (const j of [6, 13, 19, 23, 26]) {
        box(0, j, w * 0.46, w * 0.85, 2.6, 0.25, glass)
        for (let i = -3; i <= 3; i++) box(i * w * 0.11, j, w * 0.48, 0.19, 2.6, 0.4, cream)
      }
      for (const x of both) box(x * w * 0.39, 0, w * 0.43, 1.27, 21, 1.65, trim)
    })
  for (const i of [21, 22, 25.7, 29]) {
    box(0, i, 0, w + 0.35, 0.47, w + 0.35, stone)
    box(0, i + 0.44, 0, w + 1, 0.21, w + 1, cream)
  }
  box(0, 21, 0, w * 0.88, 8, w * 0.88, 0x55524a)
  for (const x of both)
    for (const z of both) {
      drum(x * w * 0.43, 0, z * w * 0.43, 1.75, h - 1, trim, 8)
      drum(x * w * 0.43, h - 1.4, z * w * 0.43, 2, 0.49, stone, 8)
      oval(x * w * 0.43, h - 1, z * w * 0.43, 3.6, 1.88, 3.6, zinc)
    }
}
function roundHouse(w: number, h: number, c: number, louvre: boolean) {
  drum(0, 0, 0, w * 0.46, h, c, 8)
  for (let j = 0; j < 8; j++)
    group(0, 0, 0, j * 45, () => {
      const a = w * 0.432
      box(0, 0.3, a, w * 0.236, h * 0.63, 0.15, glass)
      for (let k = -1; k <= 1; k++) box(k * w * 0.063, 0.35, a + 0.08, 0.09, h * 0.64, 0.14, stone)
      if (louvre) box(0, h * 0.66, a, w * 0.345, h * 0.28, 0.21, dark)
      for (const i of both) box(i * w * 0.156, 0, a, 0.53, h, 0.64, trim)
    })
  drum(0, h - 0.31, 0, w * 0.5, 0.41, trim, 8)
  if (louvre) {
    drum(0, h, 0, w * 0.5, 1.43, zinc, 8, 0.27)
    drum(0, h + 1.43, 0, w * 0.13, 1.25, cream)
  }
}
function pavilion(p: Place) {
  const { kind, w, d, h, ref } = p
  if (['53', '131'].includes(ref) && Math.abs(p.z) < 80) box(0, -8.6, 0, w + 0.5, 8.6, d + 0.5, stone)
  const c = pick([0xe8d8c1, 0xf5efe4, 0xeedcc4, 0xe6d6b9, 0xf7eddb])
  if (p.d > 20 && ref === '78') return corne()
  if (p.d > 20 && ref === '76') return tamise()
  if (kind === 'tourism') return tourism()
  if (ref === '46') return gant(p)
  if (ref === '40') {
    maitrise()
    maitriseTrim()
    return
  }
  if (ref === '44') {
    if (p.z < 170) group(-p.x, 0, -p.z, 0, clichy)
    return
  }
  if (ref === '54') return maumejean(w, d)
  if (ref === '55') return
  if (ref === '75') return belgium()
  // Pomone has its own glass, stone and planting batches in world.ts.
  if (kind === 'pomone') return
  if (ref === '76' && w > 40) return britain(p)
  // The Grand Palais is drawn with the skyline in backdrop/.
  if (kind === 'palace') return
  if (kind === 'tower') return tower(w, h)
  if (kind === 'octagon' || kind === 'louvre') return roundHouse(w, h, c, kind === 'louvre')
  if (kind === 'boat') return quayBoat(p)
  if (kind === 'honour') return honour()
  if (kind === 'gate') {
    for (let j = 0; j < 8; j++) {
      const x = 10 * Math.sin(((j + 0.5) * Math.PI) / 4)
      const z = 10 * Math.cos(((j + 0.5) * Math.PI) / 4)
      box(x, 0, z, 2.6, h, 2.6, cream)
      box(x, h - 1, z, 3.4, 0.4, 3.4, stone)
      box(x, h - 0.63, z, 3.1, 0.64, 3.1, gold)
    }
    return
  }
  if (kind === 'fountain' || kind === 'pool') {
    drum(0, 0.02, 0, w * 0.51, 0.46, stone, 32)
    drum(0, 0.48, 0, w * 0.48, 0.15, 0x589594, 32)
    if (kind === 'fountain') {
      drum(0, 0.63, 0, 2.86, 1.39, cream, 8)
      for (let j = 0; j < 17; j++) {
        const r = 1.34 - j * 0.063
        drum(0, 2 + j * 0.76, 0, r, 0.77, 0x92b7b6, 8, 0.96)
        drum(0, 2 + j * 0.76, 0, r + 0.18, 0.11, trim, 8)
      }
    }
    return
  }
  if (kind === 'primavera') return primavera()
  if (ref === '120') {
    for (let i = 0; i < 6; i++) {
      const x = ((i - 2.5) * w) / 6,
        H = 6 + (i % 3)
      box(x, 0, 0, w / 6 - 0.1, H, d, cream)
      for (const j of both) {
        box(
          x + (j * w) / 24,
          H + 0.85,
          0,
          w * 0.099,
          0.28,
          d + 0.6,
          i % 2 ? 0x8c4531 : zinc,
          0,
          0,
          -j * 0.47,
        )
        for (const y of [1, 4]) box(x + 2 * j, y, 0, 1.41, 1.75, d + 0.12, glass)
      }
      box(x, 0, 0, 1.5, 3, d + 0.2, dark)
      box(x, H, 0, 4, 1.1, d, stone)
    }
    return
  }
  const low = ['hotel', 'maitrise', 'poland', 'ussr', 'chalet', 'japan'].includes(kind)
  const height = kind === 'petit' ? 15 : low ? Math.min(7, h * 0.68) : h
  // The detailed Pomone arcade wraps the north end of plot 50.
  // Retain the middle section between the two studied stretches.
  const arcade = ref === '50'
  const split = pomoneArcade.end - p.z
  const southSplit = maitriseArcade.start - p.z
  for (const range of arcade ? [pomoneArcade, maitriseArcade] : []) {
    // Pomone turns the corner. The southern section meets the solid
    // middle before the first pier, closing the full rear wall.
    const { end, rear } = range
    const start = range === pomoneArcade ? range.first : range.start
    const span = p.x + w / 2 - rear
    box((w - span) / 2, 0, (start + end) / 2 - p.z, span, 7.21, end - start, c)
  }
  const body = (y: number, lip: number, h: number, tint: number) => {
    const half = (d + lip) / 2
    const from = arcade ? split : -half
    const to = arcade ? southSplit : half
    box(0, y, (to + from) / 2, w + lip, h, to - from, tint)
  }
  body(0, 0, height, c)
  body(0, 0.4, 0.55, 0x9f9079)
  body(height - 0.48, 0.44, 0.47, stone)
  body(height, 0.9, 0.26, trim)
  const pillars = ['court', 'colonnade', 'gallery', 'petit'].includes(kind)
  for (const a of [0, 90, 180, 270])
    group(0, 0, 0, a, () => {
      const len = a % 180 ? d : w,
        front = (a % 180 ? w : d) / 2
      const n = Math.max(1, Math.round(len / (pillars ? 4.6 : 5)))
      const gap = len / n
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * gap - len / 2
        if (
          arcade &&
          (a === 180 || a === 0 || (a === 90 && (x - gap / 2 < split || x + gap / 2 > southSplit)))
        )
          continue
        box(
          x,
          0.48,
          front,
          gap * (pillars ? 0.88 : 0.64),
          height * 0.69,
          0.21,
          pillars ? 0x4e5048 : glass,
        )
        if (pillars) {
          box(x + gap * 0.45, 0, front + 0.31, 0.49, height - 0.42, 0.79, cream)
          box(x, height - 0.88, front + 0.49, gap, 0.69, 1.45, c)
        } else {
          box(x, 0.51, front + 0.13, 0.109, height * 0.68, 0.23, stone)
          box(x, height * 0.52, front + 0.13, gap * 0.64, 0.12, 0.12, stone)
          box(x, height * 0.75, front + 0.19, gap * 0.75, 0.25, 0.56, trim)
        }
      }
    })
  if (kind === 'poland') {
    for (let i = 0; i < 3; i++) {
      const r = 4.9 - 1.11 * i,
        y = 7.2 + 5 * i
      drum(0, y, 0, r, 5, 0x9fb7b3, 8, 0.7)
      for (let k = 0; k < 8; k++)
        group(0, 0, 0, k * 45, () => {
          for (const s of both) beam(s * r * 0.38, y, r * 0.93, 0, y + 5.75, r * 0.65, 0.16, 0.14, dark)
        })
    }
    drum(0, 22, 0, 1.8, 3, gold, 8, 0)
  } else if (kind === 'ussr') {
    box(-w * 0.27, 7, 0, w * 0.37, 4, d, 0xa1372c)
    for (let i = 0; i < 9; i++) box(i * 2.4 - 9, 7.2, 0, 2.73, 0.2, d, 0xb43928, 0, 0, 0.54)
    box(w * 0.4, 0, 0, 0.46, 19, 0.45, 0xb73924)
  } else if (kind === 'hotel' || kind === 'maitrise') {
    box(0, height, 0, w * 0.74, 2.2, d * 0.73, c)
    box(0, height + 2.2, 0, w * 0.55, 1.85, d * 0.52, c)
    if (kind === 'hotel') {
      drum(w * 0.37, 0, 0, 4.83, 10.2, c, 24)
      for (let i = -2; i <= 2; i++)
        group(w * 0.37, 0, 0, -90 + i * 22, () => {
          box(0, 0.4, 4.82, 1.24, 6.64, 0.2, glass)
          for (const x of [-0.55, 0, 0.55]) box(x, 0.4, 4.95, 0.055, 6.64, 0.1, stone)
          for (const y of [2.5, 4.7, 6.9]) box(0, y, 4.95, 1.21, 0.09, 0.1, stone)
          box(0, 8.14, 4.83, 1.3, 0.6, 0.13, stone)
        })
      drum(w * 0.37, 10.2, 0, 5, 0.23, trim, 24)
      drum(w * 0.37, 10.43, 0, 4.74, 0.85, cream, 24, 0.49)
    }
  } else if (kind === 'petit') {
    // The avenue wing rises to 21 m. Its ridge runs through the
    // rotunda, while the rear roof remains a provisional mass.
    const { x, z, width: across, height: up } = petitRoof
    const axis = x - p.x
    const rear = axis + 10.45
    box((rear + w / 2) / 2, height, 0, w / 2 - rear, 4, d - 0.5, zinc)
    for (const side of both) box(axis + side * 5.22, 17.78, 0, 12.16, 0.42, d, zinc, 0, 0, -side * 0.51)
    relief('petit-drum', petitDrum, axis, 0, z - p.z, across, up, across, cream)
    relief('petit-slate', petitSlate, axis, 0, z - p.z, across, up, across, 0x505865)
    relief('petit-zinc', petitZinc, axis, 0, z - p.z, across, up, across, 0x737c85)
  } else if (kind === 'japan' || kind === 'chalet') {
    for (const s of both)
      box(
        s * w * 0.26,
        height + w * 0.107,
        0,
        w * 0.59,
        0.51,
        d + 1,
        kind === 'chalet' ? 0x857450 : zinc,
        0,
        0,
        -s * 0.41,
      )
    if (kind === 'japan') {
      const pitch = 0.41,
        rise = w * 0.5 * Math.tan(pitch)
      // The soffit meets the centreline .22 widths above the eaves.
      relief('japan-gable', gable, 0, height + 0.16, 0, w, rise, d, c)
      const timber = 0x665446
      for (const face of both) {
        const z = face * (d / 2 + 0.045)
        box(0, height + 0.245, z, w, 0.2, 0.22, timber)
        for (const side of both)
          box(
            side * w * 0.25,
            height + rise / 2 - 0.27,
            z,
            (w * 0.5) / Math.cos(pitch),
            0.31,
            0.19,
            timber,
            0,
            0,
            -side * pitch,
          )
      }
    } else box(0, height, 0, w * 0.77, w * 0.109, d * 0.98, zinc)
  }
  if (kind === 'court' || kind === 'gallery') {
    for (const i of both)
      for (const j of both) {
        // The photographed garden arcade replaces this placeholder turret.
        if (ref === '50' && (i === -1 || j === 1)) continue
        box(i * w * 0.48, 0, j * d * 0.48, 2.6, h + 2, 2.6, c)
        box(i * w * 0.48, h + 1.88, j * d * 0.48, 3.1, 0.51, 3.1, stone)
      }
  }
}
export function architecture() {
  for (const p of places)
    if (p.kind !== 'shops')
      group(p.x, 0, p.z, p.rot, () => {
        if (p.ref !== '83') return pavilion(p)
        // The hipped end meets the provisional western wing. Keep one
        // pavilion call so the rest of the district retains its colour seed.
        const span = p.w / 2 + 9.94
        group((span - p.w) / 2, 0, 0, 0, () => pavilion({ ...p, w: span }))
        italy()
      })
}
