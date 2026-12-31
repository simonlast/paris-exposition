// Every step on the card with its time, for every picture and not only for one, and what the page hands to the card meanwhile.
(() => {
  if (!window.GPUAdapter) return
  const most = 2048, pictures = new WeakMap(), sizes = new WeakMap(), owner = new WeakMap(), real = performance.now.bind(performance), D = GPUDevice.prototype, E = GPUCommandEncoder.prototype, Q = GPUQueue.prototype
  let device, set, at = 0, one, list = [], answers, canvasShown = false, busy = Promise.resolve(), load
  const wrap = (o, m, f) => { const was = o[m]; if (was) o[m] = f(was) }
  const note = () => (one ??= { began: real(), stage: window.auditStage, passes: [], bytes: 0, writes: 0, pictures: 0, texels: 0, programs: 0, buffers: 0, textures: 0, reads: 0, bundles: 0, submits: 0, first: at })
  wrap(GPUAdapter.prototype, 'requestDevice', (f) => async function (how = {}) {
    const able = this.features.has('timestamp-query'), d = await f.call(this, { ...how, requiredFeatures: [...new Set([...(how.requiredFeatures ?? []), ...(able ? ['timestamp-query'] : [])])] })
    if (!device && able) { device = d; set = createSet.call(d, { type: 'timestamp', count: 2 * most }); answers = makeBuffer.call(d, { size: 16 * most, usage: 512 | 4 }) } return d })
  const createSet = D.createQuerySet, makeBuffer = D.createBuffer, encode = D.createCommandEncoder, submit = Q.submit
  wrap(GPUTexture.prototype, 'createView', (f) => function (how) { const v = f.call(this, how), l = how?.baseMipLevel ?? 0; pictures.set(v, `${Math.max(1, this.width >> l)}x${Math.max(1, this.height >> l)} ${this.format}${this.sampleCount > 1 ? ' x4' : ''}${this.label ? ' ' + this.label : ''}`); return v })
  wrap(GPUCanvasContext.prototype, 'getCurrentTexture', (f) => function () { canvasShown = true; return f.call(this) })
  const nameOf = (c, d) => d?.label || (c ? 'computing' : [...d.colorAttachments].filter(Boolean).map((x) => pictures.get(x.view)).join(' + ') || 'depth ' + pictures.get(d.depthStencilAttachment?.view))
  for (const [m, c] of [['beginRenderPass', 0], ['beginComputePass', 1]]) wrap(E, m, (f) => function (d = {}) {
    const n = note(); if (!set || d.timestampWrites || at - n.first >= most) return f.call(this, d)
    const k = at++ % most; n.passes.push([nameOf(c, d), k]); return f.call(this, { ...d, timestampWrites: { querySet: set, beginningOfPassWriteIndex: 2 * k, endOfPassWriteIndex: 2 * k + 1 } }) })
  wrap(GPURenderPassEncoder.prototype, 'executeBundles', (f) => function (l) { note().bundles += l.length; return f.call(this, l) })
  wrap(Q, 'writeBuffer', (f) => function (b, o, x, a = 0, s) { const n = note(), u = ArrayBuffer.isView(x) ? (x.BYTES_PER_ELEMENT ?? 1) : 1; n.writes++; n.bytes += s === undefined ? x.byteLength - a * u : s * u; return s === undefined ? f.call(this, b, o, x, a) : f.call(this, b, o, x, a, s) })
  wrap(Q, 'writeTexture', (f) => function (t, x, l, s) { const n = note(); n.pictures++; n.texels += (s.width ?? s[0]) * (s.height ?? s[1] ?? 1) * (s.depthOrArrayLayers ?? s[2] ?? 1); return f.call(this, t, x, l, s) })
  wrap(Q, 'copyExternalImageToTexture', (f) => function (a, t, s) { const n = note(); n.pictures++; n.texels += (s.width ?? s[0]) * (s.height ?? s[1] ?? 1); return f.call(this, a, t, s) })
  for (const [m, k] of [['createRenderPipeline', 'programs'], ['createRenderPipelineAsync', 'programs'], ['createComputePipeline', 'programs'], ['createComputePipelineAsync', 'programs'], ['createBuffer', 'buffers'], ['createTexture', 'textures']]) wrap(D, m, (f) => function (d) { note()[k]++; return f.call(this, d) })
  wrap(GPUBuffer.prototype, 'mapAsync', (f) => function (...a) { note().reads++; return f.apply(this, a) })
  wrap(Q, 'submit', (f) => function (l) {
    const n = note(); n.submits++; f.call(this, l); if (!canvasShown) return; canvasShown = false
    n.handed = real(); one = undefined; list.push(n); const q = this
    if (window.auditLoad && window.gateLoad) { load ??= window.gateLoad(device); submit.call(q, [load(window.auditLoad)]) }
    q.onSubmittedWorkDone().then(() => (n.done = real()))
    if (!n.passes.length) return
    // The times of this picture, read back a little later. The ring holds many pictures, so none is overwritten before.
    const lo = n.passes[0][1], hi = n.passes.at(-1)[1], runs = hi >= lo ? [[lo, hi - lo + 1]] : [[lo, most - lo], [0, hi + 1]], back = makeBuffer.call(device, { size: 16 * most, usage: 8 | 1 }), e = encode.call(device)
    for (const [a, c] of runs) { const from = a - (a % 16); e.resolveQuerySet(set, 2 * from, Math.min(2 * most - 2 * from, 2 * (a - from + c)), answers, 16 * from); copy.call(e, answers, 16 * a, back, 16 * a, 16 * c) }
    submit.call(q, [e.finish()])
    n.wait = map.call(back, 1).then(() => { const t = new BigUint64Array(back.getMappedRange()); n.passes = n.passes.map(([name, k]) => [name, Number(t[2 * k] % 10n ** 13n) / 1e6, Number(t[2 * k + 1] % 10n ** 13n) / 1e6]); back.destroy() }, () => {})
  })
  const copy = E.copyBufferToBuffer, map = GPUBuffer.prototype.mapAsync
  const long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push([e.name, e.startTime, e.duration, (e.scripts ?? []).map((s) => [s.sourceFunctionName, s.duration])]) }).observe({ entryTypes: ['long-animation-frame'] }) } catch { /* not there */ }
  const net = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) net.push([e.name.split('/').pop().slice(0, 40), e.startTime, e.responseEnd, e.transferSize]) }).observe({ entryTypes: ['resource'] })
  const turns = []; const ask = requestAnimationFrame.bind(window); const turn = (t) => { turns.push(t); ask(turn) }; ask(turn)
  /** All pictures since it was last asked, and what else went on. */
  window.auditTake = async () => { const got = list; list = []; await Promise.all(got.map((g) => g.wait)); for (const g of got) delete g.wait; const r = { pictures: got, long: long.splice(0), net: net.splice(0), turns: turns.splice(0) }; return r }
})()
