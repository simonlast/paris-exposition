// Replay the street shadow cache on a single tests/motion.mjs --m5
// avenue or avenueReturn walk. This associates events, not an isolated
// shadow timer. The first render can also include mirror work.
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { parisLight } from '../src/parisLight.ts'
import { streetShadows } from '../src/renderer/shadow.ts'

const median = (v) => v.toSorted((a, b) => a - b)[Math.floor(v.length / 2)]
const round = (n) => +n.toFixed(3)

export function shadowPacing({ frames, samples, walkStart, walkEnd, url, finalPose, disjoint }) {
  const [stop, x, start, y, yaw, pitch, fly] = new URL(url).hash.slice(1).split(',').map(Number)
  const reverse = start === 4.2
  const end = reverse ? 21 : 4.2
  if (
    stop !== 0 ||
    x !== 0 ||
    (!reverse && start !== 21) ||
    y !== 1.72 ||
    yaw !== 0 ||
    pitch !== 4 ||
    fly !== 0
  )
    throw Error('Expected an avenue walk')
  if (disjoint || !(Math.abs(finalPose[1] - end) < 0.3) || !(Math.abs(walkEnd - walkStart - 4200) < 200))
    throw Error('Disjoint or incomplete walk')
  const walk = frames.filter((f) => f.time >= walkStart && f.time < walkEnd)
  if (walk.length < 40 || samples.length < 40) throw Error('Too few frames or callbacks')
  const measured = !!walk[0].pose
  if (!measured && reverse) throw Error('Return requires recorded poses')
  const sun = new T.DirectionalLight()
  sun.position.copy(parisLight('walk').sun).multiplyScalar(270)
  const { update } = streetShadows(new T.Scene(), sun)
  update({ x, y, z: start })
  let last = start
  const shifts = []
  for (const [i, f] of walk.entries()) {
    if (
      !(f.gpu?.frame > 0) ||
      !Number.isFinite(f.cpu?.['street mirrors']) ||
      (i && f.time <= walk[i - 1].time)
    )
      throw Error('Missing timers or unordered frames')
    // Older avenue traces lack poses. Approximate the 4 m/s walk, then
    // require independent agreement with the actual submission counts.
    const [u, z, a] = f.pose ?? [0, start - 0.004 * (f.time - walkStart), 0]
    const dz = (z - last) * (reverse ? 1 : -1)
    if (!!f.pose !== measured || u !== 0 || a !== 0 || !(dz >= 0 && dz < 0.29))
      throw Error('Unexpected camera motion')
    if (update({ x, y, z })) shifts.push(f)
    last = z
  }
  if (shifts.length !== 1 || Math.abs(last - end) > 0.3) throw Error('Expected one moving refresh')
  const calls = median(walk.map((f) => f.calls))
  const triangles = median(walk.map((f) => f.triangles))
  // A first-use window render can also spike both counts on the return.
  // Only corroborate the replayed cache crossing, never the largest spike.
  const events = walk.filter((f) => f.calls > calls * 1.5 && f.triangles > triangles * 1.75)
  const matches = events.filter((f) => Math.abs(f.time - shifts[0].time) <= (measured ? 0 : 65))
  if (matches.length !== 1) throw Error('Could not confirm refresh with submission counts')
  const [hit] = matches
  const nearby = walk.filter((f) => !events.includes(f) && Math.abs(f.time - hit.time) <= 200)
  if (!nearby.length) throw Error('No nearby frames for comparison')
  const street = (f) => f.cpu['street mirrors']
  const gpu = (f) => f.gpu.frame
  // Date a long callback interval by its end. The RAF timestamp and
  // render start are not simultaneous, so report windows, not causation.
  const late = samples
    .slice(1)
    .filter((t, i) => t - samples[i] > 25)
    .map((t) => t - hit.time)
  const first = late.find((t) => t >= 0)
  return {
    route: reverse ? 'avenueReturn' : 'avenue',
    pose: measured ? 'recorded' : 'estimated',
    z: round(hit.pose?.[1] ?? start - 0.004 * (hit.time - walkStart)),
    ms: round(hit.time - walkStart),
    calls: hit.calls,
    triangles: hit.triangles,
    otherBursts: events.length - 1,
    cpuStreet: round(street(hit)),
    cpuExtra: round(street(hit) - median(nearby.map(street))),
    gpuFrame: round(gpu(hit)),
    gpuExtra: round(gpu(hit) - median(nearby.map(gpu))),
    nextGap: round(walk[walk.indexOf(hit) + 1].time - hit.time),
    lateBefore: late.filter((t) => t >= -500 && t < 0).length,
    lateAfter: late.filter((t) => t >= 0 && t < 500).length,
    lateTotal: late.length,
    firstAfter: first === undefined ? null : round(first),
  }
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  if (!paths.length) throw Error('Usage: node tools/shadowPacing.mjs WALK.json [...]')
  console.log('Observational · ms vs ±200 ms median · RAF gaps >25 ms in ±500 ms windows')
  console.table(paths.map((path) => ({ path, ...shadowPacing(JSON.parse(readFileSync(path, 'utf8'))) })))
}
