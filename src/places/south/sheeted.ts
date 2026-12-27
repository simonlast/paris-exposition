import * as T from 'three'
import { dice, fuse, sheet, type V3 } from '../../kit/southKit.ts'
import { mix } from './plumet.ts'

// A roof of sheets with dark joints, on four corners that run round it. `across` counts
// the sheets along the first side. Their tones differ a little. pc-esplanade-day.
export function sheeted(
  a: V3,
  b: V3,
  c: V3,
  e: V3,
  across: number,
  up: number,
  tone: number,
  seed: number,
) {
  const roll = dice(seed)
  const [A, B, C, E] = [a, b, c, e].map((p) => new T.Vector3(...p))
  const out = new T.Vector3()
    .crossVectors(C.clone().sub(A), E.clone().sub(B))
    .normalize()
    .multiplyScalar(0.012)
  const at = (u: number, v: number) => A.clone().lerp(B, u).lerp(E.clone().lerp(C, u), v)
  const parts = [sheet(1, 1, (u, v) => at(u, v).toArray() as V3, mix(tone, 0x3c3f41, 0.45))]
  const wide = A.distanceTo(B) / across,
    long = A.distanceTo(E) / up
  const [m, n] = [0.018 / wide, 0.014 / long]
  for (let i = 0; i < across; i++)
    for (let j = 0; j < up; j++) {
      const shade = mix(tone, roll() < 0.5 ? 0x7c8082 : 0xd6d8d8, 0.2 * roll() ** 1.5)
      parts.push(
        sheet(
          1,
          1,
          (u, v) =>
            at((i + m + u * (1 - 2 * m)) / across, (j + n + v * (1 - 2 * n)) / up)
              .add(out)
              .toArray() as V3,
          shade,
        ),
      )
    }
  return fuse(...parts)
}
