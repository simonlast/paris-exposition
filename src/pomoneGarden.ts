import { turfed } from './gardens.ts'
import { wireChairs } from './pomoneWire.ts'
import { gardenFinish } from './pomoneBeds.ts'
import {
  bedStone,
  pomoneHedge,
  pomoneBorder,
  pomonePots,
  pomoneSeats,
  pomoneReturn,
  soilDepth,
} from './pomoneSeats.ts'
import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  LatheGeometry,
  CylinderGeometry,
  BoxGeometry,
  type Scene,
  type Texture,
  type MeshStandardMaterial,
  Vector2,
} from 'three'
import { beam, box, group, relief, drum } from './kit.ts'
import { terrace as southernTerrace } from './maitriseGarden.ts'
import { boutiques, type Chart } from './galerie/gallery.ts'
import { pomoneSteps, southSeats, endFixtures } from './model.ts'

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
  const x = 44.645,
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
  const x = southRun ? 44.9 : 44.71,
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

// The 126.8 mm risers are below the resolution of the district sky
// grid. See research/pomone-risers.mjs for the local diffuse integral.
function riserBlock() {
  const g = new BoxGeometry(),
    n = g.attributes.normal
  const faces = new Float32Array(n.count)
  for (let i = 0; i < n.count; i++) faces[i] = n.getX(i) < -0.99 ? 1 : -1
  g.setAttribute('skyDiffuse', new Float32BufferAttribute(faces, 1))
  // From the foot upwards. The first riser sees paving instead of a tread.
  const rows = new Float32Array(count + 4).fill(0.63)
  rows[0] = 0.58
  // Each low stop followed by its flanking retaining edge.
  rows.set([0.57, 0.41, 0.58, 0.49], count)
  g.setAttribute('skyScale', new InstancedBufferAttribute(rows, 1))
  return g
}

function stair() {
  // A45587S resolves five bright treads but no measurable overhang.
  // One solid step lets the light separate the tread from the riser.
  for (let i = 0; i < count; i++) {
    const x = foot + (i + 0.5) * tread
    const h = ((i + 1) * terrace) / count
    relief('pomone-garden-rise', riserBlock, x, h / 2, center, tread, h, width, pale)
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
    relief('pomone-garden-rise', riserBlock, foot + 0.053, 0.128, z, 0.186, 0.256, 0.194, pale)
    box(foot + 0.053, 0.256, z, 0.193, 0.024, 0.199, rim)
    // Narrow grass borders and retaining edges on either side of the stair.
    const end = s < 0 ? north : south,
      span = Math.abs(end - z),
      mid = (end + z) / 2
    box(landing + 0.42, terrace, mid, 0.84, curb - terrace, span, pale)
    box(43.69, 0.117, mid, 1.492, 0.312, span, 0x4c5b32, 0, 0, 0.396)
    box(43.47, 0, mid, 0.5, 0.243, span, 0x53633c)
    box(44.02, 0, mid, 0.6, 0.422, span, 0x53633c)
    relief('pomone-garden-rise', riserBlock, 42.99, 0.0855, mid, 0.135, 0.171, span, pale)
    box(42.97, 0.17, mid, 0.155, 0.03, span, rim)
    box(43.67, 0.14, end, 1.58, 0.33, 0.092, pale, 0, 0, 0.396)
    box(43.47, 0, end, 0.5, 0.259, 0.086, pale)
    box(44.1, 0, end, 0.76, 0.473, 0.095, pale)
  }
  urn(129.06)
  urn(133.23, 0.112)
  // The same pale stone as its two neighbours in A45587S and A47096S.
  urn(139.3)
  railing(129.86, 132.62)
  railing(140.01, 141.29, true)
}

