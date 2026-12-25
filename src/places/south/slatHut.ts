// Under the trees behind the decorators' court A47983 shows a hut of upright slats
// with a pale roof that rises to the south, and a low hoarding of boards on both
// sides of it. The depth of the hut and the far ends of the boards are inferred.
import type * as T from 'three'
import { dice, fuse, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { decorators } from './towerSites.ts'

const { x0, x1, z0, z1 } = decorators.hut
const over = 0.35
const rise = (z: number) => 2.45 + (0.42 * (z - z0)) / (z1 - z0)
const wood = (x: number, y: number, z: number) =>
  mix(0xa1968a, 0x746a5f, cloud((x + z) * 23, y * 2) + 0.15)

export function slatHut() {
  const parts: T.BufferGeometry[] = [],
    roll = dice(2125)
  // One side of upright slats on three rails, with a stout post every metre.
  const side = (ax: number, az: number, bx: number, bz: number) => {
    const long = Math.hypot(bx - ax, bz - az),
      n = Math.round(long / 0.105),
      along = Math.abs(bx - ax) > 0.1
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n,
        z = az + ((bz - az) * k) / n
      const wide = k % 9 === 0 || k === n ? 0.09 : 0.045 + 0.02 * roll()
      parts.push(slab(x, 0, z, along ? wide : 0.03, rise(z) - 0.02, along ? 0.03 : wide, wood))
    }
    for (const y of [0.12, 0.95, 1.95])
      parts.push(
        slab((ax + bx) / 2, y, (az + bz) / 2, along ? long : 0.05, 0.08, along ? 0.05 : long, wood),
      )
  }
  side(x0, z0, x0, z1)
  side(x1, z0, x1, z1)
  side(x0, z0, x1, z0)
  side(x0, z1, x1, z1)

  const wide = x1 - x0 + 2 * over,
    deep = z1 - z0 + 2 * over
  const roof = (u: number, v: number, lift: number): V3 => {
    const z = z0 - over + deep * v
    return [x0 - over + wide * u, rise(z) + lift, z]
  }
  parts.push(
    sheet(
      8,
      10,
      (u, v) => roof(1 - u, v, 0.07),
      (x, _y, z) => mix(0xcfcabf, 0x99948a, cloud(x * 2, z * 2.6)),
    ),
    sheet(8, 10, (u, v) => roof(u, v, 0), 0x6d6458),
    sheet(8, 1, (u, v) => roof(0, u, 0.07 * v), 0xb4aea2),
    sheet(8, 1, (u, v) => roof(1, 1 - u, 0.07 * v), 0xb4aea2),
    sheet(8, 1, (u, v) => roof(1 - u, 0, 0.07 * v), 0xb4aea2),
    sheet(8, 1, (u, v) => roof(u, 1, 0.07 * v), 0xb4aea2),
  )
  // The boards stand on the gravel, nailed to two rails between posts. A47983 looks at their
  // bare face from the west, so posts and rails stand behind it, inferred.
  for (const [from, to] of [
    [z0 - 2.9, z0 - 0.4],
    [z1 + 0.5, z1 + 6.6],
  ]) {
    const n = Math.ceil((to - from) / 2)
    for (let k = 0; k <= n; k++) {
      const z = from + 0.05 + ((to - from) * k) / n
      parts.push(slab(x1 + 0.1, -0.1, z, 0.08, 1.56, 0.08, wood))
    }
    for (const y of [0.3, 1.15])
      parts.push(slab(x1 + 0.036, y, (from + to) / 2 + 0.05, 0.045, 0.08, to - from + 0.12, wood))
    for (let z = from; z < to; z += 0.185) {
      const tone = shade(0xb9b0a1, 0.88 + 0.16 * roll())
      parts.push(
        slab(x1, -0.06, z + 0.09, 0.03, 1.6 + 0.02 * roll(), 0.18, (_x, y, Z) =>
          shade(tone, 0.86 + 0.18 * cloud(Z * 30, y * 1.6)),
        ),
      )
    }
  }
  return fuse(...parts)
}
