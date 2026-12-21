// Compare the same elapsed windows of repeated tests/motion.mjs routes.
// Browser callback timestamps do not identify the GPU work that delayed them.
// Keep callback counts and submitted cost distributions separate.
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import assert from 'node:assert/strict'
import { summary } from '../tests/budgets.mjs'

const paths = process.argv.slice(2)
assert(paths.length, 'Pass one or more saved route JSON files')
const ms = 700
const rows = []
for (const [index, path] of paths.entries()) {
  const { samples, frames, walkStart, walkEnd, disjoint } = JSON.parse(readFileSync(path, 'utf8'))
  assert(!disjoint && walkEnd > walkStart && samples.length > 1, path)
  const late = samples.slice(1).filter((t, i) => t - samples[i] > 25)
  const visible = frames.filter((f) => f.time >= walkStart && f.time < walkEnd)
  assert(visible.length && visible.every((f) => f.gpu.frame > 0), 'Need whole frame timings')
  for (let from = walkStart; from < walkEnd; from += ms) {
    // Merge a trailing partial interval below half the window size.
    const to = from + 1.5 * ms > walkEnd ? walkEnd : from + ms
    const group = visible.filter((f) => f.time >= from && f.time < to)
    const median = (fn) => (group.length ? +summary(group.map(fn)).p50.toFixed(2) : null)
    rows.push({
      route: basename(path, '-shipping.json'),
      run: index + 1,
      ms: Math.round(from - walkStart),
      late: late.filter((t) => t >= from && t < to).length,
      n: group.length,
      gpu: median((f) => f.gpu.frame),
      submit: median((f) => f.submit),
      calls: median((f) => f.calls),
      triM: median((f) => f.triangles / 1e6),
    })
    if (to === walkEnd) break
  }
}
console.table(rows)
