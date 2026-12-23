// The slow part of tools/light.mjs, on a core of its own: which corners a light
// version keeps, and how far it strays.
import { parentPort } from 'node:worker_threads'
import { MeshoptSimplifier } from 'meshoptimizer'

const area = (p, index) => {
  let sum = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2]
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
  }
  return sum
}
// A wall that turns by a radian or changes from black to white counts as this many metres.
const turn = 0.1
// The least that must be left of the surface, so that many small things do not
// vanish together.
const least = 0.8

await MeshoptSimplifier.ready
parentPort.on('message', ({ id, index, places, looks, errors }) => {
  const whole = area(places, index)
  const width = looks.length / (places.length / 3)
  for (const error of errors) {
    const [kept] = MeshoptSimplifier.simplifyWithAttributes(
      index,
      places,
      3,
      looks,
      width,
      Array(width).fill(turn),
      null,
      0,
      error,
      ['ErrorAbsolute', 'Prune', 'Permissive'],
    )
    if (!kept.length || area(places, kept) < least * whole) continue
    // Every step further is heavier.
    parentPort.postMessage({ id, kept: kept.length < index.length * 0.6 ? kept : undefined, error })
    return
  }
  parentPort.postMessage({ id })
})
