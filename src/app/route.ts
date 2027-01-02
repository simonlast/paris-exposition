import { standHeight, walkable } from '../world/model.ts'
import type { Ground } from './flight.ts'
import { passages } from '../places/outer/plan.ts'
import { whole } from '../world/whole.ts'

// The way on foot between two open spots, around buildings and hedges. A search
// on a grid finds it, then every corner that can be cut is cut.
const cell = 2
const open = new Map<number, boolean>()
const key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096
function free(i: number, j: number) {
  const k = key(i, j)
  let known = open.get(k)
  if (known === undefined) open.set(k, (known = walkable(i * cell, j * cell)))
  return known
}
// Whether a straight line stays on open ground.
export function direct(a: Ground, b: Ground) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5)
  let height = standHeight(a.x, a.z)
  for (let i = 1; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps,
      z = a.z + ((b.z - a.z) * i) / steps
    if (!walkable(x, z)) return false
    // From the street to the quay leads only the stairs.
    const next = standHeight(x, z)
    if (Math.abs(next - height) > 1) return false
    height = next
  }
  return true
}
// The ground never changes, so a step of the grid is looked at once.
const steps = new Map<number, boolean>()
function step(i: number, j: number, di: number, dj: number) {
  // The same both ways.
  if (di < 0 || (!di && dj < 0)) return step(i + di, j + dj, -di, -dj)
  const k = key(i, j) * 4 + (di ? 2 + dj : 0)
  let known = steps.get(k)
  if (known === undefined) {
    const to = { x: (i + di) * cell, z: (j + dj) * cell }
    steps.set(k, (known = direct({ x: i * cell, z: j * cell }, to)))
  }
  return known
}
const around = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j])).filter(([i, j]) => i || j)

type Step = { i: number; j: number; cost: number; guess: number; from?: Step }
// A binary heap ordered by the guessed length of the whole way.
function push(heap: Step[], s: Step) {
  let at = heap.push(s) - 1
  while (at) {
    const up = (at - 1) >> 1
    if (heap[up].guess <= s.guess) break
    heap[at] = heap[up]
    at = up
  }
  heap[at] = s
}
function pop(heap: Step[]) {
  const first = heap[0],
    last = heap.pop()!
  if (!heap.length) return first
  let at = 0
  for (;;) {
    let next = 2 * at + 1
    if (next >= heap.length) break
    if (next + 1 < heap.length && heap[next + 1].guess < heap[next].guess) next++
    if (heap[next].guess >= last.guess) break
    heap[at] = heap[next]
    at = next
  }
  heap[at] = last
  return first
}

// The corners of the way, both ends included. Undefined when there is none, or
// when it is too long a detour to be worth walking.
// It pauses now and then, so that a picture can come in between. Of 351 walks between random spots none took more than
// 2,700 steps to find, and where there is none it asks `limit` of them.
export const route = (from: Ground, to: Ground, limit?: number) => whole(seekRoute(from, to, limit))
export function* seekRoute(
  from: Ground,
  to: Ground,
  limit = 3000,
): Generator<void, Ground[] | undefined> {
  if (direct(from, to)) return [from, to]
  for (const steps of passages) {
    const near = function* (p: Ground) {
      if (Math.hypot(p.x - steps[0].x, p.z - steps[0].z) > 25) return -1
      let at = steps.length - 1
      for (; at > 0; at--) {
        yield
        if (direct(steps[at], p)) break
      }
      return at === 1 && direct(steps[0], p) ? 0 : at
    }
    const a = yield* near(from),
      b = yield* near(to)
    if (a <= 0 && b <= 0) continue
    // One end is indoors. Follow the doors, and search only the open ground.
    if (a > 0 && b > 0) {
      const way = a < b ? steps.slice(a, b + 1) : steps.slice(b, a + 1).reverse()
      return yield* round([from, ...way, to])
    }
    const outside = yield* a > 0 ? search(steps[0], to, limit) : search(from, steps[0], limit)
    if (!outside) return
    return yield* round(
      a > 0
        ? [from, ...steps.slice(1, a + 1).reverse(), ...outside]
        : [...outside, ...steps.slice(1, b + 1), to],
    )
  }
  const way = yield* search(from, to, limit)
  return way && (yield* round(way))
}

