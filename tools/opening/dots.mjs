// How many dots does each program paint while one stands at the open door? For the live fair, on a Mac:
//   node dots.mjs --url=https://... [--out=dots.json]
// Every draw is asked how many dots passed. The door is told by the mark 'other ways to draw made'. About a minute.
// Taken from tools/shown.mjs, which only tells whether any did.
import { existsSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = await import('playwright').catch(() => createRequire('/opt/')('playwright'))
const option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
/** What a way of drawing is made of, told alike by a file of shaders and by the page. */
function keyOf({ vertex, fragment, layout, label, ...way }, codeOf) {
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
 * Runs in the page before all else. The card is asked for every draw how many dots passed, and
 * what a list of draws holds is drawn one by one for that. `window.shown.told()` ends once all
 * answers are there and gives the keys of all that was drawn with, and of those that showed.
 */
function watching(keyOf) {
  const codes = new WeakMap(),
    ways = new WeakMap(),
    lists = new WeakMap(),
    devices = new WeakMap()
  const drawn = new Set(),
    showed = new Set(),
    unsure = new Set(),
    most_ = new Map(),
    about = new Map(),
    answers = new Set()
  // A set has no room for more. What finds none counts as if it showed.
  const most = 4096
  const loosely = /^diagnostic\([^\n]*\n/
  const wrap = (of, name, make) => {
    const was = of.prototype[name]
    of.prototype[name] = make(was)
  }
  const told = (pipeline, what) => {
    const key = keyOf(what, (module) => codes.get(module))
    ways.set(pipeline, key)
    const f = what.fragment && codes.get(what.fragment.module)
    // Names of pictures and lists tell which surface it is.
    const reads = f ? [...f.matchAll(/^var(?:<[^>]*>)? (\w+)/gm)].map((m) => m[1]) : []
    about.set(key, { label: what.label, vertex: codes.get(what.vertex.module).length, fragment: f?.length ?? 0, samples: what.multisample?.count ?? 1, to: (what.fragment?.targets ?? []).map((t) => t?.format).join(), joined: codes.get(what.vertex.module).includes('joinedShift'), reads: reads.slice(0, 60) })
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
          if (pass.theirs || pass.next === most) {
            unsure.add(way)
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
        for (const { made, read, asked } of waiting.splice(0)) {
          const answer = read.mapAsync(GPUMapMode.READ).then(() => {
            const sum = new Map()
            new BigUint64Array(read.getMappedRange()).forEach((dots, i) => sum.set(asked[i], (sum.get(asked[i]) ?? 0) + Number(dots)))
            for (const [way, dots] of sum) {
              if (dots) showed.add(way)
              if (dots > (most_.get(way) ?? 0)) most_.set(way, dots)
            }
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
      return { ways: [...drawn].map((key) => ({ key, ...about.get(key), dots: most_.get(key) ?? 0, unsure: unsure.has(key) })) }
    },
    /** From here on it counts anew. */
    async anew() {
      while (answers.size) await Promise.all(answers)
      showed.clear()
      most_.clear()
      unsure.clear()
      drawn.clear()
    },
  }
}
/** The script for the page (`before` in visit.mjs). */
const watcher = () => `(${watching})(${keyOf});`

const local = '/opt/pw-browsers/chromium', soft = process.argv.includes('--soft')
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', ...(soft ? ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--ignore-gpu-blocklist'])],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(240000)
page.on('pageerror', (e) => console.error(e.message.slice(0, 300)))
await page.addInitScript(() => {
  const none = () => {}
  window.marks = []
  window.renderProbe = { begin: none, end: none, frame: none, present: none, asVisited: true, mark: (name) => window.marks.push([Math.round(performance.now()), name]) }
})
await page.addInitScript({ content: watcher() })
await page.goto(option('url'))
await page.waitForFunction(() => window.marks.some(([, name]) => name.startsWith('other ways to draw made')) || window.done, null, { polling: 200 })
await page.evaluate(() => window.shown.anew())
await page.waitForTimeout(4000)
const { ways } = await page.evaluate(() => window.shown.told())
await browser.close()
ways.sort((a, b) => a.dots - b.dots)
writeFileSync(option('out', 'dots.json'), JSON.stringify(ways))
const paints = ways.filter(({ to, fragment }) => /rg11b10/.test(to) && fragment > 30000)
console.log(`${ways.length} programs drawn with, ${paints.length} of them paint, ${ways.filter((w) => w.unsure).length} not sure`)
for (const most of [0, 10, 30, 100, 300, 1000, 3000, 10000, 100000]) console.log(`at most ${most} dots: ${paints.filter((w) => !w.unsure && w.dots <= most).length} that paint, ${ways.filter((w) => !w.unsure && w.dots <= most).length} in all`)
