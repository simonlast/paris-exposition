// Turn relative cost into an estimate for the M5, and judge it.
export const reference = '8cb536c'

// Poses are x, z, eye height, yaw, pitch on routes once walked with real keys.
// `mac` is whole-frame GPU p95 in ms at 1925 × 1246 on the M5. Sources:
// research/reviews/M39-M5.md (integrated scene) per route, consistent with
// the 9.95 to 14.77 ms per route logged for M94. The Redfern front ran at
// 51 to 54 fps on M94 and M95, so its frame took about 19 ms.
export const views = [
  { name: 'delza', pose: [11.25, 2, 1.72, 0, 17], mac: 14.3, quick: true },
  { name: 'avenue', pose: [0, 14, 1.72, 0, 4], mac: 15.7, quick: true },
  { name: 'crossing', pose: [13, 0, 1.72, -90, 5], mac: 14.3 },
  { name: 'river', pose: [-103, 10, 7, 92, -8], mac: 16, quick: true },
  { name: 'garden', pose: [0, 94, 1.72, 176, 6], mac: 13.3, quick: true },
  { name: 'redfern', pose: [-11.9, 70.94, 1.62, 0, 10], mac: 19 },
  // No route was logged at these three. 15 ms is the top of the M94 range.
  { name: 'esplanade', pose: [0, 150, 1.62, 180, 3], mac: 15, quick: true },
  { name: 'gallery', pose: [53.55, 110, 1.62, 90, 34], mac: 15 },
  { name: 'cours', pose: [-22.15, -184, 1.62, 180, 13], mac: 15, quick: true },
  // The map, and the city that must fill it.
  { name: 'map', pose: [0, 590, 620, 0, -62], mac: 15, quick: true },
]

// 30 fps is 33.3 ms. Keep the rest for the walk's peaks and the estimate's error.
export const limits = {
  frame: 28,
  // One change should not take more than its share of what is left.
  added: 2.5,
  // Identical builds differ by up to this much in the estimate.
  noise: 1,
  calls: 1800,
  triangles: 9e6,
  textures: 1200,
  // Graphics pipelines in one frame. Chrome on a Mac keeps about 85 and rebuilds
  // the rest every frame, which costs 25 to 40 ms. See docs/rendering.md.
  pipelines: 80,
  // The same ceiling as tools/geometry.mjs, in MB on the GPU.
  buffers: 300,
  // Load time against main. Short loads vary by a fifth between runs.
  load: 1.3,
  // Load time against M95. The first batch of buildings took it to 3.6.
  loadTotal: 4,
}
// Least squares over six views after the ground and building surfaces landed.
// They added 34 to 138% in software and 4 to 39% on a real Apple GPU.
export const softwareWeight = 0.3

export function estimate(view, now, was, software) {
  const ratio = now.ms / was.ms
  // A processor pays far more for texture filtering than a GPU does, so the
  // software ratio exaggerates a change. See the calibration in docs/performance.md.
  return view.mac * (software ? 1 + softwareWeight * (ratio - 1) : ratio)
}

// Without a separate main, as on the Mac runner, only the totals are judged.
const split = (builds) => (builds.length === 3 ? builds : [builds[0], builds[0], builds[1]])