function* search(from: Ground, to: Ground, limit: number): Generator<void, Ground[] | undefined> {
  if (direct(from, to)) return [from, to]
  const goal = { i: Math.round(to.x / cell), j: Math.round(to.z / cell) }
  const start = { i: Math.round(from.x / cell), j: Math.round(from.z / cell) }
  const left = (i: number, j: number) => Math.hypot(i - goal.i, j - goal.j) * 1.15
  const best = new Map<number, number>()
  const heap: Step[] = [{ ...start, cost: 0, guess: left(start.i, start.j) }]
  const longest = 60 + 3 * Math.hypot(start.i - goal.i, start.j - goal.j)
  let end: Step | undefined
  for (let n = 0; heap.length && n < limit;) {
    const s = pop(heap)
    const here = key(s.i, s.j)
    if (s.cost >= (best.get(here) ?? Infinity)) continue
    // A post or the end of a wall can stand between two open points of the grid. That takes the longest to
    // find out, so only a step that would be taken is asked.
    if (s.from && !step(s.from.i, s.from.j, s.i - s.from.i, s.j - s.from.j)) continue
    best.set(here, s.cost)
    n++
    yield
    if (Math.abs(s.i - goal.i) <= 1 && Math.abs(s.j - goal.j) <= 1) {
      if (direct({ x: s.i * cell, z: s.j * cell }, to)) {
        end = s
        break
      }
    }
    for (const [di, dj] of around) {
      const i = s.i + di,
        j = s.j + dj
      if (!free(i, j) || (di && dj && !(free(s.i + di, s.j) && free(s.i, s.j + dj)))) continue
      const cost = s.cost + Math.hypot(di, dj)
      if (cost >= (best.get(key(i, j)) ?? longest)) continue
      push(heap, { i, j, cost, guess: cost + left(i, j), from: s })
    }
  }
  if (!end) return
  const way: Ground[] = [to]
  for (let s: Step | undefined = end; s?.from; s = s.from) way.push({ x: s.i * cell, z: s.j * cell })
  way.push(from)
  way.reverse()
  // Pull the string tight. A look along a long line takes as long as many steps.
  const tight = [way[0]]
  for (let i = 0; i < way.length - 1;) {
    let far = i + 1,
      stride = 1
    while (i + stride < way.length) {
      yield
      if (!direct(way[i], way[i + stride])) break
      far = i + stride
      stride *= 2
    }
    for (let j = Math.min(way.length - 1, i + stride - 1); j > far; j--) {
      yield
      if (direct(way[i], way[j])) {
        far = j
        break
      }
    }
    // The grid allows a step that the finer line test refuses. Give up there.
    if (far === i + 1 && !direct(way[i], way[far])) return
    tight.push(way[far])
    i = far
  }
  return tight
}

// Round the corners where the ground allows it, so the walk bends.
function* round(way: Ground[]): Generator<void, Ground[]> {
  for (let pass = 0; pass < 3; pass++) {
    const next = [way[0]]
    for (let i = 1; i < way.length - 1; i++) {
      const [a, b, c] = [way[i - 1], way[i], way[i + 1]]
      const near = (p: Ground) => {
        const t = Math.min(0.25, 4 / Math.hypot(p.x - b.x, p.z - b.z))
        return { x: b.x + (p.x - b.x) * t, z: b.z + (p.z - b.z) * t }
      }
      const p = near(a),
        q = near(c)
      yield
      if (direct(p, q)) next.push(p, q)
      else next.push(b)
    }
    next.push(way.at(-1)!)
    way = next
  }
  return way
}
