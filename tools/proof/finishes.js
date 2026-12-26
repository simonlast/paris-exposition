// Runs in the page before its own scripts: leaves single finishes out of the lit picture, so that
// a test can tell what each of them costs the card. The rest of the picture is drawn as always.
// The lit picture is the one of this format with several points a dot.
export function installFinishes(format = 'rg11b10ufloat') {
  if (!window.GPUDevice) return
  const texts = new WeakMap(),
    programs = new WeakMap(),
    calls = new WeakMap(),
    views = new WeakSet(),
    passes = new WeakSet(),
    now = new WeakMap()
  let count = 0,
    watching = false,
    without
  const seen = new Map()
  const card = GPUDevice.prototype
  const { createShaderModule, createRenderBundleEncoder } = card
  card.createShaderModule = function (how) {
    const module = createShaderModule.call(this, how)
    texts.set(module, how.code)
    return module
  }
  const note = (pipeline, how) => {
    const names = new Set()
    for (const { module } of [how.vertex, how.fragment].filter(Boolean))
      for (const [, name] of (texts.get(module) ?? '').matchAll(/\bfn ([a-zA-Z]\w*?)(?:_u\w*)?\s*\(/g))
        names.add(name)
    programs.set(pipeline, { id: count++, names: [...names] })
    return pipeline
  }
  for (const kind of ['createRenderPipeline', 'createRenderPipelineAsync']) {
    const make = card[kind]
    card[kind] = function (how) {
      const made = make.call(this, how)
      return kind.endsWith('Async') ? made.then((p) => note(p, how)) : note(made, how)
    }
  }
  // A bundle can't be looked into, so what it holds is written down while it is made.
  const kinds = ['setPipeline', 'setBindGroup', 'setVertexBuffer', 'setIndexBuffer']
  const draws = ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect']
  card.createRenderBundleEncoder = function (how) {
    const encoder = createRenderBundleEncoder.call(this, how)
    calls.set(encoder, [])
    return encoder
  }
  const bundle = GPURenderBundleEncoder.prototype
  for (const kind of [...kinds, ...draws]) {
    const call = bundle[kind]
    bundle[kind] = function (...a) {
      const kept = a.map((x) => (ArrayBuffer.isView(x) || Array.isArray(x) ? x.slice() : x))
      calls.get(this)?.push([kind, kept])
      return call.apply(this, a)
    }
  }
  const finish = bundle.finish
  bundle.finish = function (...a) {
    const made = finish.apply(this, a)
    calls.set(made, calls.get(this))
    return made
  }
  const look = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (how) {
    const view = look.call(this, how)
    if (this.sampleCount > 1 && this.format === format) views.add(view)
    return view
  }
  const begin = GPUCommandEncoder.prototype.beginRenderPass
  GPUCommandEncoder.prototype.beginRenderPass = function (how) {
    const pass = begin.call(this, how)
    if ([...how.colorAttachments].some((c) => c && views.has(c.view))) passes.add(pass)
    return pass
  }
  const lit = GPURenderPassEncoder.prototype
  for (const kind of ['setPipeline', ...draws]) {
    const call = lit[kind]
    lit[kind] = function (...a) {
      if (watching && passes.has(this)) {
        if (kind === 'setPipeline') now.set(this, programs.get(a[0]))
        else {
          const program = now.get(this)
          if (program) seen.set(program.id, program)
          if (without?.(program?.id)) return
        }
      }
      return call.apply(this, a)
    }
  }
  const run = lit.executeBundles
  lit.executeBundles = function (list) {
    if (!watching || !passes.has(this)) return run.call(this, list)
    for (const one of list) for (const [kind, a] of calls.get(one)) this[kind](...a)
  }

  const middle = (list) => list.toSorted((a, b) => a - b)[list.length >> 1] ?? 0
  /** What the card saves without each finish, in ms, the largest first. `next` draws a picture. */
  window.proofFinishes = async (next, pairs = 6) => {
    watching = true
    const time = async (leave) => {
      without = leave
      const all = (await window.proofPasses(next)) ?? []
      return all.reduce((sum, { own }) => sum + own, 0)
    }
    // One with and one without by turns, as a card gets slower and faster by itself.
    const compare = async (leave) => {
      const less = []
      for (let i = 0; i < pairs; i++) {
        const whole = await time()
        less.push(whole - (await time(leave)))
      }
      return middle(less)
    }
    for (let i = 0; i < 4; i++) await time()
    const found = [...seen.values()]
    const often = new Map()
    for (const { names } of found) for (const n of names) often.set(n, (often.get(n) ?? 0) + 1)
    const card = middle(await Promise.all([await time(), await time(), await time()]))
    const all = await compare(() => true)
    const list = []
    for (const { id, names } of found) {
      // The names that fewest others share tell what it is.
      const own = names.toSorted((a, b) => often.get(a) - often.get(b)).slice(0, 5)
      list.push({ id, own, ms: await compare((one) => one === id) })
    }
    watching = false
    without = undefined
    return { card, all, list: list.sort((a, b) => b.ms - a.ms) }
  }
}
