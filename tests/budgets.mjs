// Mac M5, Chrome, 1440 × 900 at DPR 1. Times are milliseconds. Keep the
// frame-pacing target distinct from timer-query pass costs on a tile GPU.
export const ceilings = {
  'frame interval': { p95: 21, p99: 34 },
  'CPU submit': { p95: 6 },
  'CPU windows': { p95: 3 },
  'CPU scene': { p95: 3 },
  'GPU windows': { p50: 3.5, p95: 6 },
  'GPU river': { p50: 2, p95: 4 },
  'GPU scene': { p50: 8, p95: 14 },
  'GPU contact': { p50: 5, p95: 10 },
  'GPU pass sum': { p50: 16.7 },
  'draw calls': { p95: 900 },
  triangles: { p95: 4000000 },
}
const startupLimits = {
  setup: 200,
  city: 100,
  street: 420,
  'light data': 40,
  'first submit': 1250,
  'sun shadow': 150,
}

export function summary(values) {
  if (!values.length || values.some((v) => !Number.isFinite(v) || v < 0))
    throw Error('Missing or invalid latency samples')
  const sorted = [...values].sort((a, b) => a - b)
  const at = (q) => sorted[Math.ceil(sorted.length * q) - 1]
  return { count: sorted.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1) }
}
export function evaluate(report) {
  const { frames, start, end, disjoint } = report
  if (disjoint) throw Error('GPU timer reset during measurement')
  const walk = frames.filter((f) => f.time >= start && f.time < end)
  if (end - start < 2500 || walk.length < 100) throw Error('Too few rendered frames on DELZA approach')
  const timing = {
    'frame interval': summary(walk.slice(1).map((x, i) => x.time - walk[i].time)),
    'CPU submit': summary(walk.map((x) => x.submit)),
    'draw calls': summary(walk.map((x) => x.calls)),
    triangles: summary(walk.map((x) => x.triangles)),
  }
  const stages = ['windows', 'river', 'scene', 'contact']
  for (const stage of stages) {
    for (const unit of ['gpu', 'cpu']) {
      const values = walk.map((f) => f[unit][stage])
      if (unit === 'gpu' && !values.some((t) => t > 0)) throw Error('No GPU timings for ' + stage)
      timing[unit.toUpperCase() + ' ' + stage] = summary(values)
    }
  }
  timing['GPU pass sum'] = summary(walk.map((f) => Object.values(f.gpu).reduce((a, b) => a + b, 0)))
  const startup = {
    ...report.startup,
    'first submit': frames[0].submit,
    'sun shadow': frames[0].cpu['sun shadow'],
  }
  const failures = []
  const fps = (1000 * (walk.length - 1)) / (walk.at(-1).time - walk[0].time)
  if (fps < 57) failures.push('Walk below 57 fps')
  for (const [key, budget] of Object.entries(ceilings)) {
    for (const [stat, limit] of Object.entries(budget)) {
      if (timing[key][stat] > limit) failures.push(key + ' ' + stat + ' exceeded ' + limit)
    }
  }
  for (const [key, limit] of Object.entries(startupLimits)) {
    if (!Number.isFinite(startup[key]) || startup[key] > limit)
      failures.push(key + ' missing or above ' + limit + ' ms')
  }
  return { fps, startup, timing, failures }
}
