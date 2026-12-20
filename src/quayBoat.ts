import * as T from 'three'
import { group, box, beam, drum, relief, both } from './kit.ts'
import type { Place } from './model.ts'
import { waterLevel } from './renderer/riverCamera.ts'

// The three Poiret barges in A73764X. Work in metres above the water,
// +x toward the bridge, +z toward the left bank. Colours are estimates.
const milk = 0xf1e9d8,
  iron = 0x536062,
  navy = 0x3d506f,
  wine = 0x954739
const halfBeam = 2.5
// Metres from the abutment wall to the edge moulding, inferred from
// the registered waterlines and quay landings. The eastern strip differs.
export const poiretCoping = 3.1

// Round the ends with a slight flare out of the water. The superstructure
// is independent, so the window reveals can recede behind its outer skin.
function hull() {
  const shape = new T.Shape()
  const r = halfBeam
  shape.moveTo(-15, -r)
  shape.lineTo(15, -r)
  shape.absarc(15, 0, r, -Math.PI / 2, Math.PI / 2, false)
  shape.lineTo(-15, r)
  shape.absarc(-15, 0, r, Math.PI / 2, Math.PI * 1.5, false)
  const g = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 5 })
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0.5) pos.setXYZ(i, pos.getX(i) * 0.965, 0, pos.getZ(i) * 0.88)
  }
  g.computeVertexNormals()
  return g
}

// A73765X: close-fitting gores with an independent scalloped skirt.
// Keep the underside visible in the Seine reflection.
function canopy() {
  const vertices: number[] = []
  const count = 10
  function edge(k: number, r: number, y: number) {
    const a = (k * Math.PI * 2) / count
    const fold = Math.abs(Math.sin(k * Math.PI))
    return [r * Math.cos(a), y - fold * 0.018 * r, r * Math.sin(a)]
  }
  function gores(k: number) {
    const hem = Math.abs(Math.sin(k * Math.PI))
    return [
      edge(k, 0, 0.46),
      edge(k, 0.43, 0.38),
      edge(k, 0.8, 0.24),
      edge(k, 1, 0.09),
      edge(k, 1.015, -0.015 - 0.12 * hem),
    ]
  }
  for (let j = 0; j < count * 4; j++) {
    const l = gores(j / 4),
      r = gores((j + 1) / 4)
    for (let n = 0; n < 4; n++) {
      const a = l[n],
        b = r[n],
        c = r[n + 1],
        d = l[n + 1]
      if (n) vertices.push(...a, ...b, ...c, ...a, ...c, ...b)
      vertices.push(...a, ...c, ...d, ...a, ...d, ...c)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  return g
}

// Four short chords per span retain the sag of the upper line. Make the
// wirework a single cached part so every cable needn't be a separate box.
function line(sag: number) {
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.5, 0, 0),
    new T.Vector3(0, -sag * 2, 0),
    new T.Vector3(0.5, 0, 0),
  )
  return new T.TubeGeometry(curve, sag ? 4 : 1, 0.013, 4, false)
}
function rails(left: number, right: number, z: number, y: number, rope: boolean) {
  const n = Math.round((right - left) / 2.7),
    pitch = (right - left) / n
  for (let j = 0; j <= n; j++) {
    const x = left + j * pitch
    box(x, y, z, 0.053, 0.99, 0.053, milk)
    if (j < n) {
      for (const h of [0.48, 0.91]) {
        const sag = rope ? 0.15 : 0
        relief('boat-line' + sag, () => line(sag), x + pitch / 2, y + h, z, pitch, 1, 1, milk)
      }
    }
  }
}

