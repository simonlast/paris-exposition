import { lawn, turfed } from './gardens.ts'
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
import { pomoneSteps, pomoneArcade, maitriseArcade, southSeats, endFixtures } from './model.ts'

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
  // A45587S and A47096S both show a darker vessel at the south end.
  // Its belly value is estimated. Keep the glancing light in the shader.
  urn(139.3, 0, 0x71716e)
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

// The paired pierced grilles have four narrow openings across, five
// courses down and a broad, tapering ornament above (A45587S, x2470).
function arcade(site: typeof pomoneArcade, terrace: number, hasReturn: boolean) {
  const { x: axis, scale, datum, first, bays } = site
  const pitch = site.pitch / scale,
    recess = site.recess / scale,
    floor = (terrace - datum) / scale
  group(axis, datum, first, 90, () => {
    // Fit the whole measured section, keeping the stair landing at its true level.
    function slab(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      ry = 0,
      rx = 0,
      rz = 0,
    ) {
      const base = y === terrace ? floor : y
      box(
        x * scale,
        base * scale,
        z * scale,
        w * scale,
        (y + h - base) * scale,
        d * scale,
        c,
        ry,
        rx,
        rz,
      )
    }
    const length = pitch * bays,
      extension = (first - site.start) / scale - 0.36,
      overhang = 0.31,
      center = (length - extension + overhang) / 2,
      roofLength = length + extension + overhang,
      frame = 0x302f32,
      band = 0x7e7468,
      brass = 0xa58d67

    slab(center, 4.19, -3.675, roofLength + 0.7, 0.22, 7.89, 0x29262a)
    slab(center, 4.326, 0.03, roofLength + 0.72, 1.574, 0.612, band)
    slab(center, 5.86, -3.78, roofLength + 0.82, 0.15, 8.29, frame)
    slab(center, 5.951, 0.363, roofLength + 0.8, 0.044, 0.061, 0xab9476)
    slab(center, 4.249, 0.313, roofLength + 0.72, 0.071, 0.056, 0x251f1d)
    // Close the depth between soffit and cap at the south end.
    slab(length + 0.545, 4.39, -1.51, 0.19, 1.48, 2.7, frame)
    // La Construction Moderne, 6 Sept 1925 p.578. The soffit turns
    // down into the shopfront. Its radius and red courses are estimates.
    const span = length - 0.56
    slab(length / 2, 3.71, -recess + 0.108, span, 0.068, 0.046, 0x342927)
    for (let i = 0; i < 5; ++i) {
      const t = ((i + 0.5) * Math.PI) / 10
      const r = 0.454
      slab(
        length / 2,
        3.754 + r * Math.sin(t) - 0.023,
        -recess + 0.572 - r * Math.cos(t),
        span,
        0.046,
        0.16,
        0x372f32,
        0,
        t - Math.PI / 2,
      )
    }
    // Three black soffit boards over a recessed oxblood lining.
    slab(length / 2, 4.174, -1.05, span, 0.032, 2.14, 0x793c30)
    for (const d of [0.2, 1.1, 2]) slab(length / 2, 4.156, -d, span, 0.041, 0.8, 0x29262a)

    function pier(x: number, returned = false) {
      // Keep the surveyed facing and inset the estimated rear. The
      // southern plinth crosses the terrace edge, so seat it on grade.
      const terminal = x === length
      const foot = terminal && hasReturn ? -datum / scale : terrace
      const heel = (terminal || returned ? site.endHeel : site.pierHeel) / scale
      function course(
        y: number,
        top: number,
        width: number,
        front: number,
        rear: number,
        color: number,
      ) {
        slab(x, y, (front - rear) / 2, width, top - y, front + rear, color)
      }
      course(terrace, 4.274, 1.08, 0.315, heel - 0.005, frame)
      course(foot, 1.014, (2 * site.halfPier) / scale, terminal ? 0.397 : 0.4, heel, 0x292629)
      course(1.008, 1.044, 1.28, 0.392, heel - 0.009, 0x3e3839)
      // A47099. Broad, dark projecting cheek and underside below the spray.
      relief('galleryChest', flowerChest, x * scale, 0, 0, scale, scale, scale, 0x322c2c)
      // Four openings across, five down. A45587S and A47152S give
      // 19 and 13 pixels per row, A47099 resolves the two end reliefs.
      // One deep plate seats both end clusters and the two folded
      // returns. Keep the field below the bars dark, as in the scans.
      slab(x, 1.589, 0.327, 0.466, 1.438, 0.054, 0x3b332d)
      for (let j = 0; j < 5; j++) slab(x + 0.079 * (j - 2), 2.025, 0.353, 0.018, 0.768, 0.037, brass)
      for (let j = 0; j <= 5; j++) slab(x, 2.032 + j * 0.147, 0.369, 0.338, 0.023, 0.022, brass)
    }
    // The northern end and returning opening are visible at left in A47152S.
    // Return a bay at right angles. The masonry behind it is estimated.
    if (hasReturn) {
      const turn = (site.turn - axis) / scale
      const depth = (first - site.start) / scale - 0.326
      group(-depth * scale, 0, -(turn + pitch) * scale, 90, () => {
        const mid = pitch / 2
        slab(mid - 0.664, 4.33, 0.03, pitch + 3.56, 1.57, 0.612, band)
        slab(mid - 0.668, 4.249, 0.313, pitch + 3.568, 0.071, 0.056, 0x251f1d)
        slab(mid, 4.751, 0.371, pitch, 0.233, 0.07, 0x504d51)
        slab(mid, terrace, -0.38, pitch, 0.82, 0.256, frame)
        // A45587S sees daylight beyond the first pier. Stop the backing
        // at the last upright and return the soffit and apron to the jamb.
        const edge = mid + 0.96
        slab(edge / 2, terrace, -0.526, edge, 3.63, 0.08, 0x211e23)
        for (const dz of [-0.96, 0, 0.96]) slab(mid + dz, terrace, -0.47, 0.063, 3.64, 0.093, frame)
        slab(-1.793, terrace, -0.393, 1.24, 5.248, 0.355, frame)
        slab(mid, 3.46, -0.38, pitch, 0.76, 0.256, frame)
        slab(0.45, terrace, -0.26, 0.3, 3.64, 0.3, frame)
        // Close the side of the open light against the full corner pier.
        slab(pitch - 0.15, terrace, -0.42, 0.3, 3.64, 0.24, frame)
        slab(-1.05, terrace, 0, 2.79, 3.64, 0.62, frame)
        pier(pitch, true)
      })
      slab(-0.578, terrace, -0.31, 0.473, 3.64, 1.24, frame)
      slab(-0.433, 4.751, 0.371, 0.866, 0.233, 0.07, 0x504d51)
    } else {
      // The wall at the northern boundary continues into the unsurveyed middle.
      slab(-extension, terrace, -3.6, 0.38, 5.23, 7.3, frame)
      slab(length + 0.36, terrace, -3.6, 0.38, 5.23, 7.3, frame)
    }
    for (let i = 0; i <= bays; i++) {
      const x = i * pitch
      pier(x)
      if (i === bays) break
      const mid = x + pitch / 2
      slab(mid, 4.751, 0.371, pitch, 0.233, 0.07, 0x504d51)
      // Deep head, dark returns and a set-back glazed plane. The left bay
      // in the June plate has daylight through a gap, represented by the
      // existing open end between the gallery and its western neighbour.
      slab(mid, terrace, -recess, pitch, 3.57, 0.157, 0x211e23)
      slab(mid, terrace, -recess + 0.087, pitch - 0.34, 0.474, 0.077, 0x242024)
      for (const sign of [-1, 1]) {
        const u = mid + sign * (pitch / 2 - 0.439)
        slab(u, terrace, -recess + 0.098, 0.18, 3.55, 0.11, 0x272428)
        slab(u, 1.394, -recess + 0.163, 0.055, 2.022, 0.035, 0x62564a)
      }
      // Tall side panels frame a narrower, darker pair. In A45587S the
      // visible light outlines span about 60 then 78 pixels at the right.
      for (const dz of [-1.8, -0.6, 0, 0.6, 1.8])
        slab(mid + dz, 1.08, -recess + 0.135, 0.051, 2.634, 0.12, 0x241e20)
      for (const side of [-1, 1]) {
        // A47096S also resolves a lighter rectangle, inset below a dark head.
        const u = mid + side * 1.2
        for (const s of [-1, 1])
          slab(u + s * 0.574, 1.389, -recess + 0.146, 0.022, 1.645, 0.05, 0xb39a71)
        for (const y of [1.388, 3.02]) slab(u, y, -recess + 0.149, 1.17, 0.021, 0.05, 0xb39a71)
      }
      // Shaded returns. Retain the light coming through the end openings.
      if (i === 0 || i === bays - 1) {
        const end = i === 0 ? 0 : length
        const cheek = i === 0 ? 0.67 : 0.81
        slab(end, terrace, -0.275 - cheek / 2, 0.704, 3.56, cheek, frame)
        slab(end, terrace, -recess / 2, 0.614, 0.778, recess, 0x292629)
        slab(end, 3.43, -recess / 2, 0.61, 0.76, recess, frame)
      }
    }
  })
}

