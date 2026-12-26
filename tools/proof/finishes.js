// Runs in the page before its own scripts: leaves single finishes out of the lit picture, so that
// a test can tell what each of them costs the card. The rest of the picture is drawn as always.
// The lit picture is the one of this format with several points a dot. What is left out of the bare
// pass (`shows: bare`), which finds the triangle of each dot, is told in a list of its own.
export function installFinishes(format = 'rg11b10ufloat') {
  if (!window.GPUDevice) return
  const texts = new WeakMap(),
    programs = new WeakMap(),
    calls = new WeakMap(),
    views = new WeakSet(),
    passes = new WeakMap(),
    now = new WeakMap()
  let count = 0,
    watching = false,
    without
  const seen = { lit: new Map(), bare: new Map() }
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
    if (how.label === 'shows: bare') passes.set(pass, 'bare')
    else if ([...how.colorAttachments].some((c) => c && views.has(c.view))) passes.set(pass, 'lit')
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
          const kind = passes.get(this)
          if (program) seen[kind].set(program.id, program)
          if (without?.(kind, program?.id)) return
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
  // A card changes its speed by itself. This pass does the same work in every picture, so how
  // long it takes tells how fast the card is right now.
  const steady = /^\d+×\d+ rgba16float$/
  /** What the card saves without each finish and each bare draw, in ms, the largest first. `next` draws. */
  window.proofFinishes = async (next, pairs = 6) => {
    watching = true
    let usual
    const time = async (leave) => {
      without = leave
      const all = (await window.proofPasses(next)) ?? []
      const sum = (which) => all.reduce((sum, p) => sum + (which(p.name) ? p.own : 0), 0)
      const pace = sum((name) => steady.test(name))
      const scale = pace && usual ? usual / pace : 1
      return {
        pace,
        card: scale * sum(() => true),
        lit: scale * sum((name) => name.endsWith(format + ' ×4')),
        bare: scale * sum((name) => name.endsWith('shows: bare')),
      }
    }
    // One with and one without by turns.
    const compare = async (kind, leave) => {
      const less = []
      for (let i = 0; i < pairs; i++) {
        const whole = await time()
        less.push(whole[kind] - (await time((of, id) => of === kind && leave(id)))[kind])
      }
      return middle(less)
    }
    const first = []
    for (let i = 0; i < 24; i++) first.push(await time())
    usual = middle(first.map(({ pace }) => pace))
    const now = []
    for (let i = 0; i < 9; i++) now.push(await time())
    const told = { pace: usual, card: middle(now.map(({ card }) => card)) }
    for (const kind of ['lit', 'bare']) {
      const found = [...seen[kind].values()]
      const often = new Map()
      for (const { names } of found) for (const n of names) often.set(n, (often.get(n) ?? 0) + 1)
      const list = []
      for (const { id, names } of found) {
        // The names that fewest others share tell what it is.
        const own = names.toSorted((a, b) => often.get(a) - often.get(b)).slice(0, 5)
        list.push({ id, own, ms: await compare(kind, (one) => one === id) })
      }
      told[kind] = {
        ms: middle(now.map((one) => one[kind])),
        all: await compare(kind, () => true),
        list: list.sort((a, b) => b.ms - a.ms),
      }
    }
    watching = false
    without = undefined
    return told
  }
}
