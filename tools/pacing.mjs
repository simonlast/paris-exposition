// Exploratory only. Read raw tests/motion.mjs walks. The display can cap
// throughput, and GPU query time excludes some browser and driver work.
import { readFileSync } from 'node:fs'

function median(values) {
  const v = values.toSorted((a, b) => a - b)
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2
}

function correlation(x, y) {
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length
  const a = mean(x)
  const b = mean(y)
  let xx = 0
  let xy = 0
  let yy = 0
  for (let i = 0; i < x.length; i++) {
    xx += (x[i] - a) ** 2
    yy += (y[i] - b) ** 2
    xy += (x[i] - a) * (y[i] - b)
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null
}

export function pacing({ frames, walkStart, walkEnd, disjoint }) {
  if (disjoint) throw Error('Disjoint GPU timer')
  const walk = frames.filter((f) => f.time >= walkStart && f.time < walkEnd)
  if (walk.length < 40) throw Error('Too few walk frames')
  for (const [i, f] of walk.entries()) {
    if (!Number.isFinite(f.gpu?.frame) || f.gpu.frame <= 0) throw Error('Missing whole-frame timer')
    if (i && f.time <= walk[i - 1].time) throw Error('Unordered frame times')
  }
  const rows = []
  for (let q = 0; q < 4; q++) {
    // Partition by frame count. Never correlate across a quarter boundary.
    const v = walk.slice((q * walk.length) / 4, ((q + 1) * walk.length) / 4)
    for (const lag of [0, 3]) {
      const gpu = v.slice(0, -lag - 1).map((f) => f.gpu.frame)
      const gap = gpu.map((_, i) => v[i + lag + 1].time - v[i + lag].time)
      const residual = gap.map((g, i) => g - gpu[i])
      const delta = median(residual)
      rows.push({
        quarter: q + 1,
        lag,
        n: gpu.length,
        gpu: median(gpu),
        gap: median(gap),
        r: correlation(gpu, gap),
        delta,
        mad: median(residual.map((x) => Math.abs(x - delta))),
      })
    }
  }
  return rows
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  if (!paths.length) throw Error('Usage: node tools/pacing.mjs WALK.json [...]')
  for (const path of paths) {
    const rows = pacing(JSON.parse(readFileSync(path, 'utf8')))
    console.log(path, '· exploratory, milliseconds · delta = median(gap − GPU)')
    for (const row of rows) {
      for (const key in row) if (row[key] !== null) row[key] = +row[key].toFixed(3)
    }
    console.table(rows)
  }
}