// A47152S and A47153S show a low hipped top with three dark bars
// rising above the northern corner. The setback behind the beaded
// screen keeps the A45587S coping clear. Depth and finish are estimates.
function arcadeRoof() {
  const eave = 1.41,
    crown = 0.655
  group(63.15, 8.205, 110.6, 0, () => {
    box(0, -0.86, 0, 2.68, 0.795, 2.68, 0x625b50)
    box(0, -0.072, 0, 2.85, 0.075, 2.85, 0x413e39)
    relief(
      'gallery-hip',
      () => {
        const g = new BoxGeometry(2, 1, 2)
        const p = g.attributes.position
        for (let i = 0; i < p.count; ++i) {
          const r = p.getY(i) > 0 ? crown : eave
          p.setXYZ(i, p.getX(i) * r, p.getY(i) + 0.5, p.getZ(i) * r)
        }
        g.computeVertexNormals()
        return g
      },
      0,
      0,
      0,
      1,
      0.45,
      1,
      0x918e7e,
    )
    for (const side of [-1, 1]) {
      for (const z of [-0.63, 0, 0.63])
        beam(side * eave, 0, z, side * crown, 0.45, z, 0.036, 0.04, 0x413e39)
    }
  })
}

// A45572S. The board's diagonal is visible, the copy is not.
function southernDisplay() {
  const stone = 0xbab1a1,
    iron = 0x322b28
  const y = southernTerrace.height
  group(endFixtures.board.x, y, endFixtures.board.z, 90, () => {
    for (const s of [-1, 1]) {
      beam(0.322 * s, 0, 0.07, 0.29 * s, 1.76, -0.056, 0.047, 0.056, iron)
      beam(0.322 * s, 0, -0.23, 0.29 * s, 1.3, 0.028, 0.041, 0.044, iron)
    }
    box(0, 1.12, 0, 0.866, 1.43, 0.068, 0x998b72)
    beam(-0.38, 1.19, 0.04, 0.37, 2.45, 0.04, 0.024, 0.015, 0x52463c)
  })
  // The red vertical and pale repeated units are distinct from the
  // pier grilles. Keep the object anonymous.
  group(endFixtures.post.x, y, endFixtures.post.z, 0, () => {
    drum(0, 0, 0, 0.108, 1.68, iron)
    drum(0, 1.678, 0, 0.213, 1.277, 0x532f27)
    for (let i = 0; i < 10; i++) drum(0, 1.716 + 0.123 * i, 0, 0.222, 0.062, 0xc5b69a)
    drum(0, 2.944, 0, 0.233, 0.058, iron)
    drum(0, 3.0, 0, 0.094, 0.104, stone)
  })
}

