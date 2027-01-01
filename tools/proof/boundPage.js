// Records one picture of a page that draws with WebGPU, and draws it again as often as wanted, whole or in part.
(() => {
  const D = GPUDevice.prototype, Q = GPUQueue.prototype, E = GPUCommandEncoder.prototype
  const views = new WeakMap(), shown = new WeakSet(), codes = new WeakMap(), pipes = new WeakMap(), bundles = new WeakMap()
  const listOf = new WeakMap(), done = new WeakMap(), maps = new WeakSet(), args = new Map()
  // What showed lately of each piece (src/marquetry/recalled.ts), by its size. A picture changes it, and drawn again it would then
  // take every piece for new and draw it whole. So it is kept as it was before the picture, and put back before each replay.
  let rowsSize = 0; const rowSizes = [11534336, 23068672]; let rows, before_, ours = false
  const rowsTo = (back) => { if (!rows || (back && window.forgets)) return; if (!before_) { ours = true; before_ = device.createBuffer({ size: rowsSize, usage: 12 }); ours = false }
    const e = raw.enc.call(device); e.copyBufferToBuffer(back ? before_ : rows, 0, back ? rows : before_, 0, rowsSize); raw.sub.call(device.queue, [e.finish()]) }
  let device, on = false, frozen = false, seq = [], nPipe = 0
  const doomed = []
  const wrap = (o, m, make) => { const f = o[m]; if (f) o[m] = make(f) }
  wrap(GPUAdapter.prototype, 'requestDevice', (f) => async function (d) { const more = this.features.has('timestamp-query') && ![...(d?.requiredFeatures ?? [])].includes('timestamp-query'); if (more) d = { ...d, requiredFeatures: [...(d?.requiredFeatures ?? []), 'timestamp-query'] }; const x = await f.call(this, d); device ??= x; return x })
  wrap(GPUTexture.prototype, 'createView', (f) => function (d) { const v = f.call(this, d); views.set(v, { t: this, d }); return v })
  wrap(GPUCanvasContext.prototype, 'getCurrentTexture', (f) => function () { const t = f.call(this); shown.add(t); return t })
  wrap(D, 'createBuffer', (f) => function (d) { const asRows = rowSizes.includes(d.size) && !ours && (d.usage & 128) && !(d.usage & 3); if (d.usage & 256 || (d.usage & (128 | 64) && !(d.usage & 3))) d = { ...d, usage: d.usage | 4 }; const b = f.call(this, d); if (asRows) { rows = b; rowsSize = d.size; before_ = undefined } if (d.usage & 3) maps.add(b); return b })
  for (const C of [GPUBuffer, GPUTexture]) wrap(C.prototype, 'destroy', (f) => function () { if (on || frozen) return void doomed.push(() => f.call(this)); return f.call(this) })
  const layouts = new WeakMap(); for (const m of ['createBindGroupLayout', 'createPipelineLayout']) wrap(D, m, (f) => function (d) { const l = f.call(this, d); layouts.set(l, d); return l })
  let looked; const codesOf = () => looked
  const entriesOf = new WeakMap(); wrap(D, 'createBindGroup', (f) => function (d) { const g = f.call(this, d); entriesOf.set(g, d.entries); return g })
  wrap(D, 'createShaderModule', (f) => function (d) { const m = f.call(this, d); codes.set(m, d.code); if (d.code.includes('struct Look{') && d.code.includes('struct Piece{')) looked ??= d.code; return m })
  const keep = (p, d) => { pipes.set(p, { d, id: nPipe++ }); return p }
  wrap(D, 'createRenderPipeline', (f) => function (d) { return keep(f.call(this, d), d) })
  wrap(D, 'createRenderPipelineAsync', (f) => async function (d) { return keep(await f.call(this, d), d) })
  wrap(D, 'createComputePipeline', (f) => function (d) { return keep(f.call(this, d), d) })
  wrap(D, 'createComputePipelineAsync', (f) => async function (d) { return keep(await f.call(this, d), d) })
  const passSteps = ['setPipeline', 'setBindGroup', 'setVertexBuffer', 'setIndexBuffer', 'draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'setViewport', 'setScissorRect', 'setBlendConstant', 'setStencilReference', 'executeBundles', 'dispatchWorkgroups', 'dispatchWorkgroupsIndirect']
  const copyOf = (a) => a.map((x) => (ArrayBuffer.isView(x) ? x.slice() : Array.isArray(x) ? [...x] : x))
  for (const C of [GPURenderPassEncoder, GPUComputePassEncoder, GPURenderBundleEncoder])
    for (const m of passSteps) wrap(C.prototype, m, (f) => function (...a) { const l = listOf.get(this); if (l) l.push([m, copyOf(a)]); return f.apply(this, a) })
  wrap(D, 'createRenderBundleEncoder', (f) => function (d) { const e = f.call(this, d); listOf.set(e, []); return e })
  wrap(GPURenderBundleEncoder.prototype, 'finish', (f) => function (d) { const b = f.call(this, d); bundles.set(b, listOf.get(this)); return b })
  wrap(D, 'createCommandEncoder', (f) => function (d) { const e = f.call(this, d); if (on) listOf.set(e, []); return e })
  const strip = (d) => { const { timestampWrites, occlusionQuerySet, ...r } = d ?? {}; if (r.colorAttachments) r.colorAttachments = [...r.colorAttachments].map((c) => c && { ...c }); if (r.depthStencilAttachment) r.depthStencilAttachment = { ...r.depthStencilAttachment }; return r }
  for (const [m, kind] of [['beginRenderPass', 'D'], ['beginComputePass', 'C']])
    wrap(E, m, (f) => function (d) { const p = f.call(this, d), l = listOf.get(this); if (l) { const one = { kind, d: strip(d), steps: [] }; l.push(one); listOf.set(p, one.steps) } return p })
  for (const m of ['copyBufferToBuffer', 'copyBufferToTexture', 'copyTextureToBuffer', 'copyTextureToTexture', 'clearBuffer'])
    wrap(E, m, (f) => function (...a) { const l = listOf.get(this); if (l && !a.some((x) => maps.has(x) || maps.has(x?.buffer))) l.push({ kind: 'X', m, a }); return f.apply(this, a) })
  wrap(E, 'finish', (f) => function (d) { const c = f.call(this, d); done.set(c, listOf.get(this)); return c })
  wrap(Q, 'submit', (f) => function (l) { l = [...l]; if (on) for (const c of l) seq.push({ kind: 'S', ops: done.get(c) ?? [] }); return f.call(this, l) })
  wrap(Q, 'writeBuffer', (f) => function (b, at, data, from = 0, size) {
    if (on) { const v = ArrayBuffer.isView(data) ? data : new Uint8Array(data); const s = v.BYTES_PER_ELEMENT ?? 1; const n = size ?? v.byteLength / s - from
      if (n * s <= 4e6) seq.push({ kind: 'W', b, at, data: new Uint8Array(v.buffer.slice(v.byteOffset + from * s, v.byteOffset + (from + n) * s)) }) }
    return size === undefined ? f.call(this, b, at, data, from) : f.call(this, b, at, data, from, size) })
  // The page's own pictures, held back while one is drawn again.
  const ask = window.requestAnimationFrame.bind(window), held = []
  // While `mapLog` is a list, every picture of the page adds one: how long after the last it began, and each piece of the sun's map
  // that was drawn in it (where in the map, and how many draws).
  const tagged = new WeakMap(); let inThis = []
  wrap(E, 'beginRenderPass', (f) => function (d) { const v = d.depthStencilAttachment?.view, t = views.get(v)?.t, p = f.call(this, d); if (window.mapLog && t?.width === (window.mapSize ?? 4096) && t.height === t.width) { const one = { at: null, draws: 0 }; tagged.set(p, one); inThis.push(one) } return p })
  wrap(GPURenderPassEncoder.prototype, 'setScissorRect', (f) => function (...a) { const one = tagged.get(this); if (one) one.at = a.join(); return f.apply(this, a) })
  for (const m of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect']) wrap(GPURenderPassEncoder.prototype, m, (f) => function (...a) { const one = tagged.get(this); if (one) one.draws++; return f.apply(this, a) })
  let lastTick = 0
  const logs = (t) => { if (window.mapLog && inThis.length + (t - lastTick)) window.mapLog.push([+(t - lastTick).toFixed(1), ...inThis.map((x) => [x.at, x.draws])]); inThis = []; lastTick = t; ask(logs) }
  ask(logs)
  // With `goSlow` the page's clock moves 16.7 ms a picture, so every visit takes the same way and keeps its n-th picture at the same spot.
  const real = performance.now.bind(performance); let slow = false, clock = 0, shift = 0, shared
  performance.now = () => (slow ? clock : real() + shift)
  window.goSlow = () => { clock = performance.now(); slow = true }
  window.goReal = () => { shift = clock - real(); slow = false }
  const tick = (g, t) => { if (!slow) return g(t + shift); if (shared !== t) { shared = t; clock += 1000 / 60 } g(clock) }
  window.requestAnimationFrame = (g) => (frozen ? held.push(g) : ask((t) => (frozen ? held.push(g) : tick(g, t))))
  const raw = { enc: D.createCommandEncoder, sub: Q.submit, wb: Q.writeBuffer }
  const later = () => new Promise((r) => ask(r))
  const sizeOf = (v) => { const e = views.get(v) ?? { t: v }; const l = e.d?.baseMipLevel ?? 0; return { e, w: Math.max(1, e.t.width >> l), h: Math.max(1, e.t.height >> l), f: e.t.format, s: e.t.sampleCount } }
  const nameOf = (p) => { if (p.kind === 'C') return p.d.label || 'computing'; const a = [...(p.d.colorAttachments ?? [])].filter(Boolean)[0] ?? p.d.depthStencilAttachment; const { w, h, f, s } = sizeOf(a.view); return (p.d.label ? p.d.label + ' ' : '') + `${w}x${h} ${f}${s > 1 ? ' x' + s : ''}` }
  const flat = (steps) => { const out = []; for (const [m, a] of steps) if (m === 'executeBundles') for (const b of a[0]) out.push(['reset'], ...(bundles.get(b) ?? []), ['reset']); else out.push([m, a]); return out }
  let frame
  /** Waits for a picture that `fits`, keeps it and stops the page. */
  window.record = async (wantsMirror, most = 240, from = 0) => {
    on = true; await later()
    for (let i = 0; i < most; i++) {
      rowsTo(false); seq = []; await later(); await new Promise((r) => setTimeout(r)); const f = seq
      const passes = f.flatMap((s) => (s.kind === 'S' ? s.ops.filter((o) => o.kind !== 'X') : [])), names = passes.map(nameOf)
      window.sawLast = names; const main = passes.findLastIndex((p) => p.kind === 'D' && / x4$/.test(nameOf(p)) && !/shows/.test(nameOf(p)) && flat(p.steps).filter(([m]) => /^draw/.test(m)).length > (window.manyDraws ?? 20))
      const bare = names.findIndex((n) => /^shows: bare/.test(n))
      const mirror = passes.some((p, k) => k !== main && p.kind === 'D' && / x4$/.test(names[k]) && !/shows/.test(names[k]) && flat(p.steps).filter(([m]) => /^draw/.test(m)).length > (window.manyDraws ?? 20))
      // Two pictures can come in one go; each ends with one step onto the page.
      const onPage = passes.map((p, i) => p.kind === 'D' && ((window.endsWith ?? / bgra8unorm$/).test(names[i]) || [...p.d.colorAttachments].some((c) => c && shown.has(sizeOf(c.resolveTarget ?? c.view).e.t))))
      if (onPage.filter(Boolean).length !== 1 || !onPage.at(-1)) continue
      if (i < from) continue
      if (main < 0 || bare < 0 || (wantsMirror !== undefined && mirror !== wantsMirror && i < most - 20)) continue
      frozen = true; on = false; frame = { seq: f, passes, names, main, bare, mirror }
      passes.forEach((p, i) => (p.i = i)); for (let k = 0; k < 5; k++) await later()
      await device.queue.onSubmittedWorkDone()
      return { names: passes.map((p, k) => [names[k], flat(p.steps).filter(([m]) => /^d(raw|isp)/.test(m)).length]), main, bare, mirror, tried: i }
    }
    on = false; return null
  }
  window.goOn = () => { frozen = false; frame = undefined; for (const g of doomed.splice(0)) g(); for (const g of held.splice(0)) window.requestAnimationFrame(g) }
  const stand = new Map()
  // `by`: so many times fewer dots each way. `samples`: so many looks at each dot. "" as the picture had it.
  const swapped = (v, by = 1, samples = 0) => { const x = sizeOf(v); if (!shown.has(x.e.t) && by === 1 && (!samples || x.s === samples)) return v
    const k = x.e.t, key = by + ' ' + samples; let m = stand.get(k); if (!m) stand.set(k, (m = {}))
    return (m[key] ??= device.createTexture({ size: [Math.ceil(x.w / by), Math.ceil(x.h / by)], format: x.f, sampleCount: samples || x.s, usage: 16 }).createView()) }
  let clockOf, clockSet
  function plays(p, how, encoder) {
    const by = how.quarter ? 4 : (how.by ?? 1), { samples } = how, quarter = by !== 1
    const d = { ...p.d }
    if (p.kind === 'D') {
      d.colorAttachments = d.colorAttachments.map((c) => c && { ...c, view: swapped(c.view, by, samples), ...(samples === 1 ? { resolveTarget: undefined } : c.resolveTarget ? { resolveTarget: swapped(c.resolveTarget, by) } : {}) })
      if (d.depthStencilAttachment) d.depthStencilAttachment = { ...d.depthStencilAttachment, view: swapped(d.depthStencilAttachment.view, by, samples) }
    }
    if (how.into && p.kind === 'C') { for (const [m, a] of p.steps) how.into[m](...a); return }
    if (how.seen) d.occlusionQuerySet = how.seen.set
    if (clockOf) { const n = clockOf(p); if (n >= 0) d.timestampWrites = { querySet: clockSet, beginningOfPassWriteIndex: n, endOfPassWriteIndex: n + 1 } }
    const pass = p.kind === 'D' ? encoder.beginRenderPass(d) : encoder.beginComputePass(d)
    if (how.empty) return void pass.end()
    const plain = !how.pipe && !how.sets && !how.first && !how.strip && !quarter && !how.only && !how.less && !how.draws && !how.seen
    let ok = true, area, id
    if (how.strip) { const a = d.colorAttachments[0] ?? d.depthStencilAttachment; const { w, h } = sizeOf(p.d.colorAttachments[0]?.view ?? a.view); area = [0, h >> 1, w, 8] ; pass.setScissorRect(...area) }
    how.first?.(pass)
    for (const [m, a] of plain ? p.steps : flat(p.steps)) {
      if (m === 'reset') continue
      if (m === 'setPipeline') { id = pipes.get(a[0])?.id; const q = how.pipe ? how.pipe(a[0]) : a[0]; ok = !!q && (how.only === undefined || how.only.has(id)) && !how.less?.has(id); if (ok) pass.setPipeline(q); continue }
      if (/^draw/.test(m)) { const q = ok && (how.draws ? how.draws.get(a) : [m, a]); if (q) { const n = how.seen?.of(id); if (n >= 0) pass.beginOcclusionQuery(n); pass[q[0]](...q[1]); if (n >= 0) pass.endOcclusionQuery() } continue }
      if (m === 'setScissorRect' && (how.strip || quarter)) continue
      if (m === 'setViewport' && quarter) { pass.setViewport(...a.slice(0, 4).map((x) => x / by), a[4], a[5]); continue }
      if (m === 'setBindGroup' && how.sets) { pass.setBindGroup(a[0], how.sets(a[1]), ...a.slice(2)); continue }
      pass[m](...a)
    }
    pass.end()
  }
  // `how(pass)` says how to draw it: false leaves it out. With `before`, only what comes before that pass. With `alone`, nothing else.
  function once(how, { before = Infinity, alone, joined, from = 0, keep: kept } = {}) {
    const q = device.queue
    if (alone !== undefined) { const e = raw.enc.call(device); for (const i of [alone].flat()) plays(frame.passes[i], how(frame.passes[i]) || {}, e); return raw.sub.call(q, [e.finish()]) }
    if (!kept) rowsTo(true)
    // `from`: what comes before that pass has been given to the card already.
    let begun = !from
    for (const s of frame.seq) {
      if (!begun && !(s.kind !== 'W' && s.ops.some((o) => o.i >= from))) continue
      if (s.kind === 'W') { raw.wb.call(q, s.b, s.at, s.data); continue }
      const e = raw.enc.call(device); let stop = false, into
      for (const o of s.ops) { if (joined && o.kind === 'C' && !(o.i >= before)) { into ??= e.beginComputePass(); if (how(o) !== false) plays(o, { into }, e); continue }
        into?.end(); into = undefined
        if (!begun) { if (!(o.i >= from)) continue; begun = true }
        if (o.kind === 'X') { e[o.m](...o.a); continue } if (o.i >= before) { stop = true; break } const h = how(o); if (h !== false) plays(o, h ?? {}, e) }
      into?.end(); raw.sub.call(q, [e.finish()]); if (stop) return
    }
  }
  /** Milliseconds a picture, many drawn right after each other, so that the card runs at its full speed and overlaps what it can. */
  async function time(how, what, many = window.repeats ?? 24) {
    const go = async (n) => { let t = real(), page = 0; for (let i = 0; i < n; i++) { const a = real(); once(how, what); page += real() - a; if (i % 8 === 7) await device.queue.onSubmittedWorkDone() } await device.queue.onSubmittedWorkDone(); return [(real() - t) / n, page / n] }
    many = window.repeats ?? many; await go(window.repeats ? 1 : 8); return go(many)
  }
  const plain = () => ({})
  // What in a finish costs? The same finish without some of its parts: what they read, or whole functions, which then give a plain number.
  const closing = (text, at, open, shut) => { let n = 0; for (let i = at; i < text.length; i++) { if (text[i] === open) n++; else if (text[i] === shut && !--n) return i } return -1 }
  const withoutReads = (text, calls) => {
    const deep = new Set([...text.matchAll(/var\s+(\w+)\s*:\s*texture_depth/g)].map((x) => x[1])); let out = '', from = 0
    const seek = /\b(texture(?:Sample|Gather)\w*)\(/g
    for (let m; (m = seek.exec(text)); ) { if (!calls.test(m[1])) continue
      const end = closing(text, m.index, '(', ')'), of = text.slice(seek.lastIndex).match(/^\s*(\w+)/)[1]
      out += text.slice(from, m.index) + (/Gather/.test(m[1]) ? 'vec4<f32>(.6)' : /Compare/.test(m[1]) || deep.has(of) ? '(.6)' : 'vec4<f32>(.6)'); from = seek.lastIndex = end + 1 }
    return out + text.slice(from) }
  const withoutWork = (text, names) => {
    let out = '', from = 0; const seek = /\nfn (\w+?)(?:_u0028\w*)?\(([^)]*)\)(?:\s*->\s*([\w<>]+))?\s*\{/g
    for (let m; (m = seek.exec(text)); ) { if (/^(main|main_1|joined_main)$/.test(m[1]) || !names.test(m[1])) continue
      const at = seek.lastIndex - 1, end = closing(text, at, '{', '}'), kind = m[3]
      const gives = !kind ? '' : kind === 'bool' ? 'return true;' : kind === 'f32' ? 'return .6;' : /^vec[234]<f32>$/.test(kind) ? `return ${kind}(.6);` : undefined
      if (gives === undefined) continue
      out += text.slice(from, at) + '{' + gives + '}'; from = seek.lastIndex = end + 1 }
    return out + text.slice(from) }
  const every = /./, partsLess = {
    'no reads': (t) => withoutReads(t, every),
    'no shadow reads': (t) => withoutReads(t, /Compare/),
    'no picture reads': (t) => withoutReads(t, /^textureSample(?!Compare)/),
    'no functions': (t) => withoutWork(t, every),
    'no functions, no reads': (t) => withoutReads(withoutWork(t, every), every),
    'no air': (t) => withoutWork(t, /^(throughAir|inMist|veilLight|horizonLight|hazeDepth)/),
    'no sun': (t) => withoutWork(t, /^(sunShadow|sunSame|siteLight|bandLight|throughGlass|shadeFraction|getDirectionalLightInfo)/),
    'no gloss': (t) => withoutWork(t, /^(RE_IndirectSpecular|getIBLRadiance|BRDF_GGX|RE_Direct|computeMultiscattering)/),
    'no light around': (t) => withoutWork(t, /^(bounced|lightAround|plainBounce|plainSky|inRoom|roomHolds|softLight|getIBLIrradiance|RE_IndirectDiffuse)/),
  }
  // What is left once something is kept from an earlier picture. `light`: only what a surface is made of had been kept, so its patterns, wear
  // and grain give a plain number. `gloss`: its whole color had been kept but for what hangs on the eye, which is gloss and air.
  // Tiny triangles are finished at their corners, so it is taken out there, too.
  const always = 'floatBitsTo|unpack|joined|block|transform|saturate|pow|toneMap|[lL]inearTo|sRGB|ACES|OutputColor|LinearTransfer'
  const eyes = 'throughAir|inMist|veilLight|horizonLight|haze|aloft|blueing|EnvironmentBRDF|getIBLRadiance|RE_IndirectSpecular|computeMultiscattering|roughnessTo|F_Schlick|D_GGX|V_GGX|BRDF_GGX'
  const lights = eyes + '|RE_|getIBL|BRDF|compute|sun|site|shared|faces|farWeight|bandLight|throughGlass|shadeFraction|getDirectional|getHemisphere|getAmbient|getShadow|grainSun|pixelRun|offSun|bounce|lightAround|plain(Bounce|Sky)|inRoom|room|softLight|softRelief|floorLight|indirectLight|bankLight|deckLight|visibility|skyVisibility|hallShade|vogel|interleaved|dotPlace|dotWorld|clichyFloor|litFrom'
  const mains = /^(main|main_1|joined_main)$/
  const fnsOf = (text) => new Map([...text.matchAll(/\nfn (\w+?)(?:_u0028\w*)?\([^)]*\)[^{]*\{/g)].map((m) => [m[1], text.slice(m.index, closing(text, m.index + m[0].length - 1, '{', '}'))]))
  const only = (stays) => {
    const seeds = RegExp('^(' + always + '|' + stays + ')')
    return (code, vertex, usual) => {
      const fns = fnsOf(code), keep = new Set([...fns.keys()].filter((n) => seeds.test(n) && !mains.test(n))), next = [...keep]
      while (next.length) for (const [, n] of fns.get(next.pop()).matchAll(/\b([A-Za-z]\w*?)(?:_u0028\w*)?\(/g)) if (fns.has(n) && !keep.has(n)) { keep.add(n); next.push(n) }
      const own = [...fns.keys()].filter((n) => !keep.has(n) && !mains.test(n) && (!vertex || usual.has(n)))
      return own.length ? withoutWork(code, RegExp('^(' + own.join('|') + ')$')) : code
    }
  }
  const kept = { 'only light, gloss and air': only(lights), 'only gloss and air': only(eyes) }
  Object.assign(partsLess, kept)
  window.partsLess = partsLess
  // Other finishes for the same draws: one colour, or one colour that still takes all numbers handed on from the corners.
  const kinds = new Map()
  async function other(kind, at = frame.main, samples = 0) {
    const name = [kind, at, samples].join(); if (kinds.has(name)) return kinds.get(name)
    const few = (way) => (samples ? { ...way, multisample: { count: samples } } : way)
    const made = new Map(), jobs = []
    // What finishes use at the dots, and so no way of placing a corner.
    const usual = new Set(flat(frame.passes[frame.main].steps).filter(([m]) => m === 'setPipeline').flatMap(([, a]) => [...fnsOf(codes.get(pipes.get(a[0])?.d.fragment?.module) ?? '').keys()]))
    for (const [m, a] of flat(frame.passes[at].steps)) if (m === 'setPipeline' && !made.has(a[0])) {
      const way = pipes.get(a[0])?.d; made.set(a[0], null); if (!way?.fragment) continue
      if (kind === 'as it is') { jobs.push(device.createRenderPipelineAsync(few(way)).then((p) => made.set(a[0], p), (e) => (window.refused ??= []).push(String(e.message).slice(0, 300)))); continue }
      const code = codes.get(way.fragment.module) ?? ''
      let text = '@fragment fn f()->@location(0) vec4f{return vec4f(.2,.2,.2,1.);}'
      if (kind === 'handed') { const at_ = code.match(/@fragment\s*fn\s+\w+\s*\(([\s\S]*?)\)\s*->/); const some = at_ ? [...at_[1].matchAll(/(@location\(\d+\)(?:\s*@interpolate\([^)]*\))?)\s*(\w+)\s*:\s*(vec([234])<f32>|vec([234])f|f32|i32|u32)/g)] : []
        const sum = some.map(([, , n, , a, b]) => (a || b ? `dot(${n},vec${a || b}f(.01))` : `f32(${n})*.01`)).join('+') || '0.'
        text = `@fragment fn f(${some.map(([, at, n, t]) => `${at} ${n}:${t}`).join(',')})->@location(0) vec4f{return vec4f(vec3f(${sum}),1.);}` }
      const { constants, ...frag } = way.fragment
      if (partsLess[kind]) { jobs.push(device.createRenderPipelineAsync({ ...way, ...(kept[kind] ? { vertex: { ...way.vertex, module: device.createShaderModule({ code: kept[kind](codes.get(way.vertex.module) ?? '', true, usual) }) } } : {}), fragment: { ...way.fragment, module: device.createShaderModule({ code: partsLess[kind](code) }) } }).then((p) => made.set(a[0], p), (e) => { made.set(a[0], a[0]); (window.refused ??= []).push(kind + ': ' + String(e.message).slice(0, 300)) })); continue }
      jobs.push(device.createRenderPipelineAsync({ ...few(way), fragment: { ...frag, module: device.createShaderModule({ code: text }), entryPoint: 'f' } }).then((p) => made.set(a[0], p), (e) => (window.refused = (window.refused ?? []).concat(String(e.message).slice(0, 300)))))
    }
    await Promise.all(jobs); kinds.set(name, made); return made
  }
  async function read(b, at, n) { const to = device.createBuffer({ size: n, usage: 9 }); const e = raw.enc.call(device); e.copyBufferToBuffer(b, at, to, 0, n); raw.sub.call(device.queue, [e.finish()]); await to.mapAsync(1); const out = new Uint32Array(to.getMappedRange().slice(0)); to.unmap(); to.destroy(); return out }
  /** What each way of drawing in a pass draws, in triangles. */
  async function drawn(i) {
    const by = {}; let id
    for (const [m, a] of flat(frame.passes[i].steps)) {
      if (m === 'setPipeline') id = pipes.get(a[0])?.id
      if (!/^draw/.test(m)) continue
      const n = /Indirect/.test(m) ? (([v, c]) => v * c)(await read(a[0], a[1], 8)) : a[0] * (a[1] ?? 1)
      const one = (by[id] ??= { draws: 0, triangles: 0, fromList: 0 }); one.draws++; one.triangles += Math.round(n / 3); one.fromList += /Indirect/.test(m) ? 1 : 0
    }
    return by
  }
  /**
   * Why triangles of the main picture still take the dear way, in triangles. A finish has two draws in one list where small triangles are
   * finished at their corners: the one for these stands 20 * 1024 bytes behind the usual one.
   */
  window.dear = async () => {
    const steps = flat(frame.passes[frame.main].steps), at = new Set(), draws = [], by = {}, of = {}, ids = new Map(), after = 20 * 1024
    let pipe; const idOf = (b) => ids.get(b) ?? (ids.set(b, ids.size), ids.size - 1)
    for (const [m, a] of steps) { if (m === 'setPipeline') pipe = a[0]; if (/^draw/.test(m)) { draws.push([pipe, m, a]); if (/Indirect/.test(m)) at.add(idOf(a[0]) + ' ' + a[1]) } }
    const whys = new Map(), sums = new Map(), sizes = []
    for (const [p, m, a] of draws) sizes.push(Math.round((/Indirect/.test(m) ? (([v, c]) => v * c)(await read(a[0], a[1], 8)) : a[0] * (a[1] ?? 1)) / 3))
    draws.forEach(([p], i) => sums.set(p, (sums.get(p) ?? 0) + sizes[i]))
    draws.forEach(([p, m, a], i) => {
      const code = codes.get(pipes.get(p)?.d.fragment?.module) ?? '', named = idOf(a[0]) + ' '
      const why = !/Indirect/.test(m) ? 'drawn by itself, not by the triangle' : at.has(named + (a[1] - after)) ? 'AT THE CORNERS'
        : at.has(named + (a[1] + after)) ? 'too large on the screen' : /\bdiscard\b|frag_depth/.test(code) ? 'leaves dots out'
        : sums.get(p) < 25000 ? 'finish without a second one, under 25,000' : 'finish without a second one, over 25,000'
      by[why] = (by[why] ?? 0) + sizes[i]
      const name = [...code.matchAll(/\nfn (\w+?)(?:_u0028\w*)?\(/g)].map((x) => x[1]).slice(-60).join(' ')
      const key = pipes.get(p)?.id + ' ' + why; (of[key] ??= { why, triangles: 0, draws: 0, pictures: (code.match(/: texture_/g) ?? []).length, samplers: (code.match(/: sampler/g) ?? []).length, name }).triangles += sizes[i]; of[key].draws++
    })
    return { by, first: Object.values(of).sort((x, y) => y.triangles - x.triangles).slice(0, 25) }
  }
  /** What the main picture and the bare step before it cost if light were worked out less often. */
  window.bound = async () => {
    kinds.clear(); const f = frame, out = { names: f.names, main: f.main, bare: f.bare, sum: {} }
    const put = async (name, how, what) => { const [ms] = await time(how, what); (out.sum[name] ??= []).push(+ms.toFixed(3)) }
    const pipe = async (kind, at, samples) => { const made = await other(kind, at, samples); return { pipe: (p) => made.get(p), ...(samples ? { samples } : {}) } }
    out.main_ = await drawn(f.main); out.bare_ = await drawn(f.bare)
    const ways = {
      'as it is': {}, 'made again, as it is': await pipe('as it is', f.main), 'a quarter of the dots': { by: 2 }, 'a sixteenth of the dots': { by: 4 },
      'numbers handed on, one colour': await pipe('handed', f.main), 'one colour': await pipe('flat', f.main),
      'one look a dot': await pipe('as it is', f.main, 1), 'one look a dot, numbers handed on, one colour': await pipe('handed', f.main, 1),
      'one look a dot, one colour': await pipe('flat', f.main, 1), 'one look a dot, twice the dots': { ...(await pipe('as it is', f.main, 1)), by: Math.SQRT1_2 }, 'one look a dot, a quarter of the dots': { ...(await pipe('as it is', f.main, 1)), by: 2 },
    }
    const bare = { 'as it is': {}, 'one look a dot': await pipe('as it is', f.bare, 1), 'one look a dot, twice the dots': { ...(await pipe('as it is', f.bare, 1)), by: Math.SQRT1_2 } }
    const leaves = Object.entries(ways).filter(([n]) => !/look|again|as it is/.test(n))
    for (let round = 0; round < 3; round++) {
      await put('whole', plain)
      await put('whole, main left out', (p) => (p.i === f.main ? false : {}))
      for (const [n, h] of leaves) await put('whole, main: ' + n, (p) => (p.i === f.main ? h : {}))
      for (const [n, h] of Object.entries(ways)) await put('main alone: ' + n, () => h, { alone: f.main })
      for (const [n, h] of Object.entries(bare)) await put('bare alone: ' + n, () => h, { alone: f.bare })
    }
    // How many triangles each way left out, as its program was refused.
    out.refused = window.refused; return out
  }
  /**
   * The most that colouring only what is new or due can win: the picture is drawn with the finish only where one of a share of its tiles of
   * eight by eight dots asks for it. Which triangle shows is still found out everywhere. `masked`: nothing is coloured beside those tiles,
   * as a first draw lays them nearest. Without it a large triangle is coloured whole if one tile asks for it. Asking whether a dot was known
   * in the last picture isn't in here.
   */
  window.dueParts = async () => {
    kinds.clear(); const f = frame, n = f.names, out = { names: n, main: f.main, bare: f.bare, sum: {}, triangles: {} }, steps = flat(f.passes[f.main].steps)
    const again_ = JSON.parse(await window.again()); out.again = again_; if (Math.abs(again_[1] / again_[0] - 1) > 0.05) return { ...out, wrong: 'drawn again it draws another number of triangles' }
    const put = async (name, how, what) => { const [ms] = await time(how, what); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    const compute = f.passes.filter((p) => p.kind === 'C').flatMap((p) => p.steps.map(([m, a], i) => [m, a, p, i])), mark = compute.find(([m, a]) => m === 'setPipeline' && /fn reaches\(/.test(codes.get(pipes.get(a[0])?.d.compute.module) ?? ''))
    if (!mark) return { ...out, wrong: 'the step that marks what shows is not there' }
    const old = mark[1][0], oldSet = mark[2].steps.slice(mark[3]).find(([m]) => m === 'setBindGroup')[1][1], code = codes.get(pipes.get(old).d.compute.module)
    const due = (share) => `fn due_(at:vec2u)->bool{let t=at/8u;return fract(sin(dot(vec2f(t),vec2f(12.9898,78.233)))*43758.547)<${share};}\n`
    const seek = 'if((atomicLoad(&bits[word])&bit)==0u){atomicOr(&bits[word],bit);}\n  }\n  workgroupBarrier();'
    if (!code.includes(seek)) return { ...out, wrong: 'the text that marks is another' }
    const first = f.passes[f.main].d, c0 = [...first.colorAttachments][0], z = first.depthStencilAttachment, colour = sizeOf(c0.view), deep = sizeOf(z.view)
    const some = steps.find(([m, a]) => m === 'setPipeline' && pipes.get(a[0])?.d.depthStencil?.depthWriteEnabled), nearest = /greater/.test(pipes.get(some[1][0]).d.depthStencil.depthCompare) ? 1 : 0; out.nearest = nearest
    const count = async () => Object.values(await drawn(f.main)).reduce((k, w) => k + w.triangles, 0); out.triangles.all = await count()
    const ways = { 'all of it': {} }
    for (const share of [0.15, 0.25, 0.35, 0.5]) {
      const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code: due(share) + code.replace(seek, 'if(due_(at.xy)&&' + seek.slice(3)) }) } })
      const set = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: entriesOf.get(oldSet) })
      const lay = await device.createRenderPipelineAsync({ layout: 'auto', vertex: { module: device.createShaderModule({ code: `@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,${nearest}.,1.);}` }) },
        fragment: { module: device.createShaderModule({ code: due(share) + `@fragment fn f(@builtin(position) at:vec4f)->@location(0) vec4f{if(due_(vec2u(at.xy))){discard;}return vec4f(.2,.2,.2,1.);}` }), targets: [{ format: colour.f }] },
        multisample: { count: colour.s }, primitive: { topology: 'triangle-list' }, depthStencil: { format: deep.f, depthWriteEnabled: true, depthCompare: 'always' } })
      const less = { pipe: (p) => (p === old ? pipeline : p), sets: (g) => (g === oldSet ? set : g) }
      ways[`${share * 100} % of the tiles`] = { less }; ways[`${share * 100} % of the tiles, masked`] = { less, main: { first: (pass) => { pass.setPipeline(lay); pass.draw(3) } } }
      once((p) => (p === mark[2] ? less : {})); await device.queue.onSubmittedWorkDone(); out.triangles[share] = await count()
    }
    for (let round = 0; round < (window.rounds ?? 3); round++) {
      for (const [name, { less, main }] of Object.entries(ways)) await put('whole: ' + name, (p) => (less && p === mark[2] ? less : main && p.i === f.main ? main : {}))
      await put('whole, no main picture', (p) => (p.i === f.main ? false : {}))
      await put('whole, neither main nor bare', (p) => (p.i === f.main || p.i === f.bare ? false : {}))
      await put('whole: all of it, once more', plain)
    }
    out.refused = window.refused; return out
  }
  /**
   * What the bare step costs before it draws anything, by the triangle, and by the way of drawing. `part` of the triangles of
   * each draw come from a list of our own, with the first of its corners.
   */
  // For a small scene: triangles of the bare step the first time, drawn again, and again without what it knew.
  window.again = async () => {
    const count = async () => Object.values(await drawn(frame.bare)).reduce((n, w) => n + w.triangles, 0), out = [await count()]
    for (const forgets of [false, false, true, false]) { window.forgets = forgets; once(() => ({})); out.push(await count()) }
    window.forgets = false; return JSON.stringify(out)
  }
  window.bareParts = async () => {
    kinds.clear(); const f = frame, at = f.bare, out = { bare: at, names: f.names, ways: {}, sum: {} }
    const put = async (name, how, what, many) => { const [ms] = await time(how, what, many); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    const all = [], corners = new Map(); let id, w
    for (const [m, a] of flat(f.passes[at].steps)) {
      if (m === 'setPipeline') w = pipes.get(a[0]), id = w?.id
      if (!/^draw/.test(m)) continue
      const wide = /Indexed/.test(m) ? 5 : 4, args = /Indirect/.test(m) ? [...(await read(a[0], a[1], 4 * wide))] : [a[0], a[1] ?? 1, a[2] ?? 0, a[3] ?? 0, ...(wide === 5 ? [a[4] ?? 0] : [])]
      all.push({ id, m, a, args, wide })
      const one = (out.ways[id] ??= { draws: 0, empty: 0, triangles: 0, copies: 0, type: w.d.primitive?.topology ?? '', cull: w.d.primitive?.cullMode ?? '', buffers: (w.d.vertex.buffers ?? []).map((b) => b && b.arrayStride + ' ' + b.stepMode), vertex: (codes.get(w.d.vertex.module) ?? '').length, reads: [...(codes.get(w.d.vertex.module) ?? '').matchAll(/texture(Load|Sample)\w*\(/g)].length, drops: /discard/.test(codes.get(w.d.fragment?.module) ?? '') })
      one.draws++; one.empty += +!(args[0] * args[1]); one.triangles += Math.round((args[0] * args[1]) / 3); one.copies += args[1]
    }
    // A picture drawn again has to draw as much as it did the first time, or its times say nothing.
    const total = async () => { let sum = 0; for (const { a, m, wide } of all) { const n = /Indirect/.test(m) ? await read(a[0], a[1], 4 * wide) : [a[0], a[1] ?? 1]; sum += (n[0] * n[1]) / 3 } return Math.round(sum) }
    out.rows = !!rows; out.again = JSON.parse(await again()); out.triangles = [await total()]
    const some = (part, full) => {
      const numbers = new Uint32Array(5 * all.length); all.forEach(({ args }, i) => { numbers.set(args, 5 * i); numbers[5 * i] = 3 * Math.floor((args[0] / 3) * part) })
      const b = device.createBuffer({ size: numbers.byteLength, usage: 256 | 8 }); device.queue.writeBuffer(b, 0, numbers)
      return { draws: new Map(all.map(({ a, wide }, i) => [a, full && !(all[i].args[0] * all[i].args[1]) ? undefined : [wide === 5 ? 'drawIndexedIndirect' : 'drawIndirect', [b, 20 * i]]])) }
    }
    const full = { draws: new Map(all.map(({ m, a, args }) => [a, args[0] * args[1] ? [m, a] : undefined])) }
    const ways = { 'as it is': {}, 'from a list of our own': some(1), 'half of the triangles': some(0.5), 'a quarter of the triangles': some(0.25), 'no triangles': some(0), 'no triangles, no empty draws': some(0, true), 'half, no empty draws': some(0.5, true), 'empty draws left out': full, 'nothing in it': { empty: true } }
    for (let round = 0; round < (window.rounds ?? 3); round++) {
      once(plain); out.triangles.push(await total())
      if (Math.abs(out.triangles.at(-1) / out.triangles[0] - 1) > 0.02) return { ...out, wrong: 'drawn again it draws another number of triangles' }
      for (const [n, h] of Object.entries(ways)) { await put('bare alone: ' + n, () => h, { alone: at }); /* Fewer triangles by our own list confuse the steps that follow, so those are only timed alone. */ if (/as it is|left out/.test(n)) await put('whole, bare: ' + n, (p) => (p.i === at ? h : {})) }
      for (const [id, { triangles }] of Object.entries(out.ways)) if (triangles > 2e4) {
        await put(`only way ${id}, ${triangles} triangles`, () => ({ only: new Set([+id]) }), { alone: at }); await put(`without way ${id}`, () => ({ less: new Set([+id]) }), { alone: at })
      }
    }
    return out
  }
  /**
   * Where the time of the main picture goes, by its ways of drawing: how many triangles and looks (four a dot) each has, what the
   * picture costs without it, with it in one colour, and why its triangles don't get their light at the corners.
   */
  window.mainParts = async () => {
    kinds.clear(); const f = frame, at = f.main, out = { main: at, sum: {} }
    out.again = JSON.parse(await window.again()); if (Math.abs(out.again[1] / out.again[0] - 1) > 0.02) return { ...out, wrong: 'drawn again it draws another number of triangles' }
    const put = async (name, how, what, many) => { const [ms] = await time(how, what, many); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    out.dear = await dear(); const ways = await drawn(at)
    // Each draw is asked by itself, as a finish comes back several times in one picture.
    const asked = [], set = device.createQuerySet({ type: 'occlusion', count: 4096 }), back = device.createBuffer({ size: 32768, usage: 0x200 | 4 })
    once(() => ({ seen: { set, of: (id) => (asked.length < 4096 ? asked.push(id) - 1 : -1) } }), { alone: at })
    { const e = raw.enc.call(device); e.resolveQuerySet(set, 0, asked.length, back, 0); raw.sub.call(device.queue, [e.finish()]) }
    const got = await read(back, 0, 8 * asked.length); asked.forEach((id, i) => { ways[id].looks = (ways[id].looks ?? 0) + got[2 * i] + 2 ** 32 * got[2 * i + 1] })
    set.destroy(); back.destroy(); out.asked = asked.length; out.ways = ways
    const fns = new Map(); for (const [m, a] of flat(f.passes[at].steps)) if (m === 'setPipeline') { const w = pipes.get(a[0]), code = codes.get(w.d.fragment?.module) ?? ''; if (!fns.has(w.id)) fns.set(w.id, [code.length, ...[...code.matchAll(/\nfn (\w+?)(?:_u0028\w*)?\(/g)].map((x) => x[1]).slice(-14)].join(' ')) }
    for (const [id, w] of Object.entries(ways)) w.fns = fns.get(+id)
    const flat_ = await other('flat', at), handed = await other('handed', at)
    const total = Object.values(ways).reduce((n, w) => [n[0] + w.triangles, n[1] + w.looks], [0, 0]); out.total = total
    // Those with a share of a hundredth of the triangles or the looks, the largest first.
    const large = Object.entries(ways).map(([id, w]) => [+id, w, w.triangles / total[0] + w.looks / total[1]]).filter(([, , n]) => n > 0.02).sort((a, b) => b[2] - a[2]).slice(0, window.most ?? 14)
    out.large = large.map(([id]) => id)
    for (let round = 0; round < (window.rounds ?? 3); round++) {
      await put('whole', plain); await put('main alone', plain, { alone: at })
      await put('main alone, one colour', () => ({ pipe: (p) => flat_.get(p) }), { alone: at }); await put('main alone, handed on, one colour', () => ({ pipe: (p) => handed.get(p) }), { alone: at })
      for (const [id] of large) {
        await put(`without ${id}`, () => ({ less: new Set([id]) }), { alone: at }); await put(`one colour ${id}`, () => ({ pipe: (p) => (pipes.get(p)?.id === id ? flat_.get(p) : p) }), { alone: at })
        await put(`only ${id}`, () => ({ only: new Set([id]) }), { alone: at })
      }
      await put('main alone, once more', plain, { alone: at })
    }
    out.refused = window.refused; return out
  }
  /**
   * What does the bare step wait for? Eight pictures right after each other, with the time at which every step begins and ends, as the
   * card tells it, for the last five. A step's corners may begin while the dots of the one before are still being filled.
   */
  window.waits = async () => {
    const f = frame, n = f.names, bare = f.bare, main = f.main, many = f.passes.length, row = window.row ?? 8, told = Math.min(5, row), out = { names: n, bare, main, sum: {}, rows: {} }
    if (!device.features.has('timestamp-query')) return { ...out, wrong: 'this card tells no times' }
    out.again = JSON.parse(await window.again()); if (Math.abs(out.again[1] / out.again[0] - 1) > 0.02) return { ...out, wrong: 'drawn again it draws another number of triangles' }
    clockSet = device.createQuerySet({ type: 'timestamp', count: Math.min(4096, 2 * many * told) }); const size = 8 * 2 * many * told, to = device.createBuffer({ size, usage: 0x200 | 4 | 8 })
    if (2 * many * told > 4096) return { ...out, wrong: 'too many steps' }
    const small = n.findIndex((x, i) => i < bare && /^640x128/.test(x)), own = n.findLastIndex((x, i) => i < bare && !/^(pieces|shows|computing)/.test(x)), done_ = () => device.queue.onSubmittedWorkDone()
    const less = (fits) => ({ how: (p) => (fits(p.i) ? false : {}) })
    const ways = {
      'as it is': {}, 'cut in two before it, no wait': { cut: true }, 'the card emptied before it': { cut: true, wait: true }, 'the card emptied before each picture': { empty: true },
      'the card emptied before the main picture': { cut: main, wait: true },
      'its lists from before, no choosing': less((i) => i > own && i < bare), 'nothing before it in its picture': less((i) => i < bare),
      ...(small >= 0 ? { 'without the small water': less((i) => i === small) } : {}),
      'without the main picture': less((i) => i === main), 'nothing after the main picture': less((i) => i > main), 'without it': less((i) => i === bare), 'only it': less((i) => i !== bare),
      'without its dots, corners only': { how: (p) => (p.i === bare ? { by: 64 } : {}) },
    }
    const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1]
    for (let round = 0; round < (window.rounds ?? 3); round++) for (const [name, { how = plain, cut, wait, empty }] of Object.entries(ways)) {
      once(how); await done_(); const t = real(); let held = 0
      for (let k = 0; k < row; k++) {
        const at = 2 * many * (k - (row - told)); clockOf = at >= 0 ? (p) => at + 2 * p.i : undefined
        if (empty) await done_()
        if (cut) { const where = cut === true ? bare : cut; once(how, { before: where }); if (wait) await done_(); once(how, { from: where, keep: true }) } else once(how)
      }
      clockOf = undefined; await done_(); const ms = (real() - t) / row
      const e = raw.enc.call(device); e.clearBuffer(to); e.resolveQuerySet(clockSet, 0, 2 * many * told, to, 0); raw.sub.call(device.queue, [e.finish()])
      const got = await read(to, 0, size), at = (i) => (got[2 * i] + 2 ** 32 * got[2 * i + 1]) / 1e6, base = Math.min(...Array.from({ length: 2 * many * told }, (_, i) => at(i)).filter((x) => x > 0))
      const steps = Array.from({ length: told }, (_, k) => f.passes.map((p) => { if (how(p) === false) return null; const i = 2 * (many * k + p.i); return [+(at(i) - base).toFixed(2), +(at(i + 1) - base).toFixed(2)] }))
      ;(out.rows[name] ??= []).push(steps)
      const put = (what, v) => { if (Number.isFinite(v)) (out.sum[name + ': ' + what] ??= []).push(+v.toFixed(3)) }
      put('a picture', ms)
      const span = (i) => middle(steps.map((s) => s[i]).filter(Boolean).map(([a, b]) => b - a))
      put('bare from begin to end', span(bare)); put('main from begin to end', span(main))
      // How long nothing else was at work while it lasted.
      put('bare by itself', middle(steps.map((s, k) => { if (!s[bare]) return NaN; const [a, b] = s[bare]; let free = b - a
        const others = steps.flatMap((q, j) => q.map((x, i) => (x && !(j === k && i === bare) ? [Math.max(a, x[0]), Math.min(b, x[1])] : null))).filter((x) => x && x[1] > x[0]).sort((x, y) => x[0] - y[0]); let end = a
        for (const [x, y] of others) { free -= Math.max(0, y - Math.max(x, end)); end = Math.max(end, y) } return free }).filter((x) => x === x)))
      if (window.tells) console.warn(name, ms)
    }
    clockSet.destroy(); to.destroy(); out.refused = window.refused; return out
  }
  /**
   * Which blocks of the bare step touch a dot at all if nothing hides them, 1 with their front, 2 with their back: two bits a block.
   * With `by` a half on a picture with twice the dots each way, so that what falls between the dots can be told from what lies outside.
   */
  async function touches(by, blocks) {
    const p = frame.passes[frame.bare], bits = device.createBuffer({ size: 4 * Math.ceil(blocks / 16) + 64, usage: 128 | 4 }), made = new Map(), threes = new Map(), groups = new Map(), refused = []
    for (const [m, a] of flat(p.steps)) if (m === 'setPipeline' && !made.has(a[0])) {
      const way = pipes.get(a[0]).d, all = layouts.get(way.layout)?.bindGroupLayouts; if (!all) { refused.push('layout'); made.set(a[0], null); continue }
      let three = threes.get(all[3]); if (!three) threes.set(all[3], (three = device.createBindGroupLayout({ entries: [...layouts.get(all[3]).entries, { binding: 9, visibility: 2, buffer: { type: 'storage' } }] })))
      const kind = /@location\(0\)\s*@interpolate\([^)]*\)\s*\w+\s*:\s*u32/.test(codes.get(way.vertex.module) ?? '') ? 'u32' : 'i32'
      const code = `@group(3) @binding(9) var<storage,read_write> covers:array<atomic<u32>>;
@fragment fn f(@location(0) @interpolate(flat) i_:${kind},@builtin(front_facing) front:bool)->@location(0) vec4u{
  let b=u32(i_)/2u;let bit=select(2u,1u,front)<<(2u*(b&15u));
  if(b<${blocks}u&&(atomicLoad(&covers[b>>4u])&bit)==0u){atomicOr(&covers[b>>4u],bit);}
  return vec4u(0u);
}`
      try { made.set(a[0], await device.createRenderPipelineAsync({ ...way, layout: device.createPipelineLayout({ bindGroupLayouts: [all[0], all[1], all[2], three] }), primitive: { ...way.primitive, cullMode: 'none' }, depthStencil: { ...way.depthStencil, depthCompare: 'always', depthWriteEnabled: false }, fragment: { module: device.createShaderModule({ code }), entryPoint: 'f', targets: way.fragment.targets } })) } catch (e) { made.set(a[0], null); refused.push(String(e.message).slice(0, 300)) }
    }
    const d = { ...p.d, colorAttachments: p.d.colorAttachments.map((c) => c && { ...c, view: swapped(c.view, by) }) }; if (d.depthStencilAttachment) d.depthStencilAttachment = { ...d.depthStencilAttachment, view: swapped(d.depthStencilAttachment.view, by) }
    const e = raw.enc.call(device), pass = e.beginRenderPass(d); let ok = false, now
    for (const [m, a] of flat(p.steps)) {
      if (m === 'reset') continue
      if (m === 'setPipeline') { const q = made.get(a[0]); now = layouts.get(pipes.get(a[0]).d.layout)?.bindGroupLayouts[3]; ok = !!q; if (q) pass.setPipeline(q); continue }
      if (m === 'setBindGroup' && a[0] === 3) { let g = groups.get(a[1]); if (!g) groups.set(a[1], (g = device.createBindGroup({ layout: threes.get(now) ?? [...threes.values()][0], entries: [...entriesOf.get(a[1]), { binding: 9, resource: { buffer: bits } }] }))); pass.setBindGroup(3, g, ...a.slice(2)); continue }
      if (m === 'setViewport') { pass.setViewport(...a.slice(0, 4).map((x) => x / by), a[4], a[5]); continue }
      if (m === 'setScissorRect') { pass.setScissorRect(...a.map((x) => Math.floor(x / by))); continue }
      if (/^draw/.test(m)) { if (ok) pass[m](...a); continue }
      pass[m](...a)
    }
    pass.end(); raw.sub.call(device.queue, [e.finish()]); const got = await read(bits, 0, bits.size); bits.destroy(); if (refused.length) (window.refused ??= []).push(...refused); return got
  }
  /**
   * Of every `step`-th block of the bare step: how long its longest edge is in dots, how wide its piece's ball, where it stands, and
   * whether that piece is of the coarsest step of its shape. Leaves and flags are taken where they stand at rest.
   */
  window.groupsSeen = () => frame.passes.map((p, i) => frame.names[i] + ': ' + (p?.steps ?? []).filter(([m]) => m === 'setBindGroup').map(([, a]) => a[0] + '/' + (entriesOf.get(a[1])?.map((e) => e.binding).join(',') ?? 'unknown')).slice(0, 6).join(' ')).join('\n')
  const sizeOfBare = () => { const { w, h } = sizeOf(frame.passes[frame.bare].d.colorAttachments.find(Boolean).view); return [w, h] }
  async function sizes(step, blocks) {
    const names = frame.names, group = (i) => frame.passes[i]?.steps.find(([m]) => m === 'setBindGroup')?.[1][1], res = (g) => Object.fromEntries(entriesOf.get(g).map((e) => [e.binding, e.resource]))
    const at = names.indexOf('shows: gather'), all = frame.passes.slice(0, at).flatMap((p) => p?.steps.filter(([m]) => m === 'setBindGroup').map(([, a]) => a[1]) ?? []), chosen = all.findLast((g) => { const e = entriesOf.get(g); return e?.length > 11 && e.some((x) => x.binding === 12) && e.some((x) => x.binding === 9) }), a = res(chosen), b = res(group(names.indexOf('shows: gather'))), many = Math.ceil(blocks / step)
    const wide = b[7].label, out = device.createBuffer({ size: 48 * many, usage: 128 | 4 }), how = device.createBuffer({ size: 16, usage: 64 | 8 }); device.queue.writeBuffer(how, 0, new Uint32Array([step, many, ...new Uint32Array(new Float32Array(sizeOfBare()).buffer)]))
    const looks = codesOf('struct Look{'), look = looks?.match(/struct Look\{[^}]*\};?/)[0], copy = looks?.match(/struct Copy\{[^}]*\};?/)[0], piece = looks?.match(/struct Piece\{[^}]*\};?/)[0]
    const code = `${look}
${copy}
${piece}
struct How{step:u32,many:u32,a:f32,b:f32,};
fn onto(t:vec3f)->vec3f{let v=look.view*vec4f(t,1.);let w=max(-v.z,1e-4);return vec3f(v.xy*look.lens.xy/w-look.lens.zw,w);}
struct Told{at:vec3f,edge:f32,ndc:vec2f,ball:f32,far:f32,piece:u32,own:u32,copy:u32,size:u32,};
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> list:array<u32>;
@group(0) @binding(4) var<storage,read> seen:array<vec4u>;
@group(0) @binding(5) var slots:texture_2d<f32>;
@group(0) @binding(6) var held:texture_2d<u32>;
@group(0) @binding(7) var<uniform> how:How;
@group(0) @binding(8) var<storage,read_write> told:array<Told>;
fn word(at:u32)->vec4u{let w=textureDimensions(held).x;return textureLoad(held,vec2u(at%w,at/w),0);}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){
  if(g.x>=how.many){return;}
  let entry=list[g.x*how.step];let slot=entry>>9u;let s=seen[slot];let c=copies[s.x];let p=pieces[s.y];
  let there=textureLoad(slots,vec2u(slot&1023u,slot>>10u),0);let at=4u*u32(there.y);let texels=u32(there.z);let wide=p.size>>16u;let form=(c.group>>16u)&3u;
  var ndc:array<vec3f,6>;var world:array<vec3f,6>;
  for(var i=0u;i<6u;i++){
    let k=min((entry&511u)*6u+i,(p.size&65535u)-1u);let corner=(word(at+texels+(k>>3u))[(k>>1u)&3u]>>(16u*(k&1u)))&65535u;
    let w=word(at+corner*wide);var q=bitcast<vec3f>(w.xyz);
    if(form>1u){q=vec3f(vec3i(vec3u(w.x<<16u,w.x,w.y<<16u))>>vec3u(16u));}
    if(form>2u){q=max(q/32767.,vec3f(-1.));}
    let v=vec4f(q,1.);let t=vec3f(dot(c.x,v),dot(c.y,v),dot(c.z,v));world[i]=t;
    ndc[i]=onto(t);
  }
  var edge=0.;for(var t=0u;t<2u;t++){for(var i=0u;i<3u;i++){edge=max(edge,length((ndc[3u*t+i].xy-ndc[3u*t+(i+1u)%3u].xy)*vec2f(how.a,how.b)*.5));}}
  let b=vec4f(p.ball.xyz,1.);let far=distance(vec3f(dot(c.x,b),dot(c.y,b),dot(c.z,b)),look.eye);
  told[g.x]=Told(world[0],edge,ndc[0].xy,p.ball.w*c.most/max(far,1e-3)*look.lens.y*how.b*.5,far,s.y,p.own,s.x,p.size&65535u);
}`
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code }) } })
    const g = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [a[0], a[1], a[2], b[4], b[8], b[6], b[7], { buffer: how }, { buffer: out }].map((resource, binding) => ({ binding, resource })) })
    const e = raw.enc.call(device), pass = e.beginComputePass(); pass.setPipeline(pipeline); pass.setBindGroup(0, g); pass.dispatchWorkgroups(Math.ceil(many / 64)); pass.end(); raw.sub.call(device.queue, [e.finish()])
    const got = await read(out, 0, out.size); out.destroy(); how.destroy(); return got
  }
  /** The same finish without one of its functions: it hands back halves, or writes nothing. Nothing where there is no such function. */
  window.without = (code, name) => {
    const head = new RegExp('\\nfn ' + name + '\\([^)]*\\)\\s*(?:->\\s*([^{]+?))?\\s*\\{').exec(code); if (!head) return
    let deep = 1, end = head.index + head[0].length; const from = end; while (deep && end < code.length) { const c = code[end++]; deep += c === '{' ? 1 : c === '}' ? -1 : 0 }
    const type = head[1]?.trim(), gives = !type ? 'return;' : type === 'bool' ? 'return false;' : /^[iu]32$/.test(type) ? `return ${type}(0);` : /^(f32|vec[234](<f32>|f))$/.test(type) ? `return ${type}(.5);` : `return ${type}();`
    const calm = 'diagnostic(off, derivative_uniformity);'; return (code.includes('derivative_uniformity') ? '' : calm + '\n') + code.slice(0, from) + gives + '}' + code.slice(end)
  }
  /**
   * What each function of a finish costs in the main picture: all finishes that have a function called `mark` (at most the `most` with the
   * most looks) are drawn without one of their functions after the other. What only that function calls is gone with it.
   */
  window.sumsOf = async (mark, most = 3) => {
    kinds.clear(); const f = frame, at = f.main, out = { main: at, sum: {}, of: {} }
    out.again = JSON.parse(await window.again()); if (Math.abs(out.again[1] / out.again[0] - 1) > 0.02) return { ...out, wrong: 'drawn again it draws another number of triangles' }
    const asked = [], set = device.createQuerySet({ type: 'occlusion', count: 4096 }), back = device.createBuffer({ size: 32768, usage: 0x200 | 4 }), looks = {}
    once(() => ({ seen: { set, of: (id) => (asked.length < 4096 ? asked.push(id) - 1 : -1) } }), { alone: at })
    { const e = raw.enc.call(device); e.resolveQuerySet(set, 0, asked.length, back, 0); raw.sub.call(device.queue, [e.finish()]) }
    const got = await read(back, 0, 8 * asked.length); asked.forEach((id, i) => { looks[id] = (looks[id] ?? 0) + got[2 * i] + 2 ** 32 * got[2 * i + 1] }); set.destroy(); back.destroy()
    const textOf = (p) => codes.get(pipes.get(p)?.d.fragment?.module) ?? '', all = [...new Set(flat(f.passes[at].steps).filter(([m]) => m === 'setPipeline').map(([, a]) => a[0]))]
    const mine = all.filter((p) => new RegExp('\\nfn ' + mark).test(textOf(p))).sort((a, b) => (looks[pipes.get(b).id] ?? 0) - (looks[pipes.get(a).id] ?? 0)).slice(0, most); if (!mine.length) return { ...out, wrong: 'no finish here has ' + mark }
    for (const p of mine) out.of[pipes.get(p).id] = { looks: looks[pipes.get(p).id] ?? 0, long: textOf(p).length }
    const names = [...new Set(mine.flatMap((p) => [...textOf(p).matchAll(/\nfn (\w+)\(/g)].map((x) => x[1])))].filter((n) => !/^(main|main_1|joined_main)/.test(n)), ways = new Map(), refused = (out.refused = [])
    const make = async (text) => { const to = new Map(); await Promise.all(mine.map(async (p) => { const code = text(textOf(p)); if (!code) return; const way = pipes.get(p).d, own = code[0] === '@', { constants, ...frag } = way.fragment
      await device.createRenderPipelineAsync({ ...way, fragment: { ...(own ? { ...frag, entryPoint: 'f' } : way.fragment), module: device.createShaderModule({ code }) } }).then((q) => to.set(p, q), (e) => refused.push(String(e.message).slice(0, 200))) })); return to }
    ways.set('one colour', await make(() => '@fragment fn f()->@location(0) vec4f{return vec4f(.2,.2,.2,1.);}'))
    for (const n of names) { const to = await make((c) => window.without(c, n)); if (to.size) ways.set(n.replace(/_u0028.*/, ''), to) }
    out.made = ways.size; const put = async (name, how) => { const [ms] = await time(how, { alone: at }); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    for (let round = 0; round < (window.rounds ?? 3); round++) { let k = 0
      for (const [name, to] of ways) { if (!(k++ % 12)) await put('as it is', plain); await put(name, () => ({ pipe: (p) => to.get(p) ?? p })) } }
    // Those that win most come first.
    const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], whole = mid(out.sum['as it is']); out.wins = Object.entries(out.sum).map(([n, l]) => [n, +(whole - mid(l)).toFixed(2)]).sort((a, b) => b[1] - a[1]); return out
  }
  /**
   * How much of what the bare step draws shows at all, in blocks of two triangles, and why the rest is drawn although it is known what
   * showed lately (src/marquetry/recalled.ts). Reads what the picture itself wrote, so nothing may be drawn again before.
   */
  window.seenAtAll = async () => {
    const f = frame, i = f.names.findIndex((n) => n === 'shows: gather'), group = f.passes[i]?.steps.find(([m]) => m === 'setBindGroup')?.[1][1], at = Object.fromEntries((entriesOf.get(group) ?? []).map((e) => [e.binding, e.resource.buffer]))
    if (!at[4]) return { wrong: 'no list found' }
    const all = (b, most = Infinity) => read(b, 0, Math.min(b.size, most) & ~3)
    const draws = await all(at[0]), begins = []; for (let g = 0; 5 * g + 4 < draws.length; g++) if (draws[5 * g] && draws[5 * g + 4]) begins.push([g, draws[5 * g + 2] / 6, draws[5 * g] / 6])
    const end = Math.max(0, ...begins.map(([, b, n]) => b + n)), list = await all(at[4], 4 * end), bits = await all(at[2], 4 * Math.ceil(end / 16)), slots = list.reduce((n, e) => Math.max(n, e >>> 9), 0) + 1, seen = await all(at[8], 16 * slots), rows_ = await all(at[9])
    const near = await touches(1, end), fine = await touches(0.5, end), fate = (e) => { const two = (b) => (b[e >>> 4] >>> (2 * (e & 15))) & 3, n = two(near), f = two(fine); return n & 1 ? 'hidden by others' : n ? 'only its back' : f ? 'falls between the dots' : 'outside or far smaller than a dot' }
    const step = Math.max(1, Math.ceil(end / 6e4)), told = await sizes(step, end), told_ = new Float32Array(told.buffer), small = {}, kinds_ = {}
    for (let k = 0; 12 * k < told.length; k++) {
      const e = k * step, o = 12 * k, edge = told_[o + 3], [x, y] = [told_[o + 4], told_[o + 5]], ball = told_[o + 6], s = list[e] >>> 9, g = seen[4 * s + 3] & 2047
      const size = edge < 0.25 ? 'edge under 1/4 dot' : edge < 0.5 ? 'under 1/2' : edge < 1 ? 'under 1' : edge < 2 ? 'under 2' : edge < 4 ? 'under 4' : edge < 16 ? 'under 16' : 'larger', out_ = Math.abs(x) > 1.02 || Math.abs(y) > 1.02
      const did = (bits[e >>> 4] >>> (2 * (e & 15))) & 3 ? 'shows' : fate(e), at_ = size + (out_ ? ', OUTSIDE' : ''), one = (small[at_] ??= {}); one[did] = (one[did] ?? 0) + 1
      const kind = (kinds_[g] ??= { sampled: 0, outside: 0, coarsest: 0, underHalf: 0, underHalfCoarsest: 0, edge: 0, ball: 0, far: 0, pieces: new Set(), copies: new Set(), places: [] }); kind.sampled++; kind.outside += +out_; kind.coarsest += +!told[o + 9]; if (edge < 0.5) { kind.underHalf++; kind.underHalfCoarsest += +!told[o + 9] } kind.edge += Math.min(edge, 64); kind.ball += ball; kind.far += told_[o + 7]; kind.pieces.add(told[o + 8]); kind.copies.add(told[o + 10]); if (kind.sampled % 97 === 1 && kind.places.length < 12) kind.places.push([...told_.slice(o, o + 3)].map((v) => +v.toFixed(1)))
    }
    const kinds2 = Object.entries(kinds_).sort((p, q) => q[1].sampled - p[1].sampled).slice(0, 16).map(([g, k]) => ({ group: +g, blocks: k.sampled * step, outside: +(k.outside / k.sampled).toFixed(2), ofCoarsestStep: +(k.coarsest / k.sampled).toFixed(2), edgeUnderHalf: +(k.underHalf / k.sampled).toFixed(2), ofThoseCoarsest: +(k.underHalfCoarsest / Math.max(1, k.underHalf)).toFixed(2), edge: +(k.edge / k.sampled).toFixed(2), ballInDots: +(k.ball / k.sampled).toFixed(1), far: Math.round(k.far / k.sampled), pieces: k.pieces.size, copies: k.copies.size, places: k.places }))
    const fates = {}, fatesOf = {}, whys = new Map()
    // For each piece: blocks drawn and blocks that show.
    const drawn_ = new Uint32Array(slots), shows = new Uint32Array(slots), of = new Int32Array(slots).fill(-1)
    for (const [g, b, n] of begins) for (let e = b; e < b + n; e++) { const s = list[e] >>> 9; of[s] = g; drawn_[s]++; if ((bits[e >>> 4] >>> (2 * (e & 15))) & 3) shows[s]++; else { const l = (fatesOf[s] ??= {}), k = fate(e); l[k] = (l[k] ?? 0) + 1 } }
    // How full the table of what showed lately is: looked at in this picture, and still held from the ones before (12 pictures).
    let last = 0; for (let k = 0; k < rows_.length; k += 22) last = Math.max(last, rows_[k])
    const table = { places: rows_.length / 22, now: 0, before: 0, held: 0, free: 0 }; for (let k = 0; k < rows_.length; k += 22) { const at = rows_[k]; table[at === 0 || at + (rows_.length / 22 > 131072 ? 1 : 12) < last ? 'free' : at === last ? 'now' : at === last - 1 ? 'before' : 'held']++ }
    const make = () => ({}), sum = {}, groups = {}
    const add = (to, why, s) => { const one = (to[why] ??= { pieces: 0, blocks: 0, show: 0 }); one.pieces++; one.blocks += drawn_[s]; one.show += shows[s] }
    for (let s = 0; s < slots; s++) if (drawn_[s]) {
      const w = seen[4 * s + 3], wide_ = rows_.length / 22 > 131072 ? 19 : 18, nth = (w >>> 12) & (2 ** wide_ - 1), some = (w >>> (12 + wide_)) & 1, n = drawn_[s], every = nth ? rows_[22 * (nth - 1) + 5] : 0
      const share = shows[s] / n, some_ = share === 0 ? 'nothing of it shows' : share < 0.1 ? 'under a tenth shows' : share < 0.4 ? 'under four tenths' : 'more shows'
      const why = some ? 'only what showed lately' : nth ? `whole in its turn, once in ${every}` : n > 256 ? 'always whole: more than 256 blocks' : 'always whole: large, not of leaves, or at rest'
      const to = (fates[why.split(',')[0]] ??= {}); to.shows = (to.shows ?? 0) + shows[s]; for (const k in fatesOf[s]) to[k] = (to[k] ?? 0) + fatesOf[s][k]
      const its = (whys.get(of[s]) ?? whys.set(of[s], {}).get(of[s])); its.shows = (its.shows ?? 0) + shows[s]; for (const k in fatesOf[s]) its[k] = (its[k] ?? 0) + fatesOf[s][k]
      add(sum, why, s); add((groups[of[s]] ??= make()), why, s); add(sum, '  ' + why.split(',')[0].split(':').join('') + ' | ' + some_, s)
    }
    const large = Object.entries(groups).map(([g, w]) => [+g, Object.values(w).reduce((n, x) => n + x.blocks, 0), w, whys.get(+g)]).sort((a, b) => b[1] - a[1]).slice(0, 12)
    return { sum, fates, small, step, kinds: kinds2, table, groups: large, blocks: end, looks: begins.length, refused: window.refused }
  }
  /** What comes before the bare step, one by one: what each draws, by its ways, and what the picture costs without it and with it alone. */
  window.befores = async () => {
    const f = frame, n = f.names, out = { names: n, bare: f.bare, sum: {}, draws: {} }
    const put = async (name, how, what) => { const [ms] = await time(how, what); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    for (const p of f.passes) if (p.i < f.bare && p.kind === 'D') {
      const by = await drawn(p.i), at = flat(p.steps).filter(([m]) => m === 'setScissorRect').map(([, a]) => a.join()), texts = {}
      for (const [m, a] of flat(p.steps)) if (m === 'setPipeline') { const w = pipes.get(a[0]); texts[w.id] ??= [w.d.label ?? '', (codes.get(w.d.vertex.module) ?? '').length, w.d.fragment ? (codes.get(w.d.fragment.module) ?? '').length : 0, /discard/.test(codes.get(w.d.fragment?.module) ?? '') ? 'leaves dots out' : ''].join(' ') }
      for (const id in by) by[id].text = texts[id]
      out.draws[p.i + ' ' + n[p.i]] = { at: [...new Set(at)], by }
    }
    for (let round = 0; round < (window.rounds ?? 3); round++) {
      await put('whole', plain); await put('whole, nothing before the bare step', (p) => (p.i < f.bare ? false : {}))
      for (const p of f.passes) if (p.i < f.bare) { await put(`without ${p.i} ${n[p.i]}`, (q) => (q.i === p.i ? false : {})); await put(`only ${p.i} ${n[p.i]}`, plain, { alone: p.i }) }
    }
    return out
  }
  /**
   * What each step round the main picture costs: the whole without it, the step alone, and all steps up to it.
   * What a step writes stays from the picture that was kept, so leaving one out changes nothing for the others.
   */
  window.around = async () => {
    const again = JSON.parse(await window.again()); if (Math.abs(again[1] / again[0] - 1) > 0.02) return { again, wrong: 'drawn again it draws another number of triangles' }
    kinds.clear(); const f = frame, n = f.names, out = { names: n, main: f.main, bare: f.bare, again, sum: {} }
    const put = async (name, how, what, many) => { const [ms] = await time(how, what, many); (out.sum[name] ??= []).push(+ms.toFixed(3)); if (window.tells) console.warn(name, ms) }
    // Before the last boxes of the eye come the mirrors with all that is chosen for them.
    const starts = n.findLastIndex((x, i) => i < f.main && /pieces: (boxes|measure)$/.test(x))
    const groups = {}, into = (g, i) => (groups[g] ??= new Set()).add(i)
    n.forEach((x, i) => {
      if (i === f.main) return into('main picture', i)
      if (i < f.main) {
        const own = i >= Math.min(starts, n.findIndex((y) => /^shows/.test(y)))
        if (!own) return into('mirrors, shade and the first choosing', i)
        if (/bare/.test(x)) return into('bare', i)
        return into(/^pieces/.test(x) ? 'choosing pieces' : /^shows/.test(x) ? 'lists of what shows' : 'other before', i)
      }
      const [size] = x.split(' '), last = n.at(-1).split(' ')[0]
      into(size === last ? 'full size: ' + x : / rg11b10ufloat$/.test(x) ? 'glow' : 'small steps after', i)
    })
    out.groups = Object.fromEntries(Object.entries(groups).map(([g, s]) => [g, [...s].map((i) => n[i])]))
    for (let round = 0; round < (window.rounds ?? 3); round++) {
      await put('whole', plain)
      await put('all steps, nothing in them', () => ({ empty: true }))
      for (const [g, set] of Object.entries(groups)) {
        await put('whole without: ' + g, (p) => (set.has(p.i) ? false : {}))
        await put('nothing but: ' + g, (p) => (set.has(p.i) ? {} : false))
      }
      await put('whole, once more', plain)
      for (const p of f.passes) if (p.i > f.main || (p.kind !== 'C' && p.i !== f.main)) await put('alone: ' + p.i + ' ' + n[p.i], () => ({}), { alone: p.i })
    }
    return out
  }
  window.measure = async (say, short) => {
    kinds.clear(); const f = frame, out = { names: f.names, main: f.main, bare: f.bare, mirror: f.mirror, sum: {} }
    const put = async (name, how, what, many) => { const [ms, page] = await time(how, what, many); (out.sum[name] ??= []).push(+ms.toFixed(3)); out.page = +page.toFixed(2); return ms }
    out.main_ = await drawn(f.main); out.bare_ = await drawn(f.bare)
    const flatOnes = await other('flat'), handed = await other('handed')
    out.refused = window.refused?.slice(0, 5)
    const only = (i, h) => (p) => (p.i === i ? h : {})
    const texts = {}; for (const [m, a] of flat(f.passes[f.main].steps)) if (m === 'setPipeline') { const w = pipes.get(a[0]); if (w && !texts[w.id]) { const c = codes.get(w.d.fragment?.module) ?? ''; texts[w.id] = [w.d.label ?? '', c.length, (codes.get(w.d.vertex.module) ?? '').length, [...c.matchAll(/\nfn (\w+?)_?vf?\w*\(/g)].map((x) => x[1]).filter((n, i, l) => l.indexOf(n) === i).slice(0, 60).join(' '), (c.match(/@location/g) ?? []).length] } }
    out.texts = texts
    out.dear = await window.dear().catch((e) => String(e.stack ?? e))
    const cuts = f.passes.filter((p, i) => i && (p.kind !== f.passes[i - 1].kind || p.kind === 'C' || flat(p.steps).length > 40 || / x4/.test(f.names[i]) || / x4/.test(f.names[i - 1])) && !/ m\d/.test(f.names[i])).map((p) => p.i)
    for (let round = 0; round < (short ? 1 : 2); round++) {
      await put('whole', plain)
      await put('whole, one at a time', plain, {}, 1)
      await put('all steps, nothing in them', () => ({ empty: true }))
      // Computing steps that follow each other without a copy between them, as one step.
      await put('whole, computing joined', plain, { joined: true })
      // The river's mirror and what is chosen for it: all before the last boxes, if there is one.
      const end = f.names.lastIndexOf('pieces: boxes'), wet = f.names.findIndex((n) => /^1024x384/.test(n))
      if (wet >= 0 && end > wet) await put('whole, without the mirror', (p) => (p.i < end ? false : {}))
      // The soft glow: the picture made smaller, again and again.
      await put('whole, without the glow', (p) => (p.i > f.main + 1 && p.kind === 'D' && / rg11b10ufloat$/.test(f.names[p.i]) && !f.names[p.i].startsWith(f.names[f.names.length - 2].split(' ')[0]) ? false : {}))
      await put('whole, once more', plain)
      await put('main: one colour', only(f.main, { pipe: (p) => flatOnes.get(p) }))
      await put('main: numbers handed on, one colour', only(f.main, { pipe: (p) => handed.get(p) }))
      await put('main: eight rows', only(f.main, { strip: true }))
      await put('main: left out', only(f.main, false))
      await put('main: a quarter of the dots each way', only(f.main, { quarter: true }))
      if (!short) for (const c of cuts) await put('up to ' + c + ' ' + f.names[c], plain, { before: c }, 16)
      for (const [n, h] of Object.entries({ whole: {}, bundlesless: { less: new Set() }, 'eight rows': { strip: true }, 'one colour': { pipe: (p) => flatOnes.get(p) }, handed: { pipe: (p) => handed.get(p) }, 'one colour, eight rows': { pipe: (p) => flatOnes.get(p), strip: true }, 'handed, eight rows': { pipe: (p) => handed.get(p), strip: true }, 'quarter': { quarter: true }, 'one colour, quarter': { pipe: (p) => flatOnes.get(p), quarter: true }, nothing: { empty: true } })) await put('main alone: ' + n, () => h, { alone: f.main })
      for (const [n, h] of Object.entries({ whole: {}, 'eight rows': { strip: true }, quarter: { quarter: true }, nothing: { empty: true } })) await put('bare alone: ' + n, () => h, { alone: f.bare })
      say?.(round)
    }
    if (window.parts) for (let round = 0; round < 2; round++) for (const kind of ['', ...Object.keys(partsLess), 'flat']) { const made = kind ? await other(kind) : undefined; await put('main without: ' + (kind || 'nothing'), () => (made ? { pipe: (p) => made.get(p) } : {}), { alone: f.main }) }
    out.refused = window.refused
    if (short) return out
    const all = await time(() => ({ less: new Set() }), { alone: f.main }), ids = Object.keys(out.main_).map(Number)
    out.less = {}; for (const id of ids) out.less[id] = +(all[0] - (await time(() => ({ less: new Set([id]) }), { alone: f.main }, 16))[0]).toFixed(3)
    out.only = {}; for (const id of ids) out.only[id] = +(await time(() => ({ only: new Set([id]) }), { alone: f.main }, 16))[0].toFixed(3)
    return out
  }
})()
