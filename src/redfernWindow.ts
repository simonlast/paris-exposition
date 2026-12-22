import { displayCase, shopCases } from './displayCases.ts'
import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { emptyRoom } from './emptyShop.ts'

export function redfernWindow(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const metal = 0x332927,
    fillet = 0xad946f,
    walnut = 0x522d26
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
  box(0, 0.079, -0.762, 5.496, 0.186, 1.524, metal)
  // Neither June plate resolves what stood inside.
  const opening = { left: -2.69, right: 2.69, bottom: 0.3, top: 3.33 }
  const lit = emptyRoom(put, m, {
    left: -2.69,
    right: 2.69,
    floor: 0.2,
    ceiling: 3.34,
    depth: 1.5,
    opening,
  })
  displayCase(put, m, cube, shopCases.redfern, lit.key, lit.light)
  for (const s of [-1, 1]) {
    box(s * 2.29, 1.695, -0.03, 0.105, 3.39, 0.117, metal, m.bronze)
    box(s * 2.29, 1.273, 0.024, 0.032, 2.087, 0.025, fillet, m.bronze)
    box(s * 2.717, 1.694, -0.046, 0.066, 3.388, 0.114, metal, m.bronze)
    box(s * 0.44, 1.778, -0.041, 0.065, 3.224, 0.106, metal, m.bronze)
    box(s * 0.448, 1.773, 0.012, 0.012, 3.115, 0.015, fillet, m.bronze)
    // The low plinth stops at the entrance.
    box(s * 1.589, 0.232, -0.05, 2.258, 0.122, 0.06, walnut)
    box(s * 1.589, 0.28, -0.011, 2.254, 0.022, 0.027, metal, m.bronze)
    put(plane, m.glass.redfern.material, 0xffffff, s * 1.363, 1.837, -0.048, 1.806, 3.057, 1)
    put(plane, m.glass.redfern.material, 0xffffff, s * 2.505, 1.837, -0.048, 0.37, 3.057, 1)
  }
  box(0, 2.343, -0.037, 0.838, 0.062, 0.095, metal, m.bronze)
  box(0, 0.279, -0.049, 0.844, 0.218, 0.061, metal)
  put(plane, m.glass.redfern.material, 0xffffff, 0, 1.855, -0.042, 0.834, 2.971, 1)
  box(0.348, 1.184, 0.006, 0.046, 0.327, 0.071, metal, m.bronze)
  for (const y of [1.052, 1.313]) box(0.348, y, 0.069, 0.022, 0.025, 0.091, fillet, m.bronze)
  box(0.348, 1.182, 0.116, 0.02, 0.284, 0.025, fillet, m.bronze)
}
