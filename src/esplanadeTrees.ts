import type { Planting } from './foliage.ts'
import { walkable } from './model.ts'

// The four groves beside the esplanade. The vertical air photograph of
// 24 May 1925 (IGN, A-145_0002) shows chestnuts in straight
// rows, 5.35 m apart, whose crowns merge into one dark roof. Holes were left
// for kiosks, courts and lost trees. Each number holds one line of trees
// across the grove, west first, with a bit set wherever the photograph shows
// foliage. Lines are 7 m apart along the rows, which is estimated, because
// the closed crowns hide the trunks.
const west =
  'ee89fad7cfffffcffef7effe000000460ffafceffebfebfe9febbeffefde9d6ffefee77edee000000ffec00000bfebfefeeffef6abdf8fac5efdec3ef7e67efaefcebeef76f72e72c1ef8e'
const east =
  '3713725fd77f77f7ff3ef7f800000000b5ff5ff7ff7ff7ff5eb7eb70f72668b53d6ff67b7ff00000049f7f77f77ff7fb7ff7fb7f97ef7ff7fe7fa7bb7ff7e978b7937f07e75f77bc7ec1ea'
const wave = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453
  return v - Math.floor(v)
}
const groves = [
  { x: -125.7, across: 12, lines: west },
  { x: 65.4, across: 11, lines: east },
]
export const inGrove = (x: number, z: number) => Math.abs(x) > 62 && Math.abs(x) < 128 && z > 229 && z < 582
export function esplanadeTrees(): Planting[] {
  const trees: Planting[] = []
  for (const { x: x0, across, lines } of groves)
    for (let j = 0; j < lines.length / 3; j++) {
      const row = parseInt(lines.slice(3 * j, 3 * j + 3), 16)
      for (let i = 0; i < across; i++) {
        if (!((row >> (across - 1 - i)) & 1)) continue
        const r = wave(i + 13 * j + x0)
        const x = x0 + 5.35 * i + 0.3 * (r - 0.5),
          z = 233.5 + 7 * j + 0.9 * (wave(r * 7) - 0.5)
        const clear = [0, 1, 2, 3, 4, 5].every((k) => walkable(x + 1.1 * Math.cos(k * 1.0472), z + 1.1 * Math.sin(k * 1.0472)))
        if (clear) trees.push({ x, z, height: 15 + 2 * wave(r * 23), width: 0.74 + 0.14 * wave(r * 9), angle: 6.283 * wave(r * 31) })
      }
    }
  return trees
}
