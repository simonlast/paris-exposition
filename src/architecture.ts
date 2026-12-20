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
  sign,
  relief,
  pick,
  zinc,
} from './kit'
import { britain } from './britain'
import { places, type Place } from './model'

// A45712S and A46150S show closed gables with pale infill and dark
// edge boards. Fit them to the existing provisional plot-62 roof planes.
function gable() {
  const outline = new Shape()
  outline.moveTo(-0.5, 0)
  outline.lineTo(0.5, 0)
  outline.lineTo(0, 1)
  return new ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
}
function palace(w: number, d: number, h: number, c: number) {
  box(0, 0, 0, w, 16, d, c)
  box(0, 16, 0, w + 0.9, 1.2, d + 1, trim)
  for (const i of both) {
    for (let j = 3; j < d; j += 5) {
      box((i * w) / 2, 3, j - d / 2, 0.6, 11, 3, glass)
      drum(i * (w / 2 + 0.65), 2, j - d / 2 + 2.1, 0.7, 13, cream)
    }
    box(0, 0, i * (d / 2 - 5), w + 3, 20, 13, c)
    box(0, 19.5, i * (d / 2 - 5), w + 4, 1.4, 14, trim)
  }
  // Stone end screens, with a fan of glazing and ribs under the vault.
  for (const side of both)
    group(0, 0, side * (d / 2 + 1.55), side < 0 ? 180 : 0, () => {
      for (let j = -8; j <= 8; j++) {
        const x = (j * w) / 19
        box(x, 3, 0, 3, 11, 0.25, glass)
        drum(x + 1.85, 2, 0.33, 0.55, 14, trim, 10)
        box(x, 15, 0, 4.8, 0.77, 0.92, stone)
      }
      box(0, 17, 0, w + 2, 1, 1, trim)
      for (let i = -5; i <= 5; i++) box(i * 2.1, 2, 1, 1.82, 10, 1.1, dark)
      for (let k = -15; k <= 15; k++) {
        const x = k * w * 0.027,
          top = (h - 16) * 0.86 * Math.sqrt(1 - (x / (w * 0.44)) ** 2)
        box(x, 17, -7.85, w * 0.027, top, 0.25, 0x5c837d)
        box(x, 17, -7.55, 0.21, top, 0.32, 0x2c504d)
      }
    })
  // Long barrel vault, copper ribs and central lantern
  const rw = w * 0.44,
    rh = (h - 16) * 0.87
  for (let i = 0; i < 20; i++) {
    const t = (Math.PI * i) / 20,
      a = (Math.PI * (i + 1)) / 20
    const x = rw * Math.cos(t),
      y = 17 + rh * Math.sin(t),
      xx = rw * Math.cos(a),
      yy = 17 + rh * Math.sin(a)
    box(
      (x + xx) / 2,
      (y + yy) / 2 - 0.4,
      0,
      Math.hypot(xx - x, yy - y) + 0.25,
      0.8,
      d - 12,
      i % 2 ? 0x65908a : 0x719e9a,
      0,
      0,
      Math.atan2(yy - y, xx - x),
    )
    box(x, y, 0, 0.66, 0.67, d - 10, 0x42655d)
  }
  for (let j = 0; j < d - 15; j += 10)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 12,
        b = a + Math.PI / 12
      beam(
        rw * Math.cos(a),
        17.5 + rh * Math.sin(a),
        j - d / 2 + 7,
        rw * Math.cos(b),
        17.5 + rh * Math.sin(b),
        j - d / 2 + 7,
        0.86,
        0.74,
        0x467065,
      )
    }
  drum(0, 19, 0, 24, 13, 0x598379, 32)
  oval(0, 20, 0, 49, 25, 49, 0x6b9586)
  drum(0, 44, 0, 4, 3, 0x366258)
  drum(0, 47, 0, 2, 9, 0x41655f, 8, 0.07)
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
  if (['53', '54', '76', '78', '131'].includes(ref) && Math.abs(p.z) < 80)
    box(0, -8.6, 0, w + 0.5, 8.6, d + 0.5, stone)
  const c = pick([0xe8d8c1, 0xf5efe4, 0xeedcc4, 0xe6d6b9, 0xf7eddb])
  if (ref === '55') return
  // Pomone has its own glass, stone and planting batches in world.ts.
  if (kind === 'pomone') return
  if (ref === '76' && w > 40) return britain(p)
  if (kind === 'palace') return palace(w, d, h, c)
  if (kind === 'tower') return tower(w, h)
  if (kind === 'octagon' || kind === 'louvre') return roundHouse(w, h, c, kind === 'louvre')
  if (kind === 'boat') return quayBoat(p)
  if (kind === 'gate' || kind === 'honour') {
    const n = kind === 'gate' ? 8 : 4
    for (let j = 0; j < n; j++) {
      const x = n === 8 ? 10 * Math.sin(((j + 0.5) * Math.PI) / 4) : [-15, -11, 11, 15][j]
      const z = n === 8 ? 10 * Math.cos(((j + 0.5) * Math.PI) / 4) : 0
      box(x, 0, z, 2.6, h, 2.6, cream)
      box(x, h - 1, z, 3.4, 0.4, 3.4, stone)
      box(x, h - 0.63, z, 3.1, 0.64, 3.1, gold)
    }
    if (n === 4) sign('EXPOSITION   •   1925', 0, h - 1.6, 0, 21, 2.8, 180)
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
    sign('VILLAGE FRANÇAIS', 0, 5, -d / 2 - 0.31, 7.3, 1.12, 180)
    return
  }
  const low = ['hotel', 'maitrise', 'poland', 'ussr', 'tourism', 'chalet', 'japan'].includes(kind)
  const height = kind === 'petit' ? 15 : low ? Math.min(7, h * 0.68) : h
  box(0, 0, 0, w, height, d, c)
  box(0, 0, 0, w + 0.4, 0.55, d + 0.4, 0x9f9079)
  box(0, height - 0.48, 0, w + 0.44, 0.47, d + 0.44, stone)
  box(0, height, 0, w + 0.9, 0.26, d + 0.9, trim)
  const pillars = ['court', 'colonnade', 'gallery', 'petit'].includes(kind)
  for (const a of [0, 90, 180, 270])
    group(0, 0, 0, a, () => {
      const len = a % 180 ? d : w,
        front = (a % 180 ? w : d) / 2
      const n = Math.max(1, Math.round(len / (pillars ? 4.6 : 5)))
      const gap = len / n
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * gap - len / 2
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
  } else if (kind === 'tourism') {
    box(0, 0, 0, 5, 22, 5, 0xb3654b)
    box(0, 21, 0, 7.7, 2.4, 7.7, cream)
  }
  if (kind === 'court' || kind === 'gallery') {
    for (const i of both)
      for (const j of both) {
        // The photographed garden arcade replaces this placeholder turret.
        if (ref === '50' && i === -1 && j === -1) continue
        box(i * w * 0.48, 0, j * d * 0.48, 2.6, h + 2, 2.6, c)
        box(i * w * 0.48, h + 1.88, j * d * 0.48, 3.1, 0.51, 3.1, stone)
      }
  }
  if (
    ['62', '64', '67', '75', '76', '83', '84', '16', '17', '37', '40', '14', '15', '66'].includes(ref)
  ) {
    const face = p.z > 0 ? (p.x < 0 ? 90 : -90) : p.z < -187 ? 0 : 180
    sign(
      p.name.split(' · ')[0].toUpperCase(),
      Math.sin((face * Math.PI) / 180) * (w / 2 + 0.15),
      height - 0.94,
      Math.cos((face * Math.PI) / 180) * (d / 2 + 0.15),
      Math.min(8, (face % 180 ? d : w) * 0.77),
      0.94,
      face,
    )
  }
}
export function architecture() {
  for (const p of places) if (p.kind !== 'shops') group(p.x, 0, p.z, p.rot, () => pavilion(p))
  // Les Invalides, skyline only
  group(0, 0, 695, 0, () => {
    box(0, 0, 0, 228, 17, 58, stone)
    box(0, 17, 0, 228, 6, 57, zinc)
    for (let j = -108; j < 109; j += 4) {
      for (let y = 1; y < 17; y += 5) box(j, y, -29, 1.79, 3, 0.6, dark)
      if (j % 12 === 0) box(j, 22, -21, 1.6, 4, 1.25, stone)
    }
    box(0, 0, -28, 39, 25, 9, cream)
    drum(0, 0, 143, 26, 47, cream, 32)
    drum(0, 47, 143, 24, 16, 0xc9b998, 32)
    drum(0, 63, 143, 25, 2, cream, 32)
    oval(0, 42, 143, 48, 52, 48, gold)
    for (let i = 0; i < 24; i++) group(0, 0, 143, 15 * i, () => drum(0, 47, 24, 1, 16, trim))
    drum(0, 90, 143, 5, 10, stone)
    drum(0, 100, 143, 5, 7, gold, 12, 0)
    drum(0, 107, 143, 0.47, 5, gold)
  })
}
