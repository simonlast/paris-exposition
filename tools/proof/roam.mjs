// A walk through the whole fair: every open place that a way from the entrance leads to, seen at
// eye level. Returns the way as points, each a few metres from the next.
import { walkable, walkingEye } from '../../src/world/model.ts'
import { entrance } from '../../src/app/flight.ts'

// Places are looked for this many metres apart, and each is passed at half of `apart` or less.
const step = 2,
  apart = 32

export function wayThrough() {
  const key = (i, j) => i + ',' + j
  const at = (i, j) => [i * step, j * step]
  // The ground that hangs together with the entrance.
  const first = [Math.round(entrance.x / step), Math.round(entrance.z / step)]
  const from = (starts, end) => {
    const came = new Map(starts.map(([i, j]) => [key(i, j), undefined]))
    const line = [...starts]
    for (let n = 0; n < line.length; n++) {
      const [i, j] = line[n]
      if (end?.(i, j)) {
        const way = [[i, j]]
        for (let back = came.get(key(i, j)); back; back = came.get(key(...back))) way.unshift(back)
        return { way, came }
      }
      for (const [a, b] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const [p, q] = [i + a, j + b]
        if (came.has(key(p, q)) || !open(p, q)) continue
        came.set(key(p, q), [i, j])
        line.push([p, q])
      }
    }
    return { came }
  }
  const known = new Map()
  const open = (i, j) => {
    const k = key(i, j)
    if (!known.has(k)) {
      const [x, z] = at(i, j)
      known.set(k, walkable(x, z))
    }
    return known.get(k)
  }
  const { came } = from([first])
  // One place in each square of `apart` metres, nearest first. Whatever the way passes on
  // its way there counts as seen.
  const near = apart / step
  const left = new Set()
  const squareOf = (i, j) => key(Math.floor(i / near), Math.floor(j / near))
  for (const k of came.keys()) left.add(squareOf(...k.split(',').map(Number)))
  const all = [first]
  left.delete(squareOf(...first))
  while (left.size) {
    const { way } = from([all.at(-1)], (i, j) => left.has(squareOf(i, j)))
    if (!way) break
    for (const p of way.slice(1)) {
      all.push(p)
      left.delete(squareOf(...p))
    }
  }
  return all.map(([i, j]) => at(i, j))
}

/** The place after so many metres along the way. */
export function along(way) {
  const far = [0]
  for (let k = 1; k < way.length; k++)
    far.push(far[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]))
  const place = (m) => {
    let k = 1
    while (k < far.length - 1 && far[k] < m) k++
    const t = Math.min(1, Math.max(0, (m - far[k - 1]) / (far[k] - far[k - 1] || 1)))
    return way[k].map((v, i) => way[k - 1][i] + (v - way[k - 1][i]) * t)
  }
  return { length: far.at(-1), place }
}

/**
 * One view for each `each` metres of the way, turned gently. Looks ahead and to both sides by
 * turns, so that every direction has its chance.
 */
export function viewsAlong(way, each) {
  const { length, place } = along(way)
  const views = []
  let yaw
  for (let m = 0; m <= length; m += each) {
    const [x, z] = place(m),
      [p, q] = place(m + 6)
    const ahead = (Math.atan2(p - x, -(q - z)) * 180) / Math.PI
    // Half of the way to where the path turns within three metres.
    yaw ??= ahead
    yaw += (((((ahead - yaw + 540) % 360) + 360) % 360) - 180) * (1 - 0.5 ** (each / 3))
    views.push({ x, z, y: walkingEye, yaw: yaw + 75 * Math.sin(m / 9), pitch: 3 })
  }
  return views
}

/**
 * What the frames of a walk say, by squares of `wide` metres: { x, z, ms, own, triangles } of
 * every frame. The slowest squares come first. `view` is where its slowest frame was seen.
 */
export function squares(frames, wide = 24) {
  const all = new Map()
  for (const f of frames) {
    const k = Math.floor(f.x / wide) + ',' + Math.floor(f.z / wide)
    if (!all.has(k)) all.set(k, [])
    all.get(k).push(f)
  }
  return [...all.values()]
    .map((list) => {
      const ms = list.map((f) => f.ms).sort((a, b) => a - b)
      const mean = (of) => list.reduce((n, f) => n + of(f), 0) / list.length
      return {
        frames: list.length,
        mean: mean((f) => f.ms),
        middle: ms[ms.length >> 1],
        late: ms[Math.floor(ms.length * 0.95)],
        long: ms.filter((v) => v > 100).length,
        own: mean((f) => f.own),
        triangles: mean((f) => f.triangles),
        // Not the longest one, which was often held up by something that came from the network.
        view: list.reduce((a, b) =>
          Math.abs(b.ms - ms[Math.floor(ms.length * 0.9)]) <
          Math.abs(a.ms - ms[Math.floor(ms.length * 0.9)])
            ? b
            : a,
        ),
      }
    })
    .sort((a, b) => b.middle - a.middle)
}
