// What our own code takes for each frame of the new core, by function, without a card:
//   node tools/proof/own.mjs cours,garden,esplanade,map
// Opens the whole fair with software WebGPU but leaves out every draw, so that only our
// own code and three's is left. The card's choice of pieces still runs. The first run cuts
// all shapes, about ten minutes. They are kept in .test/cutcache until the cutting changes.
// With MARQUETRY=1 before it, shapes come from the files of the site, which is quicker.
// Use it to compare two versions here. Times on the Mac mini are what counts.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { places } from './views.mjs'
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
// `--cuts=<mark>` takes shapes that an older cutter made, as only our own code counts here.
const older = process.argv.find((a) => a.startsWith('--cuts='))?.slice(7)
const tag =
  older ??
  createHash('md5')
    .update(readFileSync('src/marquetry/cut.ts'))
    .update(readFileSync('src/marquetry/shape.ts'))
    .update(readFileSync('src/marquetry/file.ts'))
    .digest('hex')
    .slice(0, 8)
mkdirSync('.test/cutcache', { recursive: true })
const t0 = Date.now(),
  say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a)
const list = process.argv[2].split(',')
const b = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--js-flags=--max-old-space-size=8000',
  ],
})
const s = await createServer({
  root: '.',
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
// By the server and not through the browser's own route, which keeps a copy of all of it.
s.middlewares.stack.unshift({
  route: '/cutcache',
  handle(ask, answer) {
    const f = '.test/cutcache/' + tag + '-' + ask.url.split('/').pop()
    if (ask.method === 'POST') {
      const parts = []
      ask.on('data', (part) => parts.push(part))
      ask.on('end', () => {
        writeFileSync(f, Buffer.concat(parts))
        answer.end('ok')
      })
    } else if (existsSync(f)) answer.end(readFileSync(f))
    else answer.writeHead(204).end()
  },
})
await s.listen()
const p = await b.newPage({ viewport: { width: 1440, height: 932 } })
p.setDefaultTimeout(1200000)
p.on('pageerror', (e) => say('PAGE', e.message))
p.on('crash', () => {
  say('CRASH')
  process.exit(1)
})
let n = 0
p.on('console', (m) => /error|info/.test(m.type()) && n++ < 80 && say(m.text().slice(0, 300)))
await p.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 })
  const f = () => {}
  // Software cannot show the canvas of a card.
  window.renderProbe = { begin: f, end: f, frame: f, present: f, unseen: true, room: 200 * 2 ** 20 }
  for (const P of [GPURenderPassEncoder, GPURenderBundleEncoder])
    for (const n of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect']) P.prototype[n] = f
  // Pictures stay empty, or the fair does not fit in 16 GB.
  GPUQueue.prototype.copyExternalImageToTexture = f
  const write = GPUQueue.prototype.writeTexture
  GPUQueue.prototype.writeTexture = function (to, data, ...more) {
    if (data.byteLength < 2 ** 20) return write.call(this, to, data, ...more)
  }
  const open = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...a) {
    const device = await open.apply(this, a)
    ;(window.kept ??= []).push(this, device)
    void device.lost.then((why) => console.error('LOST', why.reason, why.message))
    return device
  }
  // Nothing is drawn, so pictures that were cleared once stay clear.
  const begin = GPUCommandEncoder.prototype.beginRenderPass
  GPUCommandEncoder.prototype.beginRenderPass = function (to) {
    if (!window.cleared) return begin.call(this, to)
    const kept = (c) => c && { ...c, loadOp: 'load', resolveTarget: undefined }
    const depth = to.depthStencilAttachment
    return begin.call(this, {
      ...to,
      colorAttachments: [...to.colorAttachments].map(kept),
      depthStencilAttachment: depth && {
        ...depth,
        ...(depth.depthLoadOp && { depthLoadOp: 'load' }),
        ...(depth.stencilLoadOp && { stencilLoadOp: 'load' }),
      },
    })
  }
  // What the card chose stays as it is once it is known, as software takes seconds for it.
  for (const n of ['dispatchWorkgroups', 'dispatchWorkgroupsIndirect']) {
    const work = GPUComputePassEncoder.prototype[n]
    GPUComputePassEncoder.prototype[n] = function (...a) {
      if (!window.chosen) work.apply(this, a)
    }
  }
  const read = GPUBuffer.prototype.mapAsync
  GPUBuffer.prototype.mapAsync = function (...a) {
    return window.chosen ? new Promise(() => {}) : read.apply(this, a)
  }
  const sub = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (l) {
    window.queue = this
    window.subs = (window.subs ?? 0) + 1
    return sub.call(this, l)
  }
})
await p.route('**/own.html*', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
  }),
)
await p.goto(s.resolvedUrls.local[0] + 'own.html?gpu&core=new')
say('page')
await p.evaluate(async (files) => {
  const { cutters } = await import('/src/marquetry/shape.ts')
  const { cut } = cutters(true)
  window.hits = [0, 0]
  const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
  // All shapes are asked for at once. Few at a time, or the page runs out of memory.
  let busy = 0
  const line = []
  if (!files)
    renderProbe.cut = async (job) => {
      if (busy >= 2) await new Promise((r) => line.push(r))
      busy++
      try {
        return await one(job)
      } finally {
        busy--
        line.shift()?.()
      }
    }
  const one = async (job) => {
    const parts = [
      new TextEncoder().encode(
        JSON.stringify([
          job.from,
          job.count,
          job.scale,
          job.massed,
          job.layout,
          job.numbers.map((n) => [n.name, n.size, n.most, n.half]),
        ]),
      ),
    ]
    if (job.index)
      parts.push(
        bytes(
          job.index.subarray
            ? job.index.subarray(job.from, job.from + job.count)
            : Uint32Array.from(job.index).subarray(job.from, job.from + job.count),
        ),
      )
    for (const n of job.numbers)
      parts.push(bytes(ArrayBuffer.isView(n.array) ? n.array : Float32Array.from(n.array)))
    const all = new Uint8Array(await new Blob(parts).arrayBuffer())
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
    const r = await fetch('/cutcache/' + h)
    if (r.status === 200) {
      hits[0]++
      const b = await r.arrayBuffer()
      if (b.byteLength < 8) return
      const n = new Uint32Array(b, 0, 1)[0]
      return { head: new Uint32Array(b.slice(4, 4 + 4 * n)), body: new Uint8Array(b.slice(4 + 4 * n)) }
    }
    hits[1]++
    const c = await cut(job)
    await fetch('/cutcache/' + h, {
      method: 'POST',
      body: c
        ? new Blob([new Uint32Array([c.head.length]), c.head, c.body])
        : new Blob([new Uint8Array(4)]),
    })
    return c
  }
  const { world } = await import('/src/app/world.ts')
  window.draw = await world(document.querySelector('#view'))
}, process.env.MARQUETRY === '1')
say('world')
await p.evaluate(() => window.draw.settled())
say('cut', await p.evaluate(() => hits.join(' kept, ') + ' cut'))
const cdp = await p.context().newCDPSession(p)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
for (const name of list) {
  const v = places.find((v) => v.name === name).view
  say(
    name,
    await p.evaluate(async (v) => {
      let i = 0
      for (; i < 60; i++) {
        window.cleared = i > 2
        window.chosen = i > 4
        const a = performance.now()
        draw(v, i * 33)
        const b = performance.now()
        await queue.onSubmittedWorkDone()
        await new Promise((r) => setTimeout(r, 5))
        if (i % 10 < 2)
          console.info(`frame ${i}: ${(b - a) | 0} ms, card ${(performance.now() - b) | 0} ms`)
      }
      return i
    }, v),
  )
  for (const way of ['turning', 'walking', 'at rest']) {
    await cdp.send('Profiler.start')
    const ms = await p.evaluate(
      async ([v, way]) => {
        const t = []
        for (let i = 0; i < 60; i++) {
          const a = performance.now()
          const step =
            way === 'walking' ? { z: v.z + 0.04 * i } : way === 'turning' ? { yaw: v.yaw + 0.8 * i } : {}
          draw({ ...v, ...step }, 5000 + i * 33)
          t.push(performance.now() - a)
          await queue.onSubmittedWorkDone()
        }
        return t.sort((a, b) => a - b)[30]
      },
      [v, way],
    )
    const { profile } = await cdp.send('Profiler.stop')
    writeFileSync(`/tmp/own-${name}-${way}.json`, JSON.stringify(profile))
    const self = new Map(),
      node = new Map(profile.nodes.map((q) => [q.id, q])),
      up = new Map()
    for (const q of profile.nodes) for (const c of q.children ?? []) up.set(c, q.id)
    const key = (q) =>
        q.callFrame.functionName +
        ' ' +
        q.callFrame.url.split('/').pop().split('?')[0] +
        ':' +
        q.callFrame.lineNumber,
      all = new Map()
    profile.samples.forEach((id, i) => {
      const d = profile.timeDeltas[i]
      self.set(key(node.get(id)), (self.get(key(node.get(id))) ?? 0) + d)
      const seen = new Set()
      for (let x = id; x; x = up.get(x)) {
        const k = key(node.get(x))
        if (!seen.has(k)) {
          seen.add(k)
          all.set(k, (all.get(k) ?? 0) + d)
        }
      }
    })
    say(name, way, ms.toFixed(1) + ' ms a frame of own code')
    for (const [t, m] of [
      ['self', self],
      ['total', all],
    ]) {
      console.log(' ' + t)
      for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 28))
        console.log('  ', (v / 60000).toFixed(2), k)
    }
  }
}
await b.close()
await s.close()
process.exit(0)
