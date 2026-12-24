// Runs in the page before anything else. Notes what the page asks of the graphics card, of its
// workers and of its store in each frame, and how long the asking took. `longFrames()` lists the
// frames that took more than 80 ms, each with what happened in it and in the two before.
;(() => {
  const frames = []
  let now = { at: 0, does: new Map() }
  const note = (name, ms, bytes = 0) => {
    const one = now.does.get(name) ?? { times: 0, ms: 0, mb: 0, most: 0 }
    one.times++
    one.ms += ms
    one.mb += bytes / 1048576
    one.most = Math.max(one.most, bytes / 1048576)
    now.does.set(name, one)
  }
  const watch = (of, name, bytes = () => 0) => {
    const old = of?.prototype?.[name]
    if (!old) return
    of.prototype[name] = function (...args) {
      const begun = performance.now()
      try {
        return old.apply(this, args)
      } finally {
        note(name, performance.now() - begun, bytes(...args))
      }
    }
  }
  const dots = (size) => {
    const [w, h = 1, d = 1] = Array.isArray(size)
      ? size
      : [size.width, size.height, size.depthOrArrayLayers]
    return w * h * d
  }
  const made = ({ size }) => (typeof size === 'number' ? size : 4 * dots(size))
  for (const name of ['createBuffer', 'createTexture']) watch(window.GPUDevice, name, made)
  for (const name of [
    'createShaderModule',
    'createRenderPipeline',
    'createComputePipeline',
    'createRenderPipelineAsync',
    'createComputePipelineAsync',
    'createBindGroup',
  ])
    watch(window.GPUDevice, name)
  const long = (data, from, count) => count ?? data.byteLength
  watch(window.GPUQueue, 'writeBuffer', (_, __, data, from, count) => long(data, from, count))
  watch(window.GPUQueue, 'writeTexture', (_, data) => data.byteLength)
  watch(window.GPUQueue, 'copyExternalImageToTexture', (_, __, size) => 4 * dots(size))
  watch(window.GPUQueue, 'submit')
  watch(window.GPUBuffer, 'destroy')
  watch(window.GPUTexture, 'destroy')
  watch(window.GPUBuffer, 'getMappedRange')
  // Long pieces of work of the page itself. Where the page allows it, with the script that did it.
  for (const type of ['longtask', 'long-animation-frame'])
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          works.push({
            type,
            at: e.startTime,
            ms: e.duration,
            scripts: (e.scripts ?? []).map(
              (s) =>
                `${Math.round(s.duration)} ms ${s.invoker} ${s.sourceFunctionName} ${s.sourceCharPosition}`,
            ),
          })
      }).observe({ type, buffered: true })
    } catch {}
  const works = []
  const heap = () => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)
  const turn = (at) => {
    now.ms = at - now.at
    // A heap that shrank tells of a clearing up in between.
    now.heap = heap()
    frames.push(now)
    if (frames.length > 40000) frames.shift()
    now = { at, does: new Map() }
    requestAnimationFrame(turn)
  }
  requestAnimationFrame(turn)
  window.longFrames = (least = 80, most = 40) =>
    frames
      .map((frame, i) => ({ frame, i }))
      .filter(({ frame, i }) => i && frame.ms >= least)
      .sort((a, b) => b.frame.ms - a.frame.ms)
      .slice(0, most)
      .map(({ frame, i }) => ({
        at: Math.round(frame.at),
        ms: Math.round(frame.ms),
        before: frames.slice(Math.max(0, i - 2), i + 1).map((f) => ({
          ms: Math.round(f.ms),
          heap: f.heap,
          does: [...f.does]
            .map(([name, { times, ms, mb, most }]) => ({
              name,
              times,
              ms: +ms.toFixed(1),
              mb: +mb.toFixed(1),
              most: +most.toFixed(1),
            }))
            .filter((d) => d.ms > 1 || d.mb > 1 || /create|destroy/.test(d.name)),
        })),
        work: works.filter((w) => w.at < frame.at + frame.ms && w.at + w.ms > frame.at),
      }))
})()
