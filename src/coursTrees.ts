import type { Planting } from './foliage.ts'
import { clearGround } from './model.ts'

// Trees of the Cours-la-Reine that the plans do not show. The rows are in northTrees.ts.
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const open = (x: number, z: number) =>
  [0, 1, 2, 3, 4, 5].every((k) => clearGround(x + 0.7 * Math.cos(k * 1.0472), z + 0.7 * Math.sin(k * 1.0472)))
// Chestnuts about the ring at the Concorde gate, from A47212S. Trunks before the
// ring are placed by their feet. The crowns seen between the piers are set
// back along their line of sight until a tree of ordinary height fits.
const gate: [number, number, number, number][] = [
  [317.2, -147.2, 16.6, 0.86],
  [317, -133.2, 12.8, 0.7],
  [301.5, -161.9, 12.3, 0.8],
  [356, -127.7, 8.4, 1.05],
  [359.2, -122.8, 8.2, 1.05],
  [356.3, -172.5, 12.1, 0.95],
]
export function coursTrees(): Planting[] {
  // The third trunk before Monaco, where the sight lines of A45403 and A46149 cross.
  const trees: Planting[] = [{ x: 132.05, z: -115.2, height: 18.2, width: 0.72, angle: 4.4, exact: true }]
  for (const [i, [x, z, height, width]] of gate.entries())
    if (open(x, z)) trees.push({ x, z, height, width, angle: 6.283 * wave(i + 80) })
  return trees
}
