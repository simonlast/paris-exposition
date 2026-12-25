import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { stockScale } from './shopStock.ts'

// MAD EALP 0 221. The beaten iron front, the letters, the silver and the crystal
// are baked by tools/storefront/tetard.mjs. This keeps the glass and the carcass.

export const tetardDoor = { rear: -0.56, half: 0.419, h: 3.07, sill: 0.46 }

// The round mirror on the door, inside its silver hoop. It shows what the door
// pane would show at this place, but with all of the light. It hangs just behind.
const mirror = new T.CircleGeometry(0.1744, 64)
mirror.name = 'Tétard · mirror'
mirror.setAttribute(
  'silver',
  new T.BufferAttribute(new Float32Array(mirror.attributes.position.count).fill(1), 1),
)

export function tetard(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const iron = 0x2e2b28
  const { rear, half: door, h, sill } = tetardDoor
  const wing = 0.96,
    outer = 1.45
  // Behind the canvas of the sign.
  put(cube, m.stone, 0x584d46, 0, 3.578, -0.097, 2.916, 1.04, 0.13)
  // Five distinct lights and a recessed door.
  function pane(x: number, z: number, u: number, v: number, material: T.Material = m.secondaryGlass) {
    const span = Math.hypot(x - u, z - v),
      a = Math.atan2(z - v, u - x)
    put(plane, material, 0xffffff, (x + u) / 2, (h + sill) / 2, (z + v) / 2, span, h - sill, 1, 0, 0, a)
    put(cube, m.bronze, iron, (x + u) / 2, 0.345, (z + v) / 2, span, 0.23, 0.052, 0, 0, a)
  }
  pane(-outer, -0.01, -wing, -0.01)
  pane(-wing, -0.01, -door, rear)
  pane(-door, rear, door, rear, m.glass.tetard.material)
  put(mirror, m.secondaryGlass, 0xffffff, 0, 2.1653, rear - 0.032, 1, 1, 1)
  pane(door, rear, wing, -0.01)
  pane(wing, -0.01, outer, -0.01)
  put(cube, m.stone, 0xc1ad98, 0, 3.086, -0.794, 2.914, 0.046, 1.534)
  for (const side of [-1, 1]) {
    // Below the plate only the plainest carcass: a plinth and the wall behind.
    put(cube, m.stone, 0x3a302a, side * 0.952, 0.489, -1.075, 0.966, 0.518, 0.95)
    put(cube, m.stone, 0x4b4038, side * 0.952, 1.905, -1.5, 0.996, 2.32, 0.07)
    put(cube, m.bronze, iron, side * 0.454, 1.64, -1.5, 0.036, 2.84, 0.1)
  }
  for (const { geometry, material } of m.tetard)
    put(geometry, material, 0xffffff, 0, 0, 0, stockScale, stockScale, stockScale)
}
