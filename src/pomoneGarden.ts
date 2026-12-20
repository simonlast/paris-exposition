import { gardenFinish } from './pomoneBeds.ts'
import { pomonePots, pomoneSeats } from './pomoneSeats.ts'
import {
  LatheGeometry,
  CylinderGeometry,
  BoxGeometry,
  type Scene,
  type Texture,
  type MeshStandardMaterial,
  Vector2,
} from 'three'
import { beam, box, group, relief, drum } from './kit.ts'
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
  rail = 0x644736

// The flared lip, short neck, full belly and narrow foot are particularly
// clear on the right of A45587S. Continue the profile inside the open rim.
function vessel() {
  const profile = [
    [0, 0],
    [0.24, 0],
    [0.24, 0.048],
    [0.231, 0.057],
    [0.215, 0.075],
    [0.35, 0.115],
    [0.428, 0.156],
    [0.486, 0.263],
    [0.51, 0.4],
    [0.516, 0.55],
    [0.485, 0.73],
    [0.403, 0.92],
    [0.343, 1.052],
    [0.325, 1.117],
    [0.324, 1.139],
    [0.355, 1.149],
    [0.364, 1.159],
    [0.364, 1.21],
    [0.359, 1.221],
    [0.351, 1.225],
    [0.314, 1.225],
    [0.286, 1.143],
    [0, 1.11],
  ]
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    28,
  )
}

function urn(z: number, plinth = 0, finish = 0xbeb19a) {
  const x = 43.445,
    base = curb + plinth,
    height = 1 - plinth / 1.225
  if (plinth) box(x, curb, z, 0.64, plinth, 0.62, pale)
  relief('pomone-vessel', vessel, x, base, z, 1, height, 1, finish)
  const soil = base + 1.114 * height
  relief(
    'urn-earth',
    () => new CylinderGeometry(1, 1, 1, 20),
    x,
    soil + 0.007,
    z,
    0.287,
    0.078,
    0.287,
    earth,
  )
}

function railing(start: number, end: number, southRun = false) {
  // Four slim uprights are visible beside the right vessel in A45587S.
  // The September sight line constrains the depth of the square post.
  const x = southRun ? 43.7 : 43.51,
    post = southRun ? 0.9 : 0.83,
    low = southRun ? 0.156 : 0.085,
    high = southRun ? 0.7 : 0.64,
    n = southRun ? 5 : Math.ceil((end - start) / 0.32)
  for (const z of [start, end]) {
    box(x, curb, z, 0.124, post, 0.124, rail)
    box(x, curb + post - 0.014, z, 0.156, 0.053, 0.156, rail)
  }
  for (const y of [low, high]) box(x, curb + y, (start + end) / 2, 0.105, 0.082, end - start, rail)
  for (let i = 1; i < n; i++)
    box(x, curb + low + 0.08, start + (i * (end - start)) / n, 0.063, high - low - 0.078, 0.072, rail)
}

