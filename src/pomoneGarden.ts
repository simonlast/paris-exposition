import {
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Vector2,
} from 'three'
import { beam, box, group, relief } from './kit.ts'
import { pomoneSteps, pomoneArcade } from './model.ts'

// A45587S and A47096S. The approach rises eastward. The stair, vessels
// and gallery are registered in plan coordinates, independent of the
// rotation of Pomone's central hall. The depth under the canopy is inferred.
const { terrace, foot, center, width, tread, count, north, south, back } = pomoneSteps
const landing = foot + count * tread,
  curb = 0.732,
  pale = 0xe6d9c5,
  rim = 0xf4e9d7,
  earth = 0x53463a,
  rail = 0x825138

// The flared lip, short neck, full belly and narrow foot are particularly
// clear on the right of A45587S. Continue the profile inside the open rim.
function vessel() {
  const profile = [
    [0, 0],
    [0.24, 0],
    [0.24, 0.048],
    [0.215, 0.075],
    [0.35, 0.115],
    [0.455, 0.225],
    [0.51, 0.4],
    [0.516, 0.55],
    [0.485, 0.73],
    [0.403, 0.92],
    [0.343, 1.052],
    [0.325, 1.14],
    [0.36, 1.183],
    [0.36, 1.225],
    [0.314, 1.225],
    [0.286, 1.143],
    [0, 1.11],
  ]
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    20,
  )
}

function urn(z: number, plinth = 0) {
  const x = 43.445,
    base = curb + plinth,
    height = 1 - plinth / 1.225
  if (plinth) box(x, curb, z, 0.64, plinth, 0.62, pale)
  relief('pomone-vessel', vessel, x, base, z, 1, height, 1, 0xd6cbb6)
  const soil = base + 1.114 * height
  box(x, soil, z, 0.4, 0.026, 0.4, earth)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + z,
      r = 0.084 + 0.052 * i,
      dx = r * Math.cos(a),
      dz = r * Math.sin(a),
      dy = 0.56 - i * 0.068
    beam(x, soil, z, x + dx, soil + dy, z + dz, 0.02, 0.02, 0x56602d)
    for (const t of [0.66, 1])
      relief(
        'pomone-leaves',
        () => new IcosahedronGeometry(0.5),
        x + dx * t,
        soil + dy * t,
        z + dz * t,
        0.186,
        0.178,
        0.164,
        t === 1 ? 0x747940 : 0x47502d,
        i * 37,
      )
  }
}

function railing(start: number, end: number) {
  const x = 43.51
  for (const z of [start, end]) {
    box(x, curb, z, 0.124, 0.894, 0.124, rail)
    box(x, curb + 0.87, z, 0.156, 0.053, 0.156, rail)
  }
  for (const y of [0.13, 0.731]) box(x, curb + y, (start + end) / 2, 0.105, 0.082, end - start, rail)
  const n = Math.ceil((end - start) / 0.32)
  for (let i = 1; i < n; i++)
    box(x, curb + 0.211, start + (i * (end - start)) / n, 0.063, 0.52, 0.072, rail)
}

function stair() {
  const rake = Math.atan(curb / (count * tread))
  // A45587S resolves five bright treads but no measurable overhang.
  // One solid step lets the light separate the tread from the riser.
  for (let i = 0; i < count; i++) {
    const x = foot + (i + 0.5) * tread
    box(x, 0, center, tread, ((i + 1) * terrace) / count, width, pale)
  }
  for (const s of [-1, 1]) {
    const z = center + s * (width / 2 + 0.086)
    box(foot + 0.732, 0.278, z, 1.604, 0.236, 0.18, pale, 0, 0, rake)
    box(foot + 0.06, 0, z, 0.17, 0.244, 0.19, pale)
    for (let i = 0; i < count; i++)
      box(foot + (i + 0.5) * tread, 0, z, tread, 0.137 + i * (curb / count), 0.167, pale)
    // Narrow grass borders and retaining edges on either side of the stair.
    const end = s < 0 ? north : south,
      span = Math.abs(end - z),
      mid = (end + z) / 2
    box(landing + 0.42, terrace, mid, 0.84, curb - terrace, span, pale)
    box(42.49, 0.117, mid, 1.492, 0.312, span, 0x617044, 0, 0, 0.396)
    box(42.27, 0, mid, 0.5, 0.243, span, 0x53633c)
    box(42.82, 0, mid, 0.6, 0.422, span, 0x53633c)
    box(41.79, 0, mid, 0.135, 0.171, span, pale)
    box(41.77, 0.17, mid, 0.155, 0.03, span, rim)
    box(42.47, 0.14, end, 1.58, 0.33, 0.092, pale, 0, 0, 0.396)
    box(42.27, 0, end, 0.5, 0.259, 0.086, pale)
    box(42.9, 0, end, 0.76, 0.473, 0.095, pale)
  }
  urn(122.56)
  urn(126.73, 0.112)
  urn(132.8)
  railing(123.36, 126.17)
  railing(133.52, 135.08)
}

