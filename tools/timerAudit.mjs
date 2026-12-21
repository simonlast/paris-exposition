// Run after both the split and whole frame walks. Do not subtract per-pass
// timings from whole frames. WebGL elapsed queries can include overlapping work.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { ceilings } from '../tests/budgets.mjs'

function measure(trace, whole) {
  const { start, end, completed, frames, disjoint } = trace
  assert(!disjoint && end > start && completed >= end, 'Invalid timing range or queries')
  const samples = frames.filter((f) => f.time >= start && f.time < end)
  assert(samples.length === trace.completion.frames && samples.length > 0, 'Incomplete walk')
  let gpu = 0,
    slow = 0,
    longest = 0,
    run = 0,
    first = null
  for (const [i, f] of samples.entries()) {
    assert(
      [f.submit, f.calls, f.triangles].every((x) => Number.isFinite(x) && x >= 0),
      'Invalid frame',
    )
    assert(
      whole
        ? f.gpu.frame > 0 && Object.keys(f.gpu).length === 1
        : f.gpu.scene > 0 && f.gpu.contact > 0 && !('frame' in f.gpu),
      'Supply the pass trace first, then the whole frame trace',
    )
    for (const t of Object.values(f.gpu)) {
      assert(Number.isFinite(t) && t >= 0, 'Invalid timer')
      gpu += t
    }
    if (f.submit > ceilings['CPU submit'].p95) {
      slow++
      if (++run > longest) {
        longest = run
        first = i - run + 1
      }
    } else run = 0
  }
  const elapsed = completed - start
  return {
    samples,
    row: {
      mode: whole ? 'whole' : 'split',
      frames: samples.length,
      elapsedMs: Math.round(elapsed),
      queryMs: Math.round(gpu),
      outsideEnvelope: gpu > elapsed,
      slowSubmits: slow,
      longestRun: longest,
      firstFrame: first,
    },
  }
}

export function audit(split, whole) {
  assert(split.route && split.route === whole.route, 'Different starting positions')
  assert(split.site && split.site === whole.site, 'Different sites')
  assert(split.build && !split.diagnostic && !whole.diagnostic, 'Expected two release profiles')
  assert.equal(split.build, whole.build, 'Mismatched build')
  const a = measure(split, false),
    b = measure(whole, true)
  const matching =
    a.samples.length === b.samples.length &&
    a.samples.every((f, i) => f.calls === b.samples[i].calls && f.triangles === b.samples[i].triangles)
  return { matching, rows: [a.row, b.row] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert(process.argv.length === 4, 'Pass split and whole frame JSON files')
  const { rows, matching } = audit(
    ...process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, 'utf8'))),
  )
  console.table(rows)
  console.log(
    matching
      ? 'Draw and triangle counts agree on each frame.'
      : 'Counts differ. Compare aggregates only.',
  )
  if (rows.some((r) => r.outsideEnvelope))
    console.log('Summed queries exceed time through fence completion. Treat timers as non-additive.')
}
