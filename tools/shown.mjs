// Finds out which ways of drawing put anything on a picture, for the list of those that the door
// needn't wait for (door.mjs). Only a real card knows what hides what, so tools/makeFirst.mjs has a
// Mac count while it opens the fair.

/** What a way of drawing is made of, told alike by a file of shaders and by the page. */
export function keyOf({ vertex, fragment, layout, label, ...way }, codeOf) {
  const sorted = (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v
  const part = (one) => {
    if (!one) return
    const { module, ...rest } = one
    return [codeOf(module), rest]
  }
  const text = JSON.stringify([way, part(vertex), part(fragment)], sorted)
  let a = 0x811c9dc5,
    b = 0x1b873593
  for (let i = 0; i < text.length; i++) {
    const n = text.charCodeAt(i)
    a = Math.imul(a ^ n, 0x01000193)
    b = Math.imul((b << 13) | (b >>> 19), 0xcc9e2d51) ^ n
  }
  return [a, b, text.length].map((n) => (n >>> 0).toString(36)).join('-')
}

/**
 * So many dots of a picture are few: a spot of ten by ten, four to a dot of the screen, among six
 * million. Whoever paints no more than that at the gate may come while the door still fades.
 */
export const few = 400

/**
 * Runs in the page before all else. The card is asked for every draw how many dots passed, and
 * what a list of draws holds is drawn one by one for that. `window.shown.told()` ends once all
 * answers are there and gives the keys of all that was drawn with, of those that showed, and of those
 * that never painted more than a `few` dots of one picture, with how many.
 */
export function watching(keyOf, few) {
  const codes = new WeakMap(),
    ways = new WeakMap(),
    lists = new WeakMap(),
    devices = new WeakMap()
  const drawn = new Set(),
    showed = new Set(),
    answers = new Set(),
    // How many dots at most in one picture, until they are more than a few.
    dotsOf = new Map()
  const many = (way) => showed.has(way) && !(dotsOf.get(way) <= few)
  // A set has no room for more. What finds none counts as if it showed.
  const most = 4096
  const loosely = /^diagnostic\([^\n]*\n/
  const wrap = (of, name, make) => {
    const was = of.prototype[name]
    of.prototype[name] = make(was)
  }
  const told = (pipeline, what) => {
    ways.set(
      pipeline,
      keyOf(what, (module) => codes.get(module)),
    )
    return pipeline
  }
  wrap(
    GPUDevice,
    'createShaderModule',
    (was) =>
      function (what) {
        const made = was.call(this, what)
        codes.set(made, what.code.replace(loosely, ''))
        return made
      },
  )
  wrap(
    GPUDevice,
    'createRenderPipeline',
    (was) =>
      function (what) {
        return told(was.call(this, what), what)
      },
  )
  wrap(
    GPUDevice,
    'createRenderPipelineAsync',
    (was) =>
      async function (what) {
        return told(await was.call(this, what), what)
      },
  )
  wrap(
    GPUDevice,
    'createCommandEncoder',
    (was) =>
      function (...what) {
        const made = was.apply(this, what)
        devices.set(made, this)
        return made
      },
  )
  // The page asks how many dots passed as well. Its sets get room for what is counted here.
  const own = new WeakMap()
  wrap(
    GPUDevice,
    'createQuerySet',
    (was) =>
      function (what) {
        if (what.type !== 'occlusion') return was.call(this, what)
        const made = was.call(this, { ...what, count: most })
        own.set(made, what.count)
        return made
      },
  )
  // A list of draws keeps what it was told, so that it can be told again draw by draw.
  const calls = [
    'setPipeline',
    'setBindGroup',
    'setVertexBuffer',
    'setIndexBuffer',
    'draw',
    'drawIndexed',
    'drawIndirect',
    'drawIndexedIndirect',
  ]
  for (const name of calls)
    wrap(
      GPURenderBundleEncoder,
      name,
      (was) =>
        function (...what) {
          if (!lists.has(this)) lists.set(this, [])
          // Offsets may lie in a list that is written anew for the next call.
          lists.get(this).push([name, what.map((v) => (ArrayBuffer.isView(v) ? v.slice() : v))])
          return was.apply(this, what)
        },
    )
  wrap(
    GPURenderBundleEncoder,
    'finish',
    (was) =>
      function (...what) {
        const made = was.apply(this, what)
        lists.set(made, lists.get(this) ?? [])
        return made
      },
  )
  const sets = []
  const passes = new WeakMap()
  wrap(
    GPUCommandEncoder,
    'beginRenderPass',
    (was) =>
      function (what) {
        const device = devices.get(this)
        let set = what.occlusionQuerySet,
          spare
        if (!set)
          set = spare =
            sets.pop() ??
            GPUDevice.prototype.createQuerySet.call(device, { type: 'occlusion', count: 0 })
        const pass = was.call(this, { ...what, occlusionQuerySet: set })
        const from = own.get(set)
        passes.set(pass, {
          encoder: this,
          device,
          set,
          spare,
          from,
          next: from,
          asked: [],
          way: undefined,
        })
        return pass
      },
  )
  const begin = GPURenderPassEncoder.prototype.beginOcclusionQuery,
    end = GPURenderPassEncoder.prototype.endOcclusionQuery
  wrap(
    GPURenderPassEncoder,
    'beginOcclusionQuery',
    () =>
      function (n) {
        passes.get(this).theirs = true
        begin.call(this, n)
      },
  )
  wrap(
    GPURenderPassEncoder,
    'endOcclusionQuery',
    () =>
      function () {
        passes.get(this).theirs = false
        end.call(this)
      },
  )
  wrap(
    GPURenderPassEncoder,
    'setPipeline',
    (was) =>
      function (pipeline) {
        passes.get(this).way = ways.get(pipeline)
        was.call(this, pipeline)
      },
  )
  for (const name of calls.filter((name) => name.startsWith('draw')))
    wrap(
      GPURenderPassEncoder,
      name,
      (was) =>
        function (...what) {
          const pass = passes.get(this)
          const { way } = pass
          drawn.add(way)
          if (many(way)) return was.apply(this, what)
          if (pass.theirs || pass.next === most) {
            showed.add(way)
            dotsOf.set(way, Infinity)
            return was.apply(this, what)
          }
          pass.asked.push(way)
          begin.call(this, pass.next++)
          was.apply(this, what)
          end.call(this)
        },
    )
  wrap(
    GPURenderPassEncoder,
    'executeBundles',
    () =>
      function (bundles) {
        for (const bundle of bundles) for (const [name, what] of lists.get(bundle)) this[name](...what)
      },
  )
  const waiting = []
  wrap(
    GPURenderPassEncoder,
    'end',
    (was) =>
      function () {
        was.call(this)
        const { encoder, device, set, spare, from, asked } = passes.get(this)
        if (spare) sets.push(spare)
        if (!asked.length) return
        const size = 8 * asked.length
        const made = device.createBuffer({
          size,
          usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
        })
        const read = device.createBuffer({
          size,
          usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
        })
        encoder.resolveQuerySet(set, from, asked.length, made, 0)
        encoder.copyBufferToBuffer(made, 0, read, 0, size)
        waiting.push({ made, read, asked })
      },
  )
  wrap(
    GPUQueue,
    'submit',
    (was) =>
      function (...what) {
        was.apply(this, what)
        const here = new Map()
        for (const { made, read, asked } of waiting.splice(0)) {
          const answer = read.mapAsync(GPUMapMode.READ).then(() => {
            new BigUint64Array(read.getMappedRange()).forEach((dots, i) => {
              if (!dots) return
              const way = asked[i],
                sum = (here.get(way) ?? 0) + Number(dots)
              here.set(way, sum)
              showed.add(way)
              dotsOf.set(way, Math.max(sum, dotsOf.get(way) ?? 0))
            })
            read.destroy()
            made.destroy()
            answers.delete(answer)
          })
          answers.add(answer)
        }
      },
  )
  window.shown = {
    async told() {
      while (answers.size) await Promise.all(answers)
      const fewDots = [...dotsOf].filter(([, dots]) => dots <= few)
      return { drawn: [...drawn], showed: [...showed], few: Object.fromEntries(fewDots) }
    },
    /** From here on it counts anew. */
    async anew() {
      while (answers.size) await Promise.all(answers)
      showed.clear()
      dotsOf.clear()
    },
  }
}
/** The script for the page (`before` in visit.mjs). */
export const watcher = () => `(${watching})(${keyOf}, ${few});`