// Repeated arched recesses and radiating treillage on the white boat.
// A47104S shows deep white reveals and a fan of lattice above the glass.
function arch() {
  const shape = new T.Shape()
  shape.moveTo(-1.02, 0)
  shape.lineTo(-0.77, 0)
  shape.lineTo(-0.77, 0.56)
  shape.absarc(0, 0.56, 0.77, Math.PI, 0, true)
  shape.lineTo(0.77, 0)
  shape.lineTo(1.02, 0)
  shape.lineTo(1.02, 1.95)
  shape.lineTo(-1.02, 1.95)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false, curveSegments: 6 })
}
function trellis() {
  const segments: number[] = []
  function strip(a: number, b: number, r: number, R: number) {
    const point = (angle: number, radius: number) => [
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      0,
    ]
    segments.push(
      ...point(a, r),
      ...point(a, R),
      ...point(b, R),
      ...point(a, r),
      ...point(b, R),
      ...point(b, r),
    )
  }
  for (let j = 0; j <= 16; j++) {
    const a = (Math.PI * j) / 16
    strip(a - 0.012, a + 0.012, 0.78, Math.min(1.33, 1.016 / Math.abs(Math.cos(a))))
    if (j < 16)
      for (let i = 0; i < 5; i++) {
        const r = 0.78 + 0.13 * i
        if (r * Math.abs(Math.cos(a + Math.PI / 32)) <= 1.02) strip(a, a + Math.PI / 16, r, r + 0.02)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(segments, 3))
  g.computeVertexNormals()
  return g
}

function flowerBoxes(start: number, end: number, y: number, z: number) {
  box((start + end) / 2, y, z, end - start, 0.25, 0.32, milk)
  const n = Math.round((end - start) / 0.32)
  for (let j = 0; j < n; j++) {
    const x = start + ((j + 0.5) * (end - start)) / n
    relief(
      'boat-leaf',
      () => new T.IcosahedronGeometry(1),
      x,
      y + 0.272 + 0.032 * Math.sin(j * 7.455),
      z + 0.044 * Math.sin(j * 6.77),
      0.29,
      0.175 + 0.05 * Math.cos(j * 2.7),
      0.19,
      j % 2 ? 0x586142 : 0x495541,
    )
    if (j % 3)
      relief(
        'boat-leaf',
        () => new T.IcosahedronGeometry(1),
        x + 0.06,
        y + 0.4 + 0.064 * Math.sin(j * 1.79),
        z,
        0.097,
        0.077,
        0.093,
        j % 5 ? 0xc47357 : milk,
      )
  }
}

function archedCabin(y: number) {
  box(0, 0.58, 0, 24.48, y - 0.62, 4.48, 0x554b40)
  for (const side of both) {
    group(0, 0, 0, side > 0 ? 0 : 180, () => {
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * 2.04
        relief('boat-arch', arch, x, 0.58, 2.24, 1, 1, 1, milk)
        relief('boat-trellis', trellis, x, 1.14, 2.488, 1, 1, 1, 0x827358)
        if (j % 2) box(x, 0.6, 2.23, 1.58, 1.6, 0.052, 0xd8d2bf)
      }
      flowerBoxes(-12.3, 12.3, 0.25, 2.62)
    })
    // The plain end panels have one small recessed window apiece.
    const end = side * 13.64
    box(end, 0.58, 0, 2.8, y - 0.7, 4.77, 0x363735)
    box(side * 15.04, 0.51, 0, 0.1, y - 0.61, 4.96, milk)
    for (const face of both) {
      const z = face * 2.425
      for (const offset of both) box(end + offset * 0.92, 0.58, z, 0.96, y - 0.68, 0.11, milk)
      box(end, 1.76, z, 0.88, y - 1.87, 0.11, milk)
      box(end, 0.58, z, 0.88, 0.14, 0.11, milk)
    }
  }
}

function framedCabin(left: number, right: number, y: number, blue: boolean) {
  const paint = blue ? navy : wine
  const n = blue ? 7 : 10
  const pitch = (right - left) / n
  const width = blue ? 1.47 : 1.24
  box((left + right) / 2, 0.58, 0, right - left, y - 0.68, 4.52, 0x3a4144)
  for (const x of [left, right]) box(x, 0.5, 0, 0.09, y - 0.61, 4.96, paint)
  for (const s of both) {
    const z = s * 2.37
    for (let j = 0; j < n; j++) {
      const x = left + (j + 0.5) * pitch
      const top = y - 0.54
      box(x, top, z, pitch, 0.43, 0.22, paint)
      for (const i of both) {
        box(x + (i * (pitch + width)) / 4, 0.58, z, (pitch - width) / 2, top - 0.58, 0.22, paint)
        box(x + (i * width) / 2, 0.55, s * 2.493, 0.087, top - 0.47, 0.093, milk)
      }
      for (const h of [0.52, top]) box(x, h, s * 2.493, width + 0.18, 0.085, 0.13, milk)
      if (j % 3 !== 1) {
        for (const side of both)
          box(x + side * width * 0.367, 0.6, s * 2.285, 0.265 * width, top - 0.6, 0.035, 0xbcb5ab)
      }
      if (!blue) {
        // Pale mullions and round ports on the plain end panels of A73765X.
        box(x + pitch / 2, 0.58, s * 2.483, 0.105, y - 0.62, 0.05, milk)
      }
    }
  }
}
// A73765X and A45420S show slatted metal chairs around small tables.
function cafe(x: number, y: number, z: number, paint: number) {
  drum(x, y, z, 0.047, 0.7, paint, 6)
  drum(x, y + 0.7, z, 0.37, 0.048, 0xcdbaa1, 12)
  for (const s of both)
    group(x + s * 0.74, y, z, s > 0 ? 0 : 180, () => {
      box(0, 0.42, 0, 0.42, 0.043, 0.42, paint)
      for (const i of both) {
        beam(-0.19, 0, 0.18 * i, 0.24, 0.86, 0.18 * i, 0.027, 0.024, paint)
        beam(0.195, 0, 0.18 * i, -0.17, 0.431, 0.18 * i, 0.027, 0.024, paint)
      }
      for (let k = 0; k < 4; k++) box(0.134 + 0.036 * k, 0.65 + k * 0.074, 0, 0.023, 0.047, 0.43, paint)
    })
}

