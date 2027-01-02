import { clearGround, walkable } from './model.ts'
import { quayHeight, quayRoom, underRoom } from './quayFloor.ts'
import { whole } from './whole.ts'

// Ways on the lower floor: along both quays and through the passages that join
// them under the ends of the bridge.
type Ground = { x: number; z: number }
// The low quay in the open, where nothing passes over it.
export const onQuay = (x: number, z: number) =>
  quayRoom(x, z) && quayHeight(x, z)! < -1 && !clearGround(x, z)
const open = (x: number, z: number) => underRoom(x, z) || (onQuay(x, z) && walkable(x, z))

const cell = 0.5
function direct(a: Ground, b: Ground) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2)
  for (let i = 1; i < steps; i++)
    if (!open(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false
  return true
}
function* search(from: Ground, done: (p: Ground) => boolean): Generator<void, Ground[] | undefined> {
  type Step = Ground & { i: number; j: number; from?: Step }
  const seen = new Set([0])
  const queue: Step[] = [{ x: from.x, z: from.z, i: 0, j: 0 }]
  for (const s of queue) {
    yield
    if (done(s)) {
      const way: Ground[] = []
      for (let at: Step | undefined = s; at; at = at.from) way.unshift({ x: at.x, z: at.z })
      // Pull the string tight.
      const tight = [way[0]]
      for (let i = 0; i < way.length - 1;) {
        let far = way.length - 1
        for (; far > i + 1; far--) {
          yield
          if (direct(way[i], way[far])) break
        }
        tight.push(way[far])
        i = far
      }
      return tight
    }
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const i = s.i + di,
        j = s.j + dj
      const key = i * 4096 + j
      if (seen.has(key)) continue
      seen.add(key)
      const x = from.x + i * cell,
        z = from.z + j * cell
      if (open(x, z)) queue.push({ x, z, i, j, from: s })
    }
  }
}
export const lowerWay = (from: Ground, to: Ground) => whole(seekLower(from, to))
export function* seekLower(from: Ground, to: Ground): Generator<void, Ground[] | undefined> {
  // The two banks are not joined down here.
  if (from.z > 0 !== to.z > 0) return
  const way = yield* search(from, (p) => Math.hypot(p.x - to.x, p.z - to.z) < cell * 1.5)
  return way && [...way, to]
}
// To the nearest spot with the sky above it.
export const wayOut = (from: Ground) => whole(seekOut(from))
export const seekOut = (from: Ground) => search(from, (p) => onQuay(p.x, p.z))
