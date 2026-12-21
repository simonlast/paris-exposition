import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { deck } from './model.ts'
import { both } from './kit.ts'
import { Mold } from './geometry/mold.ts'

// Avenue side, southeast third opening, positive x to the south.
// The river opening stays on its original centre, 460 mm farther north.
export const herbstZ = 21.06
export const herbstFloor = {
  x: 8.875,
  y: deck(0, 20.6) + 0.285,
  z: herbstZ + 1.75,
  width: 5.5,
  height: 3.5,
  reach: 1.08,
  density: 96,
}

// Plate 37. The drapery draws toward the jambs at the foot. One
// continuous section per side with seams running from rail to hem.
function drapes() {
  const mold = new Mold()
  for (const side of both) {
    const at = (j: number, t: number) => {
      const u = j / 48
      const x = 1.286 - u * (0.111 + t * (0.391 + 0.025 * Math.sin(3.3 * t)))
      const wave = 16 * Math.PI * u + 0.17 * Math.sin(22 * u + t)
      return new T.Vector3(side * x, 0.293 + t * 2.48, -0.86 + (0.014 + 0.008 * t) * Math.cos(wave))
    }
    for (let i = 0; i < 4; i++) mold.span(48, (j) => [at(j, i / 4), at(j, (i + 1) / 4)], side > 0)
  }
  const g = mold.geometry()
  g.name = 'Herbst curtains'
  return g
}

// Plate 37, x286–438, hem y415–422. The stepped bound edge and
// longer veil behind the shelves are clearer in Maciet 309-20-69b.
function rearVeil(put: Put, m: Finishes) {
  const cloth = new Mold(),
    binding = new Mold()
  const bottom: T.Vector3[] = []
  const at = (j: number) => {
    const t = j / 6
    const x = -0.587 + 0.132 * t
    const y = 2.517 + 0.032 * Math.cos(0.72 * t - 0.8) + 0.008 * Math.cos(Math.PI * 2 * t)
    const z = -5.19 + 0.017 * Math.cos(Math.PI * 2 * t)
    return new T.Vector3(x, y, z)
  }
  cloth.span(13 * 6, (j) => {
    const p = at(j)
    bottom.push(p)
    return [p, new T.Vector3(p.x, 3.042, p.z)]
  })
  cloth.span(5 * 6, (j) => {
    const p = at(j + 8 * 6)
    return [new T.Vector3(p.x, 0.296 + 0.006 * Math.sin(j), p.z), p]
  })
  binding.cord(bottom, 0.006, 4)
  put(binding.geometry(), m.stone, 0x50483d, 0, 0, 0, 1, 1, 1)
  const mesh = cloth.geometry()
  mesh.name = 'Herbst veil'
  // Three sorts transparent batches by their bounding-sphere centres.
  // The fabric gathers at one side. Centre a conservative sphere on the
  // line joining the two glass centres so it sorts between them both ways.
  const centre = new T.Vector3(0, 1.525, -0.7615).lerp(
    new T.Vector3(-0.46, 1.918, -5.5085),
    (5.19 - 0.7615) / (5.5085 - 0.7615),
  )
  const v = new T.Vector3()
  let radius = 0
  for (let i = 0; i < cloth.p.length; i += 3)
    radius = Math.max(radius, centre.distanceToSquared(v.fromArray(cloth.p, i)))
  mesh.boundingSphere = new T.Sphere(centre, Math.sqrt(radius) + 0.001)
  put(mesh, m.herbstVeil, 0xf6eee1, 0, 0, 0, 1, 1, 1)
}

