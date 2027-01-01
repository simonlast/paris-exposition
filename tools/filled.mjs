// Which steps keep a shape from losing most of itself. A step tells how many metres the shape is off
// without it. That says when an outline is wrong, but not when a thing of many small parts has lost nearly
// all of them: a fence without its bars, a hedge of a few leaves. What it shows of its surface does.
import { drawnOf, standing } from '../src/marquetry/drawn.ts'

/** A shape that shows less of its surface than this is mended, until it shows at least `enough`. */
const empty = 0.6,
  enough = 0.75
/** So much surface has to be won with each thousand bytes, in square metres. */
const worth = 1
// Larger ones are few, take most of the time, and cost more than they win.
const largest = 4e6
// Shapes whose places are whole numbers with a scale of their own don't tell metres.
const real = 300

const normalized = 1 / 32767 ** 2
function areaOf({ corner, rows }, { stride, grains }) {
  const grain = grains[0] ?? { at: 0, real: false }
  const list = grain.real
    ? new Float32Array(rows.buffer, rows.byteOffset, rows.length >> 2)
    : new Int16Array(rows.buffer, rows.byteOffset, rows.length >> 1)
  const size = list.BYTES_PER_ELEMENT
  const [first, next] = [grain.at / size, stride / size]
  let sum = 0
  for (let c = 0; c < corner.length; c += 3) {
    const a = first + next * corner[c],
      b = first + next * corner[c + 1],
      d = first + next * corner[c + 2]
    const ux = list[b] - list[a],
      uy = list[b + 1] - list[a + 1],
      uz = list[b + 2] - list[a + 2]
    const vx = list[d] - list[a],
      vy = list[d + 1] - list[a + 1],
      vz = list[d + 2] - list[a + 2]
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
  }
  return sum * (grain.real ? 1 : normalized)
}

/**
 * The steps that `pieces` needs besides those it `has`, and how much surface each byte of them wins.
 * Nothing if it shows enough as it is, or if that would cost too much. `read` gives the pieces of a step,
 * or with -1 the simplest ones (file.ts).
 */
export async function filled(pieces, read, has = []) {
  const { begin, step, steps, at } = pieces
  const many = begin.length - 1
  let radius = 0,
    error = 0
  for (let s = 0; s < many; s++) {
    radius = Math.max(radius, steps[5 * s + 3])
    error = Math.max(error, steps[5 * s + 4])
  }
  if (!many || radius > real || at.at(-1) > largest) return
  const known = new Map()
  async function area(there) {
    const inside = new Set(there)
    const which = drawnOf(pieces, there)
    for (let i = 0; i < begin[0]; i++) if (!inside.has(step[i])) which.push(i)
    let sum = 0
    for (const i of which) {
      if (!known.has(i)) {
        const s = i < begin[0] ? -1 : begin.findLastIndex((from) => from <= i)
        known.set(i, areaOf((await read(s))[i - (s < 0 ? 0 : begin[s])], pieces))
      }
      sum += known.get(i)
    }
    return sum
  }
  const whole = await area([...Array(many).keys()]),
    shown = await area(has)
  if (shown >= empty * whole) return
  const had = new Set(has)
  for (let least = error; least > error / 1000; least *= 0.7) {
    const there = standing(pieces, [
      ...has,
      ...Array.from({ length: many }, (_, s) => s).filter((s) => steps[5 * s + 4] >= least),
    ])
    const more = there.filter((s) => !had.has(s))
    const bytes = more.reduce((sum, s) => sum + at[begin[s + 1]] - at[begin[s]], 0)
    if (!bytes) continue
    const wins = (1000 * (whole - shown)) / bytes
    if (wins < worth) return
    if ((await area(there)) >= enough * whole) return { steps: more, wins }
  }
}
