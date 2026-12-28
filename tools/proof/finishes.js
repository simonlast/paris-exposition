// Runs in the page before its own scripts: leaves single finishes out of the lit picture, so that
// a test can tell what each of them costs the card. The rest of the picture is drawn as always.
// The lit picture is the one of this format with several points a dot. What is left out of the bare
// pass (`shows: bare`), which finds the triangle of each dot, is told in a list of its own.
// It also tells what the draws cost that turn out to draw nothing, and all that is seen through.
// `proofPrice` asks what a finish costs however few dots it lays: it draws the lit picture in a
// strip only, or lays each draw, or the whole list, once more in that strip.
export function installFinishes(format = 'rg11b10ufloat') {
  if (!window.GPUDevice) return
  const texts = new WeakMap(),
    programs = new WeakMap(),
    calls = new WeakMap(),
    // With the size of their picture.
    views = new WeakMap(),
    passes = new WeakMap(),
    now = new WeakMap()
  let count = 0,
    watching = false,
    without,
    price
  const seen = { lit: new Map(), bare: new Map() }
  // Where the card reads how much to draw: for each pass the buffers, and the places in them.
  let places
  const nothing = { lit: new Map(), bare: new Map() }
  const isNothing = (kind, [buffer, at]) => !!nothing[kind].get(buffer)?.has(at)
  let device
  const card = GPUDevice.prototype
  const { createBuffer } = card
  card.createBuffer = function (how) {
    device = this
    const { INDIRECT, COPY_SRC } = GPUBufferUsage
    return createBuffer.call(this, how.usage & INDIRECT ? { ...how, usage: how.usage | COPY_SRC } : how)
  }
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
    const clear = [...(how.fragment?.targets ?? [])].some((one) => one?.blend)
    programs.set(pipeline, { id: count++, names: [...names], clear })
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
    if (this.sampleCount > 1 && this.format === format) views.set(view, [this.width, this.height])
    return view
  }
  const begin = GPUCommandEncoder.prototype.beginRenderPass
  GPUCommandEncoder.prototype.beginRenderPass = function (how) {
    const pass = begin.call(this, how)
    const lit = [...how.colorAttachments].find((c) => c && views.has(c.view))
    if (how.label === 'shows: bare') passes.set(pass, 'bare')
    else if (lit) {
      passes.set(pass, 'lit')
      if (price) strips.set(pass, stripOf(views.get(lit.view)))
    }
    return pass
  }
  const lit = GPURenderPassEncoder.prototype
  // For `proofPrice`: eight rows in the middle of the picture, what may be drawn in outside of them,
  // and all that was asked of the pass so far.
  const strips = new WeakMap()
  const stripOf = ([wide, high]) => ({
    strip: [0, high >> 1, wide, Math.min(8, high >> 1)],
    whole: [0, 0, wide, high],
    asked: [],
  })
  const { setScissorRect, end } = lit
  lit.setScissorRect = function (...a) {
    const strip = strips.get(this)
    if (strip) strip.whole = a
    return setScissorRect.apply(this, strip && price.strip ? strip.strip : a)
  }
  lit.end = function () {
    const strip = strips.get(this)
    if (strip && price.again) {
      strips.delete(this)
      setScissorRect.apply(this, strip.strip)
      for (const [call, a] of strip.asked) call.apply(this, a)
    }
    return end.call(this)
  }
  for (const kind of ['setBindGroup', 'setVertexBuffer', 'setIndexBuffer']) {
    const call = lit[kind]
    lit[kind] = function (...a) {
      if (strips.has(this) && price.again)
        strips
          .get(this)
          .asked.push([call, a.map((x) => (ArrayBuffer.isView(x) || Array.isArray(x) ? x.slice() : x))])
      return call.apply(this, a)
    }
  }
  for (const kind of ['setPipeline', ...draws]) {
    const call = lit[kind]
    lit[kind] = function (...a) {
      if (watching && passes.has(this)) {
        if (kind === 'setPipeline') now.set(this, programs.get(a[0]))
        else {
          const program = now.get(this)
          const kind = passes.get(this)
          if (program) seen[kind].set(program.id, program)
          if (a[0] instanceof GPUBuffer) places?.[kind].push(a)
          if (without?.(kind, program, a)) return
        }
        const strip = strips.get(this)
        if (strip) {
          if (price.strip && kind !== 'setPipeline') setScissorRect.apply(this, strip.strip)
          if (price.again) strip.asked.push([call, a])
          if (price.twice && kind !== 'setPipeline') {
            call.apply(this, a)
            setScissorRect.apply(this, strip.strip)
            call.apply(this, a)
            return setScissorRect.apply(this, strip.whole)
          }
        }
      }
      return call.apply(this, a)
    }
  }
  const run = lit.executeBundles
  lit.executeBundles = function (list) {
    if (!watching || !passes.has(this)) return run.call(this, list)
    const into = passes.get(this)
    for (const one of list) {
      // What a draw needs is only set for those that are made.
      const waits = new Map()
      let program
      for (const [kind, a] of calls.get(one)) {
        if (kind === 'setPipeline') program = programs.get(a[0])
        if (!draws.includes(kind)) {
          waits.set(kind + (kind === 'setBindGroup' || kind === 'setVertexBuffer' ? a[0] : ''), [
            kind,
            a,
          ])
          continue
        }
        if (without?.(into, program, a)) continue
        for (const [kind, a] of waits.values()) this[kind](...a)
        waits.clear()
        this[kind](...a)
      }
    }
  }

  /** Finds out which draws of the next picture draw nothing. Tells how many there are, and of how many. */
  async function findNothing(next) {
    places = { lit: [], bare: [] }
    await next()
    const found = places
    places = undefined
    const told = {}
    const read = new Map()
    for (const kind of ['lit', 'bare']) {
      nothing[kind].clear()
      told[kind] = { draws: found[kind].length, empty: 0 }
      for (const [buffer, at] of found[kind]) {
        if (!read.has(buffer)) {
          const { MAP_READ, COPY_DST } = GPUBufferUsage
          const copy = createBuffer.call(device, { size: buffer.size, usage: MAP_READ | COPY_DST })
          const encoder = device.createCommandEncoder()
          encoder.copyBufferToBuffer(buffer, 0, copy, 0, buffer.size)
          device.queue.submit([encoder.finish()])
          await copy.mapAsync(GPUMapMode.READ)
          read.set(buffer, new Uint32Array(copy.getMappedRange().slice(0)))
          copy.destroy()
        }
        const [many, copies] = read.get(buffer).subarray(at / 4)
        if (many && copies) continue
        told[kind].empty++
        if (!nothing[kind].has(buffer)) nothing[kind].set(buffer, new Set())
        nothing[kind].get(buffer).add(at)
      }
    }
    return told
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
        less.push(whole[kind] - (await time((of, ...what) => of === kind && leave(...what)))[kind])
      }
      return middle(less)
    }
    const first = []
    for (let i = 0; i < 24; i++) first.push(await time())
    usual = middle(first.map(({ pace }) => pace))
    const now = []
    for (let i = 0; i < 9; i++) now.push(await time())
    const told = { pace: usual, card: middle(now.map(({ card }) => card)) }
    const empties = await findNothing(next)
    for (const kind of ['lit', 'bare']) {
      const found = [...seen[kind].values()]
      const often = new Map()
      for (const { names } of found) for (const n of names) often.set(n, (often.get(n) ?? 0) + 1)
      const list = []
      for (const { id, names } of found) {
        // The names that fewest others share tell what it is.
        const own = names.toSorted((a, b) => often.get(a) - often.get(b)).slice(0, 5)
        list.push({ id, own, ms: await compare(kind, (one) => one?.id === id) })
      }
      told[kind] = {
        ms: middle(now.map((one) => one[kind])),
        all: await compare(kind, () => true),
        draws: empties[kind],
        empty: await compare(kind, (_, where) => isNothing(kind, where)),
        clear: await compare(kind, (one) => !!one?.clear),
        list: list.sort((a, b) => b.ms - a.ms),
      }
    }
    watching = false
    without = undefined
    return told
  }

  /**
   * What the lit picture takes, in ms, when all is drawn, when only a strip of eight rows is, when
   * each draw is laid once more in that strip right after itself, and when the whole list is, after
   * it all. If the second costs little and the last much, it is the change of programs that costs.
   */
  window.proofPrice = async (next, rounds = 16) => {
    watching = true
    const ways = {
      'as it is': {},
      'a strip only': { strip: true },
      'each draw again in the strip': { twice: true },
      'the whole list again in the strip': { again: true },
    }
    const times = Object.keys(ways).map(() => [])
    for (let i = 0; i < rounds + 4; i++)
      for (const [k, way] of Object.values(ways).entries()) {
        price = way
        const all = (await window.proofPasses(next)) ?? []
        const sum = (which) => all.reduce((sum, p) => sum + (which(p.name) ? p.own : 0), 0)
        if (i >= 4)
          times[k].push([sum((name) => name.endsWith(format + ' ×4')), sum((name) => steady.test(name))])
      }
    price = {}
    const empties = await findNothing(next)
    watching = false
    price = undefined
    const usual = middle(times.flat().map(([, pace]) => pace))
    return {
      pace: usual,
      finishes: seen.lit.size,
      draws: empties.lit,
      ways: Object.keys(ways).map((name, k) => [
        name,
        middle(times[k].map(([ms, pace]) => (pace ? (ms * usual) / pace : ms))),
        middle(times[k].map(([ms]) => ms)),
      ]),
    }
  }
}