export function herbstShell(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const { bronze, stone } = m
  const cream = 0xf4f0e6,
    pale = 0xede5d4,
    dark = 0x2d2826,
    edge = 0xaca18e
  function box(
    mat: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(cube, mat, c, x, y, z, w, h, d, 0, 0, angle)
  }

  // The photograph shows the parapet beyond the floor lamp. Both
  // sheets must transmit in either direction. The recessed front is
  // not coplanar with the avenue mirror. Draw each far skin first.
  const front = plane.clone(),
    rear = plane.clone()
  put(rear, m.secondaryGlass, 0xffffff, -0.46, 1.918, -5.507, 3.265, 3.354, 1)
  put(front, m.secondaryGlass, 0xffffff, 0, 1.525, -0.76, 2.604, 2.502, 1)
  put(front, m.secondaryGlass, 0xffffff, 0, 1.525, -0.763, 2.604, 2.502, 1, 0, 0, Math.PI)
  put(rear, m.secondaryGlass, 0xffffff, -0.46, 1.918, -5.51, 3.265, 3.354, 1, 0, 0, Math.PI)
  // Pale stepped reveal surrounding a high letter board.
  box(stone, cream, 0, 3.0415, -0.135, 3.27, 0.405, 0.15)
  box(stone, pale, 0, 3.402, -0.208, 3.307, 0.32, 0.397)
  box(stone, dark, 0, 2.809, -0.508, 2.756, 0.088, 0.65)
  box(bronze, dark, 0, 2.817, -0.127, 2.74, 0.05, 0.133)
  // Vestibule and continuous room. The interior boundaries are
  // ±1.295 m, with ceiling y3.04 behind the soffit, plus the finite outer lining.
  box(stone, cream, 0, 0.219, -0.333, 3.305, 0.064, 0.771)
  box(bronze, edge, 0, 0.234, 0.052, 3.283, 0.049, 0.035)
  box(m.herbstFloor, 0x756957, 0, 0.225, -3.063, 2.721, 0.12, 4.816)
  box(stone, 0x766859, 0, 3.109, -3.076, 2.724, 0.138, 4.699)
  box(stone, dark, 0, 2.921, -0.861, 2.74, 0.32, 0.103)
  for (const s of both) {
    box(
      s > 0 ? m.herbstPaper : stone,
      s > 0 ? 0xdfd8cd : 0x73675a,
      s * 1.351,
      1.655,
      -3.101,
      0.112,
      2.87,
      4.675,
    )
    box(stone, 0x48372b, s * 1.29, 0.346, -3.06, 0.014, 0.122, 4.38)
    // Three V ribs ahead of the splayed cheek. Both facets catch light.
    box(stone, cream, s * 1.503, 1.543, -0.447, 0.304, 2.632, 0.687)
    for (let j = -1; j <= 1; j++)
      box(stone, dark, s * (1.494 + j * 0.096), 1.54, -0.098, 0.038, 2.605, 0.038, Math.PI / 4)
    box(stone, dark, s * 1.358, 1.544, -0.403, 0.074, 2.606, 0.641)
    box(bronze, dark, s * 1.319, 1.519, -0.486, 0.04, 2.528, 0.525)
    box(bronze, dark, s * 1.302, 1.52, -0.743, 0.047, 2.55, 0.092)
    box(bronze, dark, s * 0.769 - 0.021, 1.525, -0.757, 0.045, 2.49, 0.068)
  }
  for (const y of [0.304, 2.748]) box(bronze, dark, 0, y, -0.754, 2.588, 0.049, 0.112)
  put(drapes(), m.valance, 0x655945, 0, 0, 0, 1, 1, 1)

  rearVeil(put, m)
  // The dark return at left stops higher than the freestanding lamp.
  box(stone, dark, -0.926, 2.783, -5.279, 0.716, 0.524, 0.064)
  for (const u of [-0.583, 0.46]) box(bronze, dark, u, 1.65, -5.4, 0.046, 2.76, 0.05)

  // River-side face. Stepped returns take up the two unequal margins
  // at this opening. The proportions behind the lamp are provisional.
  for (const s of both) {
    const inner = s < 0 ? 1.28 : 1.143
    const w = 1.66 - s * 0.46 - inner
    box(stone, 0xcfc5b1, s * (inner + w / 2), 1.907, -5.368, w, 3.404, 0.236)
    box(bronze, dark, s * (inner + 0.022), 1.653, -5.44, 0.056, 2.822, 0.15)
  }
  box(stone, pale, -0.0685, 3.308, -5.363, 2.466, 0.574, 0.23)
  box(bronze, dark, -0.0685, 0.265, -5.465, 2.47, 0.083, 0.106)
  box(bronze, dark, -0.0685, 3.02, -5.461, 2.47, 0.046, 0.11)
}