export function judge(builds, chosen = views, software = false) {
  const [m95, main, mine] = split(builds)
  const rows = [],
    failures = [],
    warnings = []
  for (const view of chosen) {
    const was = m95.views[view.name],
      before = main.views[view.name],
      now = mine.views[view.name]
    const row = {
      view: view.name,
      m95: view.mac,
      main: estimate(view, before, was, software),
      now: estimate(view, now, was, software),
      ratio: now.ms / before.ms,
      here: now.ms,
      calls: now.calls,
      callsAdded: now.calls - before.calls,
      triangles: now.triangles,
      pipelines: now.pipelines,
      pipelinesAdded: now.pipelines - before.pipelines,
      trianglesAdded: now.triangles - before.triangles,
    }
    row.added = row.now - row.main
    rows.push(row)
    if (row.now > limits.frame && row.added > limits.noise)
      failures.push(`${view.name}: about ${row.now.toFixed(1)} ms on the M5, over ${limits.frame}`)
    else if (row.now > limits.frame)
      warnings.push(`${view.name}: main is already over ${limits.frame} ms and this does not add to it`)
    else if (builds.length === 3 && row.added > limits.added)
      warnings.push(
        `${view.name}: adds about ${row.added.toFixed(1)} ms, over a ${limits.added} ms share`,
      )
    if (now.calls > limits.calls && row.callsAdded > 0)
      failures.push(`${view.name}: ${now.calls} draw calls, over ${limits.calls}`)
    if (now.triangles > limits.triangles && row.trianglesAdded > 0)
      failures.push(
        `${view.name}: ${(now.triangles / 1e6).toFixed(1)} M triangles, over ${limits.triangles / 1e6}`,
      )
    if (now.pipelines > limits.pipelines) {
      const text = `${view.name}: ${now.pipelines} graphics pipelines, over ${limits.pipelines}`
      // Without main, or where main was over, no single change is to blame.
      if (builds.length < 3 || before.pipelines > limits.pipelines) {
        if (builds.length < 3 || row.pipelinesAdded > 0) warnings.push(text)
      } else failures.push(text)
    }
  }
  const { textures, buffers } = mine.memory
  if (buffers > limits.buffers && buffers > main.memory.buffers + 1)
    failures.push(`${buffers.toFixed(0)} MB of geometry, over ${limits.buffers}`)
  const slower = mine.info.load / main.info.load
  const total = mine.info.load / m95.info.load
  if (total > limits.loadTotal && slower > 1.1)
    failures.push(
      `The scene takes ×${total.toFixed(1)} as long to load as M95, over ×${limits.loadTotal}`,
    )
  else if (builds.length === 3 && slower > limits.load)
    warnings.push(`The scene takes ×${slower.toFixed(2)} as long to load as main`)
  if (textures > limits.textures && textures > main.memory.textures + 1)
    failures.push(`${textures.toFixed(0)} MB of textures, over ${limits.textures}`)
  return { rows, failures, warnings }
}

const signed = (n, digits = 0) => (n >= 0 ? '+' : '') + n.toFixed(digits)
export function report({ rows, failures, warnings }, { renderer, software, base, dirty, builds }) {
  const [m95, main, mine] = split(builds)
  const lines = [
    `## ${failures.length ? 'FAIL' : warnings.length ? 'PASS with warnings' : 'PASS'} · 30 fps budget`,
    '',
    `This checkout (${mine.sha.slice(0, 12)}${dirty ? ' with local changes' : ''}) against ${builds.length === 3 ? 'main' : 'M95'} at ${main.sha.slice(0, 12)}.`,
    '',
    `| View | M5 estimate, ${builds.length === 3 ? 'main' : 'M95'} | this | change | cost here | draw calls | triangles | pipelines |`,
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...rows.map(
      (r) =>
        `| ${r.view} | ${r.main.toFixed(1)} ms | ${r.now.toFixed(1)} ms | ${signed(r.added, 1)} | ×${r.ratio.toFixed(2)}, ${r.here.toFixed(0)} ms | ${r.calls} (${signed(r.callsAdded)}) | ${(r.triangles / 1e6).toFixed(2)} M (${signed(r.trianglesAdded / 1e6, 2)}) | ${r.pipelines ?? '?'} (${signed(r.pipelinesAdded || 0)}) |`,
    ),
    '',
    `- Scene load: ${(mine.info.load / 1000).toFixed(1)} s on this machine (main ${(main.info.load / 1000).toFixed(1)}, M95 ${(m95.info.load / 1000).toFixed(1)})`,
    ...Object.entries({ textures: 'Textures', buffers: 'Geometry', download: 'Download' }).map(
      ([key, label]) =>
        `- ${label}: ${mine.memory[key].toFixed(1)} MB (main ${main.memory[key].toFixed(1)}, M95 ${m95.memory[key].toFixed(1)})`,
    ),
    '',
    ...failures.map((f) => '- **Fail** ' + f),
    ...warnings.map((w) => '- **Warning** ' + w),
    '',
    `Drawn on ${renderer}. ${software ? 'Software rendering: treat changes under 1 ms as noise.' : 'Real Apple GPU, but a virtual M1, not the M5.'} Estimates scale logged M5 timings and are not frame rates. Limit ${limits.frame} ms.`,
    '',
  ]
  return lines.join('\n')
}