// The profile of the outlying chair resolves the crossed legs and
// swept back. Slat spacing and pivot hardware remain estimates.
function foldingChairs() {
  for (const [x, z, bearing] of pomoneSeats)
    foldingChair(x, z, bearing, x > 43 ? terrace : x > 35 && x < 41 ? 0.008 : 0)
  for (const [x, z, bearing] of southSeats) foldingChair(x, z, bearing, southernTerrace.height)
}
function foldingChair(x: number, z: number, bearing: number, y: number) {
  group(x, y, z, bearing, () => {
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

// The two diagonal courses narrow where they meet. A47153S resolves the
// light lip and the lower arris. Hidden faces repeat the visible pattern.
// Each station on the side gives corner height, centre height and radius.
function forecourtTub() {
  const profile = [
    [0, 0, 0.504],
    [0.559, 0.777, 0.504],
    [0.572, 0.79, 0.511],
    [0.617, 0.817, 0.511],
    [0.63, 0.83, 0.503],
    [0.947, 0.831, 0.503],
    [0.96, 0.844, 0.51],
    [0.994, 0.994, 0.51],
    [1, 1, 0.504],
    [1, 1, 0.455],
    [0.994, 0.994, 0.45],
    [0.94, 0.94, 0.45],
  ]
  const positions: number[] = []
  // Independent normals along the cut edges, mitred at the corners.
  for (const [x, z] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const point = (row: number, side: number) => {
      const [end, mid, r] = profile[row]
      positions.push((side * x + z) * r, side === 0 ? mid : end, (x - side * z) * r)
    }
    for (let j = 1; j < profile.length; j++)
      for (const k of [-1, 0]) {
        point(j - 1, k)
        point(j - 1, k + 1)
        point(j, k + 1)
        point(j - 1, k)
        point(j, k + 1)
        point(j, k)
      }
  }
  const shell = new BufferGeometry()
  shell.name = 'Pomone · folded vessel'
  shell.setAttribute('position', new Float32BufferAttribute(positions, 3))
  shell.computeVertexNormals()
  return shell
}

// Shared with the short-range ground visibility bake. Keep foliage
// and the tubs out of this pass. Their shade is handled by the grove.
export function forecourtFurniture() {
  foldingChairs()
  wireChairs()
  const b = pomoneBorder
  group(b.x, 0, b.z, 135, () => {
    box(0, 0, 0, b.length, b.rim - 0.019, b.width, 0xb2a899)
    const y = b.rim - 0.019
    for (const side of [-1, 1]) {
      box(0, y, (side * (b.width - 0.034)) / 2, b.length + 0.012, 0.019, 0.046, 0xcfc3b1)
      box((side * (b.length - 0.034)) / 2, y, 0, 0.046, 0.019, b.width - 0.08, 0xcfc3b1)
    }
    box(0, y, 0, b.length - 0.08, 0.011, b.width - 0.08, earth)
  })
}

export function pomoneGarden(
  scene: Scene,
  leaves: Texture,
  stucco: MeshStandardMaterial,
  charts: Chart,
) {
  stair()
  boutiques(scene, charts)
  arcadeRoof()
  southernDisplay()
  forecourtFurniture()
  const bed = pomoneReturn
  group(bed.x, 0, bed.z, 135, () => {
    box(0, 0, 0, bed.length, 0.34, bed.width, bedStone)
    box(-1.278, 0.336, 1.062, 0.416, 0.014, 1.281, earth)
    box(-0.22, 0.337, 0, bed.length + 0.326, 0.012, bed.width - 0.11, earth)
  })
  const row = pomoneHedge
  group(row.x, 0, row.z, 135, () => {
    // The end stones fit under both long edges. Recess their top a
    // few millimetres so the corner joints never share a top face.
    const { length, width, rim } = row
    for (const s of [-1, 1]) {
      box(0, 0, s * (width / 2 - 0.035), length, rim, 0.07, bedStone)
      box(s * (length / 2 - 0.04), 0, 0, 0.072, rim - 0.004, width - 0.12, bedStone)
    }
    box(0, 0, 0, length - 0.14, rim - soilDepth, width - 0.13, earth)
  })
  for (const p of pomonePots) {
    group(p.x, 0, p.z, -135, () => {
      relief('pomone-tub', forecourtTub, 0, 0, 0, 1, p.rim, 1, 0xa69379)
      box(0, p.rim - soilDepth - 0.015, 0, 0.904, 0.015, 0.904, earth)
    })
  }
  // Raised return at the far left of A45587S.
  box(36.498, 0, 127.989, 1.236, 0.687, 2.796, pale)
  box(36.498, 0.687, 127.989, 1.249, 0.021, 2.813, rim)
  // At the apron the turf of the great lawn runs down to the paving without a
  // kerb, along a diagonal. Floor rays through (465,1634) and (708,1801) of
  // A45587S bound its edge, and the plate shows its near corner cut square.
  const rows = Array.from({ length: 27 }, (_, i) => 129.45 + (12.75 * i) / 26)
  const inner = (z: number) => Math.min(37.1, 37.1 + (10.5 / 11.5) * (z - 133.9)) - 0.35
  const outer = (z: number) => (z < 139.4 ? 37.53 + 0.0618 * (z - 129.47) : 38.14 - 0.33 * (z - 139.4))
  const slope = (x: number, z: number) => 0.012 + 0.19 * Math.min(1, Math.max(0, (outer(z) - x) / (outer(z) - inner(z))))
  relief(
    'pomone-bank',
    () => {
      const xyz: number[] = [],
        index: number[] = []
      rows.forEach((z, j) => {
        for (let i = 0; i <= 8; i++) {
          const x = inner(z) + ((outer(z) - inner(z)) * i) / 8
          xyz.push(x, slope(x, z), z)
          if (i && j) index.push(9 * j + i - 10, 9 * j + i - 1, 9 * j + i - 9, 9 * j + i - 9, 9 * j + i - 1, 9 * j + i)
        }
      })
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
      g.setIndex(index)
      g.computeVertexNormals()
      return g
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0x4c5a2c,
  )
  // The blades reach over both edges.
  turfed([...rows.map((z) => [inner(z) - 0.68, z] as const), ...rows.slice().reverse().map((z) => [outer(z) + 0.13, z] as const)], slope, { trim: true })
  gardenFinish(scene, leaves, stucco)
}