// A45572S shows two pale rectangular displays standing proud of the
// glazing. Retain the dark sides, square foot and brass edge. The pale
// fields and diagonal of the board are visible but the copy is not.
function southernDisplay() {
  const { first, pitch, x, recess } = maitriseArcade
  const stone = 0xbab1a1,
    iron = 0x322b28
  const y = southernTerrace.height
  for (const i of endFixtures.cases) {
    const z = first + pitch * i
    box(x, y, z, 1.06, 0.26, 1.71, stone)
    group(x + recess - 0.22, y, z - 0.5 * pitch + endFixtures.offset, 90, () => {
      box(0, 0.58, 0.25, endFixtures.halfWidth * 2, 2.09, 0.48, iron)
      box(0, 0.64, 0.493, 1.19, 1.965, 0.03, 0x716e68)
      for (const a of [-1, 1]) {
        box(a * 0.4, 0.8, -0.075, 0.05, 1.64, 0.22, iron)
        box(a * 0.615, 0.58, 0.513, 0.036, 2.086, 0.047, 0x998151)
        box(0, a < 0 ? 0.582 : 2.635, 0.511, 1.245, 0.033, 0.048, 0xad925e)
      }
    })
  }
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

// La Construction Moderne, 6 Sept 1925 pp.577–578. The dark half-octagonal
// chest under the spray narrows towards its base. Taper and depth inferred.
// The rear edge seats inside the pier at d=.315.
function flowerChest() {
  const base = [
    [0.196, 0.302],
    [0.196, 0.512],
    [0.111, 0.607],
  ]
  const rim = [
    [0.237, 0.302],
    [0.237, 0.524],
    [0.121, 0.638],
  ]
  const p: number[] = []
  const lower: number[][] = [],
    upper: number[][] = []
  for (const s of [-1, 1]) {
    for (const i of s < 0 ? [0, 1, 2] : [2, 1, 0]) {
      lower.push([s * base[i][0], 3.015, base[i][1]])
      upper.push([s * rim[i][0], 3.322, rim[i][1]])
    }
  }
  for (let i = 1; i < lower.length; i++) {
    p.push(...lower[i - 1], ...lower[i], ...upper[i - 1], ...upper[i - 1], ...lower[i], ...upper[i])
    if (i > 1)
      p.push(...lower[0], ...lower[i], ...lower[i - 1], ...upper[0], ...upper[i - 1], ...upper[i])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}

export function pomoneGarden(
  scene: Scene,
  leaves: Texture,
  stucco: MeshStandardMaterial,
  court: Texture,
) {
  stair()
  arcade(pomoneArcade, terrace, true)
  arcade(maitriseArcade, southernTerrace.height, false)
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
  box(36.017, 0, 134.42, 1.897, 0.026, 10.03, 0x52602f)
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
    36.95,
    0.009,
    134.24,
    1,
    0.018,
    9.54,
    0x556130,
  )
  lawn(36.017, 134.42, 1.897, 10.03, 0.03)
  turfed(
    [
      [36.95, 129.47],
      [37.53, 129.47],
      [38.12, 139.01],
      [36.95, 139.01],
    ],
    () => 0.03,
  )
  gardenFinish(scene, leaves, stucco, court)
}
