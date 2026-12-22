import { toSite, type Plate, type Point } from './plan.ts'

// Kerbs of the three streets that ran in from the avenue, traced from plates
// IX and XI. Each run has its footway on the west when it heads south, and on
// the east when it heads north. A46205 shows the one before the Horticulture
// hall: grey stone, a hand high, with the same pale gravel on both sides.
const runs: [Plate, ...Point[]][] = [
  ['IX', [-140.6, -6.5], [-142.6, -4], [-142.4, 10], [-142.3, 19], [-142.6, 21.5]],
  ['IX', [-131.9, 22.7], [-133.8, 21.3], [-134.4, 19], [-134.5, 10], [-134.8, -4], [-137, -6.5]],
  ['IX', [-67.2, -6.9], [-68.6, -5], [-68.4, 10], [-68.2, 18.5], [-69.6, 20.7]],
  ['IX', [-57.6, 20.9], [-59.5, 19.8], [-60.2, 18], [-60.5, 5], [-60.9, -5], [-62.6, -7]],
  ['XI', [49, -28], [49, -10], [49, 5]],
  ['XI', [57.3, 5], [57.2, -10], [57.1, -27]],
]

// Cut the corners round, then set one stone to a metre.
function round(line: Point[]): Point[] {
  const cut = line.slice(1).flatMap((b, i): Point[] => {
    const a = line[i]
    const at = (t: number): Point => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
    return [at(0.25), at(0.75)]
  })
  return [line[0], ...cut, line.at(-1)!]
}
export function albertKerbs() {
  return runs.map(([plate, ...points]) => {
    const path = round(round(points)).map(([x, z]) => toSite(plate, x, z))
    const far = [0]
    for (let i = 1; i < path.length; i++)
      far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    const stones = Math.round(far.at(-1)!)
    const line: number[] = []
    for (let k = 0, i = 1; k <= stones; k++) {
      const s = (k / stones) * far.at(-1)!
      while (i < path.length - 1 && far[i] < s) i++
      const t = (s - far[i - 1]) / (far[i] - far[i - 1])
      line.push(...[0, 1].map((n) => path[i - 1][n] * (1 - t) + path[i][n] * t), k)
    }
    return { closed: false, line }
  })
}
