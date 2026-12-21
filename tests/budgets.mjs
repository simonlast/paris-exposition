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
  'city + iron wait': 100,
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
const stages = ['windows', 'river', 'scene', 'contact']
// The deck can hide the river during part of the approach. Time the
// submitted mirrors only, keeping every frame in the pacing and sum gates.
// A missing timer after a begin event is still an incomplete trace.
function submissions(walk, stage) {
  if (stage !== 'river') return walk
  return walk.filter((frame) => {
    if (frame.riverSubmitted !== false) return true
    if ('river' in frame.cpu || 'river' in frame.gpu) throw Error('Unexpected river sample')
    return false
  })
}

// An isolated capture has at most one queried stage per frame. Keep
// the whole walk for pacing, counting only real submissions in its cost.
export function isolatedSamples(walk, stage) {
  const drawn = submissions(walk, stage)
  const queries = walk.flatMap((frame) => Object.keys(frame.gpu))
  const expected = stage === 'none' ? 0 : drawn.length
  if (queries.length !== expected || queries.some((name) => name !== stage))
    throw Error('Unexpected isolated GPU queries')
  if (stage === 'none') return {}
  const samples = drawn.map((frame) => frame.gpu[stage])
  if (!samples.length || !samples.every((ms) => ms > 0)) throw Error('Invalid isolated GPU query')
  return {
    ['CPU ' + stage]: summary(drawn.map((frame) => frame.cpu[stage])),
    ['GPU ' + stage]: summary(samples),
  }
}
function profile(report, route = 'DELZA approach') {
  const { frames, start, end, disjoint } = report
  if (disjoint) throw Error('GPU timer reset during measurement')
  const walk = frames.filter((f) => f.time >= start && f.time < end)
  if (end - start < 2500 || walk.length < 100) throw Error('Too few rendered frames on ' + route)
  const timing = {
    'frame interval': summary(walk.slice(1).map((x, i) => x.time - walk[i].time)),
    'CPU submit': summary(walk.map((x) => x.submit)),
    'draw calls': summary(walk.map((x) => x.calls)),
    triangles: summary(walk.map((x) => x.triangles)),
  }
  for (const stage of stages) {
    timing['CPU ' + stage] = summary(submissions(walk, stage).map((f) => f.cpu[stage]))
  }
  const startup = {
    ...report.startup,
    // Compressed materials need the WebGL context while decoding assets.
    // Keep its construction inside the same budget as scene setup.
    setup: report.startup.renderer + report.startup.setup,
    // Charge the exposed worker wait against the same construction limit.
    'city + iron wait': report.startup.city + report.startup['iron wait'],
    'first submit': frames[0].submit,
    'sun shadow': frames[0].cpu['sun shadow'],
  }
  return { walk, timing, startup }
}
function checkLimits(timing, limits) {
  const failures = []
  for (const [key, budget] of Object.entries(limits)) {
    for (const [stat, limit] of Object.entries(budget)) {
      if (timing[key][stat] > limit) failures.push(key + ' ' + stat + ' exceeded ' + limit)
    }
  }
  return failures
}
export function evaluate(report) {
  const { walk, timing, startup } = profile(report)
  for (const stage of stages) {
    const values = submissions(walk, stage).map((f) => f.gpu[stage])
    if (!values.some((t) => t > 0)) throw Error('No GPU timings for ' + stage)
    timing['GPU ' + stage] = summary(values)
  }
  timing['GPU pass sum'] = summary(walk.map((f) => Object.values(f.gpu).reduce((a, b) => a + b, 0)))
  const fps = (1000 * (walk.length - 1)) / (walk.at(-1).time - walk[0].time)
  const failures = checkLimits(timing, ceilings)
  if (fps < 57) failures.unshift('Walk below 57 fps')
  for (const [key, limit] of Object.entries(startupLimits)) {
    if (!Number.isFinite(startup[key]) || startup[key] > limit)
      failures.push(key + ' missing or above ' + limit + ' ms')
  }
  return { fps, startup, timing, failures }
}

// A single query per frame measures the same walk without pass boundaries.
// Only in-window queries count. A post-keyup frame may still be pending.
export function evaluateWhole(report, route = 'Walk') {
  const { walk, timing, startup } = profile(report, route)
  const { completed, start, end } = report
  if (!Number.isFinite(completed) || completed < end) throw Error('Invalid GPU completion timestamp')
  const values = walk.map(({ gpu }) => {
    if (!(gpu?.frame > 0) || Object.keys(gpu).length !== 1)
      throw Error('Expected one complete GPU frame query per walk frame')
    return gpu.frame
  })
  timing['GPU frame'] = summary(values)
  const fps = (1000 * walk.length) / (completed - start)
  const failures = checkLimits(timing, {
    'frame interval': ceilings['frame interval'],
    'GPU frame': { p50: 16.7 },
  })
  if (fps < 57) failures.unshift(route + ' below 57 completed fps')
  return { fps, startup, timing, failures }
}