// The frieze shows beaded scrolls around a dark horizontal ribbon.
// Repeat a narrow raised rim and faceted tesserae as one instanced mesh.
// The individual mosaic design remains schematic.
function medallion() {
  const vertices: number[] = []
  function point(t: number, r: number, depth: number) {
    vertices.push(r * Math.cos(t), r * Math.sin(t), depth)
  }
  const count = 30,
    step = (Math.PI * 2) / count
  for (let i = 0; i < count; i++) {
    const t = i * step
    point(t, 0.362, 0)
    point(t, 0.385, 0.01)
    point(t + step, 0.385, 0.01)
    point(t + step, 0.385, 0.01)
    point(t + step, 0.362, 0)
    point(t, 0.362, 0)
    for (const [a, b, c, d] of [
      [-0.31, 0.403, -0.43, 0.5],
      [-0.43, 0.5, 0.43, 0.5],
      [0.43, 0.5, 0.31, 0.403],
      [0.31, 0.403, -0.31, 0.403],
    ]) {
      point(t + step * a, b, 0)
      point(t + step * c, d, 0)
      point(t, 0.442, 0.022)
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  mesh.computeVertexNormals()
  return mesh
}

function arcade() {
  const { pitch, first, recess } = pomoneArcade,
    bays = 5
  // Local x follows the frieze along the quay gallery. Only the run
  // behind the garden is dressed. The arcade continues as plan massing.
  group(pomoneArcade.x, 0, 0, 90, () => {
    const length = pitch * bays,
      center = first + length / 2,
      frame = 0x3d3736,
      band = 0x655647
    box(center, 0, -3.675, length + 0.72, terrace, 7.89, pale)
    box(center, 4.19, -3.675, length + 0.72, 0.22, 7.89, frame)
    box(center, 4.326, 0.03, length + 0.72, 1.574, 0.612, band)
    box(center, 5.86, -3.65, length + 0.82, 0.15, 8.03, frame)

    for (let i = 0; i <= bays; i++) {
      const x = first + i * pitch
      box(x, terrace, 0, 0.71, 3.64, 0.63, frame)
      box(x, terrace, 0.04, 0.84, 0.38, 0.72, 0x292629)
      box(x, 1.45, 0.319, 0.35, 1.54, 0.053, 0x937951)
      for (let j = -1; j <= 1; j++) box(x + 0.094 * j, 1.54, 0.352, 0.05, 1.33, 0.026, band)
      for (let j = 0; j < 5; j++) box(x, 1.49 + j * 0.329, 0.375, 0.36, 0.03, 0.035, 0xb39a6b)
      for (const side of [-1, 1])
        box(x + side * 0.11, 2.977, 0.367, 0.31, 0.49, 0.125, 0xab955f, 0, 0, side * 0.56)
      if (i === bays) break
      box(x + pitch / 2, 4.81, 0.3, pitch - 0.775, 0.29, 0.081, 0x262326)
      box(x + pitch / 2, terrace, -recess, pitch, 3.57, 0.157, 0x302d30)
      for (let j = 0; j < 4; j++) {
        const y = j === 0 ? 4.941 : 5.104
        const d = j === 0 ? 1.205 : 1.474
        relief(
          'pomone-frieze',
          medallion,
          x + (j * pitch) / 4,
          y,
          0.335 + (j % 2) * 0.014,
          d,
          d,
          0.82,
          j === 2 ? 0xdac79b : 0xad966e,
        )
        box(
          x + ((j + 0.5) * pitch) / 4,
          terrace,
          -recess + 0.097,
          0.913,
          3.26,
          0.055,
          j % 2 ? 0x494042 : 0x423d3a,
        )
      }
    }
  })
}

export function pomoneGarden() {
  box((landing + back) / 2, 0, (north + south) / 2, back - landing, terrace, south - north, pale)
  stair()
  arcade()
}
