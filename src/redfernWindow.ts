import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { gown, mannequin } from './westStock.ts'
import { turned } from './turned.ts'

// Both June plates put the brightest tall shape to the left of the lamp,
// with shorter marks at the foot of the right case. The dark window
// resolves neither the cuts of the dresses nor a precise pane division.
const cloth = (() => {
  const g = new Mold()
  for (let i = 0; i <= 64; i++) {
    const u = i / 64
    for (let j = 0; j < 3; j++) {
      const t = j / 2
      const k = g.p.length / 3
      g.p.push(
        u - 0.5 + 0.011 * Math.sin(u * 12) * Math.sin(Math.PI * u) * (1 - t),
        t,
        0.047 * Math.cos(28 * Math.PI * u + 0.37 * t) + 0.006 * Math.cos(7 * Math.PI * u),
      )
      if (i && j) g.indices.push(k - 4, k - 1, k, k - 4, k, k - 3)
    }
  }
  const shape = g.geometry()
  shape.name = 'Redfern · curtain'
  return shape
})()
const roll = turned(
  'Redfern · bolt',
  [
    [0, 0],
    [0.5, 0],
    [0.5, 0.97],
    [0.465, 1],
    [0.165, 1],
    [0.15, 0.934],
    [0, 0.934],
  ],
  12,
)

export function redfernWindow(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const metal = 0x332927,
    fillet = 0xad946f,
    walnut = 0x522d26,
    wall = 0x503635
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    mat = m.stone,
  ) {
    put(cube, mat, c, x, y, z, w, h, d)
  }
  // Full opening underneath the canvas. The arms hinge on both outer
  // stiles. Carry their profiles into the underside of the sign beam.
  box(0, 1.694, -1.523, 5.5, 3.388, 0.054, wall)
  box(0, 3.358, -0.76, 5.495, 0.064, 1.506, wall)
  box(0, 0.079, -0.762, 5.496, 0.186, 1.524, metal)
  for (const s of [-1, 1]) {
    box(s * 2.723, 1.747, -0.77, 0.054, 3.184, 1.481, wall)
    box(s * 2.29, 1.695, -0.03, 0.105, 3.39, 0.117, metal, m.bronze)
    box(s * 2.29, 1.273, 0.024, 0.032, 2.087, 0.025, fillet, m.bronze)
    box(s * 2.717, 1.694, -0.046, 0.066, 3.388, 0.114, metal, m.bronze)
    box(s * 0.44, 1.778, -0.041, 0.065, 3.224, 0.106, metal, m.bronze)
    box(s * 0.448, 1.773, 0.012, 0.012, 3.115, 0.015, fillet, m.bronze)
    // Narrow glass returns and stepped plinth lip run to the outer
    // uprights without bridging the entrance.
    box(s * 1.589, 0.232, -0.763, 2.258, 0.122, 1.487, walnut)
    box(s * 1.589, 0.303, -0.754, 2.257, 0.025, 1.49, fillet, m.bronze)
    box(s * 1.589, 0.28, -0.011, 2.254, 0.022, 0.027, metal, m.bronze)
    put(plane, m.glass.redfern.material, 0xffffff, s * 1.363, 1.837, -0.048, 1.806, 3.057, 1)
    put(plane, m.glass.redfern.material, 0xffffff, s * 2.505, 1.837, -0.048, 0.37, 3.057, 1)
    // Both exposures show narrow vertical glints to either side of the
    // stock. Place a recessed cheek with a fine leading arris, keeping
    // the outer glass continuous.
    const cheek = s < 0 ? -1.886 : 1.69
    box(cheek, 1.824, -1.081, 0.081, 3.024, 0.754, wall)
    box(cheek, 1.825, -0.703, 0.055, 3.03, 0.019, fillet, m.bronze)
    box(cheek, 1.826, -0.692, 0.018, 3.018, 0.014, 0xe7cea0, m.bronze)
    put(cloth, m.stone, s < 0 ? 0x6e4443 : 0x674443, s * 1.581, 0.31, -1.43, 2.251, 3.034, 1)
  }
  box(0, 2.343, -0.037, 0.838, 0.062, 0.095, metal, m.bronze)
  box(0, 0.279, -0.049, 0.844, 0.218, 0.061, metal)
  put(plane, m.glass.redfern.material, 0xffffff, 0, 1.855, -0.042, 0.834, 2.971, 1)
  box(0.348, 1.184, 0.006, 0.046, 0.327, 0.071, metal, m.bronze)
  for (const y of [1.052, 1.313]) box(0.348, y, 0.069, 0.022, 0.025, 0.091, fillet, m.bronze)
  box(0.348, 1.182, 0.116, 0.02, 0.284, 0.025, fillet, m.bronze)
  // Reuse the studio dress, stand and hat block. The shorter tier is
  // deliberately clear of the tall silhouette on the opposite side.
  function plinth(x: number, z: number, w: number, h: number) {
    box(x, 0.3155 + h / 2, z, w, h, w, walnut)
    box(x, 0.3155 + h - 0.043, z, w + 0.006, 0.013, w + 0.006, fillet, m.bronze)
    box(x, 0.3155 + h + 0.014, z, w + 0.026, 0.028, w + 0.026, metal, m.bronze)
    return 0.3435 + h
  }
  const left = plinth(-1.266, -0.741, 0.668, 0.157)
  put(gown, m.relief, 0xe7c6ac, -1.266, left, -0.741, 1.045, 1.067, 1.045, 0, 0, 0.31)
  const right = plinth(1.014, -0.966, 0.581, 0.576)
  put(mannequin, m.relief, 0xe4cca8, 1.014, right, -0.966, 1.115, 1.115, 1.115, 0, 0, -0.55)
  for (const [i, c] of [0xc8b698, 0x984c41, 0x7e8784].entries()) {
    const x = 1.434 + i * 0.25,
      h = 0.574 + i * 0.137
    put(roll, m.stone, c, x, 0.3155, -0.5, 0.239, h, 0.239)
    put(roll, m.stone, 0x42272b, x, 0.3155 + h * 0.578, -0.5, 0.245, 0.051, 0.245)
  }
  for (const [i, c] of [0xbf885a, 0xe6dcc9, 0xefd9bc].entries()) {
    box(1.047 + 0.012 * i, 0.3845 + i * 0.138, -0.49, 0.464 - 0.024 * i, 0.138, 0.351, c)
    box(1.047 + 0.012 * i, 0.3845 + i * 0.138, -0.314, 0.463 - 0.024 * i, 0.087, 0.02, c)
  }
}