function stair() {
  // A45587S resolves five bright treads but no measurable overhang.
  // One solid step lets the light separate the tread from the riser.
  for (let i = 0; i < count; i++) {
    const x = foot + (i + 0.5) * tread
    box(x, 0, center, tread, ((i + 1) * terrace) / count, width, pale)
  }
  for (const s of [-1, 1]) {
    const z = center + s * (width / 2 + 0.086)
    // A solid sloping cheek, with a low square stop and a thin cap.
    relief(
      'pomone-stair-wall',
      () => {
        const g = new BoxGeometry(),
          p = g.attributes.position
        for (let i = 0; i < p.count; i++) {
          const tx = p.getX(i) + 0.5
          p.setY(i, p.getY(i) < 0 ? 0 : 0.211 + tx * (curb - 0.239))
        }
        g.computeVertexNormals()
        return g
      },
      (foot + landing) / 2,
      0,
      z,
      landing - foot,
      1,
      0.18,
      pale,
    )
    beam(foot, 0.211, z, landing, curb - 0.016, z, 0.189, 0.038, rim)
    box(foot + 0.053, 0, z, 0.186, 0.256, 0.194, pale)
    box(foot + 0.053, 0.256, z, 0.193, 0.024, 0.199, rim)
    // Narrow grass borders and retaining edges on either side of the stair.
    const end = s < 0 ? north : south,
      span = Math.abs(end - z),
      mid = (end + z) / 2
    box(landing + 0.42, terrace, mid, 0.84, curb - terrace, span, pale)
    box(42.49, 0.117, mid, 1.492, 0.312, span, 0x4c5b32, 0, 0, 0.396)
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
  // A45587S and A47096S both show a darker vessel at the south end.
  // Its belly value is estimated. Keep the glancing light in the shader.
  urn(132.8, 0, 0x71716e)
  railing(123.36, 126.12)
  railing(133.51, 134.79, true)
}

// The paired pierced grilles have three narrow openings across, five
// courses down and a broad, tapering ornament above (A45587S, x2470).
function arcade() {
  const { pitch, first, recess } = pomoneArcade,
    bays = 5
  group(pomoneArcade.x, 0, 0, 90, () => {
    const length = pitch * bays,
      center = first + length / 2,
      frame = 0x302f32,
      band = 0x564a3d,
      brass = 0xb59968

    box(center, 4.19, -3.675, length + 0.72, 0.22, 7.89, 0x29262a)
    box(center, 4.326, 0.03, length + 0.72, 1.574, 0.612, band)
    box(center, 5.86, -3.65, length + 0.82, 0.15, 8.03, frame)
    box(center, 5.951, 0.363, length + 0.82, 0.044, 0.061, 0xab9476)
    box(center, 4.249, 0.313, length + 0.72, 0.071, 0.056, 0x251f1d)
    for (let i = 0; i <= bays; i++) {
      const x = first + i * pitch
      box(x, terrace, 0, 0.71, 3.64, 0.63, frame)
      box(x, terrace, 0.04, 0.84, 0.38, 0.72, 0x292629)
      box(x, 1.008, 0.048, 0.805, 0.036, 0.688, 0x3e3839)
      box(x, 1.381, 0.319, 0.421, 1.646, 0.044, 0x2f2a25)
      for (let j = -4; j <= 4; j++) box(x + 0.073 * j, 2.98, 0.317, 0.009, 1.29, 0.017, 0x5b4a39)
      for (let j = 0; j < 17; j++) box(x, 3.05 + 0.073 * j, 0.323, 0.654, 0.008, 0.014, 0x5e4d3a)
      box(x, 1.424, 0.341, 0.366, 0.242, 0.025, 0x96774a)
      box(x, 2.727, 0.341, 0.366, 0.262, 0.025, 0x96774a)
      for (let j = 0; j < 4; j++) box(x + 0.102 * (j - 1.5), 1.643, 0.353, 0.019, 1.105, 0.037, brass)
      for (let j = 0; j <= 5; j++) box(x, 1.636 + j * 0.218, 0.369, 0.346, 0.021, 0.022, brass)
      for (let k = 0; k < 5; k++) {
        const u = x + (k - 2) * 0.073
        for (const y of [1.469, 2.847])
          box(u, y, 0.37, 0.053, 0.106, 0.044, 0xb99b6b, 0, 0, (k - 2) * 0.39)
      }
      // Salient fan visible on the rightmost pier of both plates.
      box(x, 2.986, 0.349, 0.296, 0.208, 0.093, 0x7e653f)
      for (let j = -6; j <= 6; j++) {
        const w = j / 6
        beam(
          x + 0.322 * w,
          3.124 - 0.12 * Math.abs(w) + 0.036 * Math.cos(j * 2.4),
          0.388,
          x + 0.211 * w,
          3.705 - 0.277 * Math.abs(w),
          0.353,
          0.072,
          0.153,
          j % 2 ? brass : 0x967b56,
        )
        beam(
          x + 0.311 * w,
          3.204 - 0.125 * Math.abs(w),
          0.473,
          x + 0.157 * w,
          3.666 - 0.23 * Math.abs(w),
          0.417,
          0.045,
          0.057,
          j % 2 ? 0x80643f : 0xc29f5e,
        )
      }
      for (let j = -4; j <= 4; j++) {
        const q = 0.071 * j
        box(x + q, 3.286 - 0.094 * Math.abs(q / 0.284), 0.477, 0.064, 0.116, 0.13, brass, 0, 0, j * 0.22)
      }
      if (i === bays) break
      const mid = x + pitch / 2
      box(mid, 4.81, 0.338, pitch - 1.044, 0.268, 0.012, 0x252326)
      // Deep head, dark returns and a set-back glazed plane. The left bay
      // in the June plate has daylight through a gap, represented by the
      // existing open end between the gallery and its western neighbour.
      box(mid, terrace, -recess, pitch, 3.57, 0.157, 0x211e23)
      box(mid, 3.776, -recess + 0.102, pitch - 0.32, 0.312, 0.049, 0x79583b)
      box(mid, 3.71, -recess + 0.108, pitch - 0.32, 0.068, 0.046, 0x342927)
      box(mid, terrace, -recess + 0.087, pitch - 0.34, 0.474, 0.077, 0x242024)
      for (const sign of [-1, 1]) {
        const u = mid + sign * (pitch / 2 - 0.439)
        box(u, terrace, -recess + 0.098, 0.18, 3.55, 0.11, 0x272428)
        box(u, 1.394, -recess + 0.163, 0.055, 2.022, 0.035, 0x62564a)
      }
      // Tall side panels frame a narrower, darker pair. In A45587S the
      // visible light outlines span about 60 then 78 pixels at the right.
      for (const dz of [-1.8, -0.6, 0, 0.6, 1.8])
        box(mid + dz, 1.08, -recess + 0.135, 0.051, 2.634, 0.12, 0x241e20)
      for (const side of [-1, 1]) {
        // A47096S also resolves a lighter rectangle, inset below a dark head.
        const u = mid + side * 1.2
        for (const s of [-1, 1]) box(u + s * 0.574, 1.389, -recess + 0.146, 0.022, 1.645, 0.05, 0xb39a71)
        for (const y of [1.388, 3.02]) box(u, y, -recess + 0.146, 1.17, 0.021, 0.05, 0xb39a71)
      }
      // Shaded returns. Retain the light coming through the end openings.
      if (i === 0 || i === bays - 1) {
        const end = i === 0 ? first : first + length
        box(end, terrace, -0.68, 0.704, 3.56, 0.81, frame)
        box(end, terrace, -recess / 2, 0.614, 0.778, recess, 0x292629)
        box(end, 3.43, -recess / 2, 0.61, 0.76, recess, frame)
      }
    }
  })
}

// The profile of the outlying chair resolves the crossed legs and
// swept back. Slat spacing and pivot hardware remain estimates.
function foldingChairs() {
  for (const [x, z, bearing] of pomoneSeats)
    group(x, x > 43 ? terrace : x > 35 && x < 41 ? 0.008 : 0, z, bearing, () => {
      const iron = 0x4e493d,
        ash = 0xac8861
      for (const sign of [-1, 1]) {
        const a = sign * 0.187
        beam(a, 0, 0.203, a, 0.442, -0.185, 0.019, 0.022, iron)
        beam(a, 0.439, -0.184, a, 0.813, -0.251, 0.019, 0.021, iron)
        beam(a + sign * 0.018, 0, -0.209, a + sign * 0.018, 0.438, 0.191, 0.016, 0.022, iron)
        box(a, 0.419, 0, 0.025, 0.019, 0.409, iron)
        box(sign * 0.196, 0.217, 0.01, 0.044, 0.032, 0.032, iron)
      }
      for (let i = 0; i < 6; i++) box(0, 0.437, i * 0.069 - 0.173, 0.42, 0.016, 0.059, ash)
      for (let i = 0; i < 2; i++)
        box(0, 0.701 + i * 0.064, -0.222 - i * 0.012, 0.416, 0.05, 0.016, ash, 0, -0.178)
    })
}

export function pomoneGarden(
  scene: Scene,
  leaves: Texture,
  stucco: MeshStandardMaterial,
  court: Texture,
) {
  stair()
  arcade()
  foldingChairs()
  // Square vessels with the double pointed rib visible on the front.
  for (const p of pomonePots) {
    group(p.x, 0, p.z, -135, () => {
      box(0, 0, 0, 1.095, 0.66, 1.095, 0x9f896c)
      box(0, 0.66, 0, 1.123, 0.066, 1.123, 0xae9879)
      box(0, 0.726, 0, 0.998, 0.015, 0.998, earth)
      for (const direction of [0, 90, 180, 270])
        group(0, 0, 0, direction, () => {
          for (const y of [0.473, 0.561])
            for (const s of [-1, 1])
              beam(0, y, 0.556, s * 0.531, y - 0.149, 0.556, 0.021, 0.024, 0x816948)
        })
      drum(0, 0.727, 0, 0.047, p.top - p.height - 0.499, 0x564432, 8, 0.84)
    })
  }
  // Raised return at the far left of A45587S.
  box(35.298, 0, 121.489, 1.236, 0.687, 2.796, pale)
  box(35.298, 0.687, 121.489, 1.249, 0.021, 2.813, rim)
  box(34.817, 0, 127.92, 1.897, 0.026, 10.03, 0x52602f)
  // At the apron the turf runs diagonally to the paving. Floor rays
  // through (465,1634) and (708,1801) of A45587S bound the visible strip.
  relief(
    'pomone-turf',
    () => {
      const g = new BoxGeometry(),
        p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) < 0 ? 0 : 0.875 + 0.6 * p.getZ(i))
      g.computeVertexNormals()
      return g
    },
    35.75,
    0.009,
    127.74,
    1,
    0.018,
    9.54,
    0x556130,
  )
  gardenFinish(scene, leaves, stucco, court)
}