// Rol 100132 shows four striped standards beside the blue bow. Their
// rotation and colours are an estimate from the monochrome photograph.
function stripe() {
  const v: number[] = []
  for (let i = 0; i < 24; i++) {
    function pt(k: number, side: number) {
      const a = k * 0.24 + side * 0.25
      return [0.097 * Math.cos(a), k / 24, 0.097 * Math.sin(a)]
    }
    for (let j = 0; j < 4; j++)
      v.push(
        ...pt(i, j),
        ...pt(i + 1, j),
        ...pt(i, j + 1),
        ...pt(i + 1, j),
        ...pt(i + 1, j + 1),
        ...pt(i, j + 1),
      )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
const stairEdge = 7.115

function bow() {
  // Both Rol and A45420S resolve the stairs. The visible run in Rol
  // has seven complete intervals of about .875 m and rises about .145 m
  // per tread. The first riser and stairhead remain estimates.
  const start = stairEdge - 3,
    steps = 9,
    end = 11.99,
    tread = (end - start) / steps,
    landing = 1.12
  const level = (i: number) => 2.57 - ((i + 1) * (2.57 - landing)) / (steps + 1)
  // The uninterrupted edge at Rol x2559–3810 is set slightly inboard
  // of the standards. Nothing beyond the visible platform is assumed.
  const front = 16.45
  box((end + front) / 2, 0.575, 0, front - end, landing - 0.604, 4.4, 0x7589a2)
  box((end + front) / 2, landing - 0.042, 0, front - end, 0.042, 4.42, 0xc6c1b3)
  // Rol 751 x825–1620, y5530–5635. A diagonal rises about one metre
  // per metre along the boat. Continue each strip across the step joints.
  const pitch = 0.15
  for (const slope of both) {
    // The cut is measured from the bow floor. Each tread's upper lip
    // masks the ends, so only intersecting diagonals become beams.
    const floor = 0.595
    const extra = Math.ceil((level(0) - floor) / pitch)
    for (let j = -extra; j < (end - start) / pitch + extra; j++) {
      const axis = start + (j + 0.5) * pitch
      const height = (x: number) => floor + slope * (x - axis)
      let left = 0,
        right = 0
      function strip() {
        if (right - left < 0.014) return
        // The rising diagonal dominates Rol's lit face. A45420S also
        // shows the return lattice. Depth and paint remain estimates.
        const raised = slope > 0
        const depth = raised ? 0.027 : 0.011
        for (const side of both) {
          const z = side * (2.289 + depth / 2)
          beam(
            left,
            height(left),
            z,
            right,
            height(right),
            z,
            depth,
            raised ? 0.018 : 0.01,
            raised ? navy : 0x596e87,
          )
        }
      }
      for (let i = 0; i < steps; i++) {
        const upper = axis + slope * (level(i) - 0.048 - floor)
        const a = Math.max(start + i * tread, Math.min(axis, upper))
        const b = Math.min(start + (i + 1) * tread, Math.max(axis, upper))
        if (b <= a) continue
        if (a > right + 1e-6) {
          strip()
          left = a
        }
        right = b
      }
      strip()
    }
  }
  for (let i = 0; i < steps; i++) {
    const x = start + (i + 0.5) * tread
    const y = level(i)
    box(x, 0.565, 0, tread, y - 0.565, 4.58, 0x7589a2)
    box(x, y - 0.048, 0, tread, 0.048, 4.7, 0xc6c1b3)
    for (const side of both) {
      // The two square pots on each side of the tread flank a short
      // crossed panel. Both faces are visible in A45420S and 751.
      const a = 2.21 * side
      for (const edge of [0.014, 0.219]) box(x, y + edge, a, 0.39, 0.015, 0.016, navy)
      for (const direction of both) {
        const z = a + direction * 0.006
        for (let k = -2; k <= 2; k++) {
          const middle = k * 0.11
          const lo = Math.max(-0.19, middle - 0.102)
          const hi = Math.min(0.19, middle + 0.102)
          beam(
            x + lo,
            y + 0.124 + direction * (lo - middle),
            z,
            x + hi,
            y + 0.124 + direction * (hi - middle),
            z,
            0.013,
            0.014,
            navy,
          )
        }
      }
      for (const row of both) {
        const b = x + row * 0.3
        box(b, y - 0.018, a, 0.235, 0.25, 0.235, milk)
        relief(
          'boat-shrub',
          () => new T.IcosahedronGeometry(0.148, 1),
          b,
          y + 0.37,
          a,
          1,
          1.12 + 0.1 * Math.sin(i * 3.6),
          1,
          i % 3 ? 0x3d502c : 0x52643d,
        )
      }
    }
  }
  for (const side of both) {
    for (const [x, halfWidth] of [
      [13.58, 2.37],
      [17.68, 2.08],
    ]) {
      const z = side * halfWidth
      drum(x, -0.33, z, 0.091, 2.08, navy, 12)
      relief('boat-twist', stripe, x, -0.03, z, 1, 1.78, 1, 0xbec0be)
      drum(x, 1.75, z, 0.11, 0.45, 0x985644, 12)
      drum(x, 2.2, z, 0.155, 0.05, milk, 12)
      drum(x, 2.25, z, 0.041, 0.12, navy, 6)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        for (let k = 0; k < 2; k++)
          relief(
            'boat-leaf',
            () => new T.IcosahedronGeometry(1),
            x + 0.104 * Math.sin(a),
            1.86 + 0.2 * k + 0.05 * (j % 2),
            z + 0.104 * Math.cos(a),
            0.038,
            0.05,
            0.038,
            milk,
          )
      }
    }
  }
}
// Fitting a row along the outboard rail of each deck puts the red
// parasols at the white boat's stern in A73764X. Count and spacing
// behind this foreground group are uncertain.
function terrace(y: number, white: boolean) {
  const n = white ? 5 : 6
  for (let j = 0; j < n; j++) {
    const x = white ? 6 - j * 4.6 : 12.75 - j * 5.08
    const z = -1.17
    cafe(x, y, z, iron)
    cafe(x - 0.46, y, 1.03, j % 3 ? iron : navy)
    const rim = y + (white ? 1.65 : 1.81)
    drum(x, y, z, 0.021, rim - y + 0.41, 0x513a26, 6)
    relief('boat-parasol', canopy, x, rim, z, 0.97, 0.9, 0.97, white ? 0xa75140 : 0xd4a24f)
  }
}
// A45420S x960–1260 y1190–1300. The inclined landing runs obliquely
// between a break in the lower promenade rail and the inboard deck.
// Work in blue boat coordinates. The offset berth is 2.88° to the quay.
const accessX = -9.6
function blueGangway(deck: number) {
  const x = accessX,
    z = 2.305
  // The shore sill is centred in the 1.75 m opening at a −62.325.
  const dx = -8.72 - x,
    dz = 4.57 - z
  const length = Math.hypot(dx, dz)
  const rise = deck - 2.27
  beam(x, deck - 0.061, z, x + dx, 2.27 - 0.061, z + dz, 1.12, 0.12, milk)
  for (const side of both) {
    const u = x + (side * 0.51 * dz) / length,
      v = z - (side * 0.51 * dx) / length
    for (const h of [0.48, 0.91]) beam(u, deck + h, v, u + dx, 2.27 + h, v + dz, 0.033, 0.034, milk)
    for (const t of [0, 0.5, 1])
      box(u + t * dx, deck - rise * t - 0.035, v + t * dz, 0.054, 0.985, 0.054, milk)
  }
}
export function quayBoat(p: Place) {
  // A73764X displaces the bankside marks in the plan toward midstream.
  // Keep the map footprints separate from this photographic fit.
  const blue = p.x > -70,
    red = p.x < -100,
    white = !blue && !red
  const paint = blue ? navy : red ? wine : milk
  const deck = white ? 2.7 : 2.57
  // Four standard positions in 751 extend the blue boat toward the
  // bridge. Preserve the separation at the other end in A73764X.
  const extra = blue ? 4.8 : 0
  const offset = blue ? -2.35 : white ? -1.98 : -1.36
  group(blue ? -4.63 : white ? -4.81 : -6.97, waterLevel, offset, blue ? 2.88 : 0, () => {
    relief('boat-hull', hull, extra / 2, -0.72, 0, 1 + extra / 35, 1.32, 1, paint)
    const right = blue ? stairEdge : 15
    if (white) archedCabin(deck)
    else framedCabin(-15, blue ? right : 10.5, deck, blue)
    if (red) {
      box(12.75, 0.56, 0, 4.5, deck - 0.65, 4.96, wine)
      for (const side of both)
        for (let j = 0; j < 3; j++) {
          box(10.5 + 1.5 * j, 0.57, side * 2.49, 0.13, deck - 0.68, 0.055, milk)
          relief(
            'boat-port-lip',
            () => new T.TorusGeometry(0.17, 0.021, 5, 12),
            11.25 + 1.5 * j,
            1.53,
            side * 2.494,
            1,
            1,
            1,
            iron,
          )
          relief(
            'boat-port',
            () => new T.CircleGeometry(0.17, 12),
            11.25 + 1.5 * j,
            1.53,
            side * 2.49,
            1,
            1,
            1,
            0x30302a,
            side < 0 ? 180 : 0,
          )
        }
    }
    box((right - 15) / 2, deck - 0.15, 0, right + 15, 0.15, 5.12, milk)
    for (const side of both) {
      const z = side * 2.34
      if (blue && side > 0) {
        for (const [start, end] of [
          [-14.95, accessX - 0.77],
          [accessX + 0.77, right],
        ]) {
          rails(start, end, z, deck, false)
          flowerBoxes(start, end, deck, side * 2.51)
        }
        continue
      }
      const edge = !blue && side > 0 ? 13.71 : right
      rails(-14.95, edge, z, deck, red)
      flowerBoxes(-14.95, edge, deck, side * 2.51)
    }
    // A45420S shows an open landing at the head of the blue stair.
    for (const x of blue ? [-14.95] : [-14.95, right])
      group(x, 0, 0, 90, () => rails(-2.34, 2.34, 0, deck, false))
    const end = (56 - p.z - 0.1 * p.x) / Math.hypot(1, 0.1) - offset - poiretCoping
    if (!blue) {
      terrace(deck, white)
      // The light gangways in A47104S and A73765X touch the quay coping.
      const x = 14.28
      const rise = deck - 2.27
      box(
        x,
        deck - rise / 2 - 0.074,
        (2.34 + end) / 2,
        1.24,
        0.14,
        Math.hypot(end - 2.34, rise),
        milk,
        0,
        Math.atan2(rise, end - 2.34),
      )
      for (const s of both) {
        const side = x + s * 0.57
        for (const h of [0.25, 0.55, 0.91])
          beam(side, deck + h, 2.34, side, 2.27 + h, end, 0.033, 0.034, milk)
        box(side, 2.25, end, 0.058, 1, 0.058, milk)
      }
    }
    if (red) {
      // Paired pale moorings on the quay-facing side in A73765X.
      // Attachments below the coping are lost behind it in the photograph.
      for (const x of [8.7, 10.7]) {
        const point = (t: number) =>
          [x + 2.6 * t, deck - 0.15 - 0.27 * t - 0.5 * t * (1 - t), 2.54 + (end - 2.54) * t] as const
        for (let k = 0; k < 6; k++) beam(...point(k / 6), ...point((k + 1) / 6), 0.032, 0.032, 0xd0b997)
        drum(x + 2.6, 2.06, end, 0.09, 0.21, iron, 12)
      }
    }
    if (blue) {
      blueGangway(deck)
      group(3, 0, 0, 0, bow)
      // Raised edging on the blue sidewall above the windows (A45420S).
      const bay = (right + 15) / 12
      for (const z of [-2.53, 2.53])
        for (let i = 0; i < 12; i++) {
          relief(
            'boat-line0.15',
            () => line(0.15),
            -15 + (i + 0.5) * bay,
            deck - 0.2,
            z,
            bay,
            1,
            1,
            milk,
          )
        }
      // Mast and spreader visible from the bridge.
      drum(-11, deck, 0, 0.052, 5.35, 0xaa8356, 12)
      box(-11, deck + 4.08, 0, 0.041, 0.05, 1.54, milk)
      for (const side of both)
        beam(-11, deck + 5.14, 0, -11, deck + 4.1, side * 0.77, 0.022, 0.022, milk)
      for (const x of [-13, -7.8, -3.6, 0.6]) for (const side of both) cafe(x, deck, side * 1.16, navy)
    }
  })
}
