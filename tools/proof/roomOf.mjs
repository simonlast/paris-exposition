// What a Mac's graphics process holds for half a gigabyte made in each of the ways that the fair
// makes it, and what is left of it once it is destroyed. Two to three minutes, on a Mac, with
// nothing beside it, from the folder of the repository:
//   node tools/proof/roomOf.mjs [things|triangles [part of a name]]
// With `things` it makes many small things instead: ways to draw, groups, buffers, pictures.
// With `triangles` it holds next to nothing and draws: Apple's card keeps all the triangles of a
// pass, with what their corners hand on, in blocks of 128 KB until the pass is finished.
// Prints the footprint of the process in MB over that of an empty page, and its parts.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { createServer } from 'node:http'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const server = createServer(
  (_, a) => (a.setHeader('content-type', 'text/html'), a.end('<canvas></canvas>')),
).listen(5197)
const mac = process.platform === 'darwin'
const pause = (ms) => new Promise((done) => setTimeout(done, ms))
const things = [
  '60 long ways to draw',
  '400 short ways to draw',
  '10000 groups',
  '10000 buffers of 4 KB',
  '3000 pictures of 64 x 64',
  '20000 views',
  '300 kept lists of 100 draws',
]
const triangles = [
  '2 million triangles, place only',
  '8 million triangles, place only',
  '24 million triangles, place only',
  '8 million triangles, 16 numbers handed on',
  '8 million triangles, place only, in 8 passes',
  '8 million triangles, place only, outside the picture',
  '8 million triangles, place only, 4 samples',
  // As the bare draws of the fair: a number for each triangle, three looks into a picture for
  // each corner. Once each corner by itself, once two triangles share an edge, once all share.
  '4 million triangles, looked up, 4 samples, corners alone',
  '4 million triangles, looked up, 4 samples, two by two',
  '4 million triangles, looked up, 4 samples, all shared',
]
const large = [
  'sent dots',
  'from bitmaps',
  'bitmaps, smaller sizes drawn',
  'buffers',
  'drawn into, 4 samples',
  'packed blocks',
  'sent in 40 parts',
  'large dots 4096x16384',
]
const ways = ({ things, triangles }[process.argv[2]] ?? large).filter((w) =>
  w.includes(process.argv[3] ?? ''),
)
const size = (text) => {
  const m = /([\d.]+)\s*(KB|MB|GB|B|K|M|G)/.exec(text)
  return m ? +m[1] * { B: 1e-6, KB: 1e-3, K: 1e-3, MB: 1, M: 1, GB: 1024, G: 1024 }[m[2]] : 0
}
async function room(browser) {
  const session = await browser.newBrowserCDPSession()
  const { processInfo } = await session.send('SystemInfo.getProcessInfo')
  const { id } = processInfo.find((p) => p.type === 'GPU')
  if (!mac)
    return { all: size(execSync(`grep VmRSS /proc/${id}/status`).toString().replace('kB', 'KB')) }
  const text = execSync(`footprint -p ${id}`).toString()
  const parts = {}
  for (const line of text.split('\n')) {
    const m = /^\s*([\d.]+ [KMG]?B)\s+[\d.]+ [KMG]?B\s+([\d.]+ [KMG]?B)\s+(\d+)\s+(.+)$/.exec(line)
    if (m && size(m[1]) > 20) parts[m[4].trim()] = `${Math.round(size(m[1]))} in ${m[3]}`
  }
  return { all: size(/Footprint: ([\d.]+ [KMG]?B)/.exec(text)?.[1] ?? '0 B'), parts }
}
for (const way of ways) {
  const browser = await chromium.launch(
    mac
      ? {
          channel: 'chromium',
          args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'],
        }
      : {
          executablePath: '/opt/pw-browsers/chromium',
          args: [
            '--enable-unsafe-webgpu',
            '--enable-features=Vulkan',
            '--use-webgpu-adapter=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
        },
  )
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (m) => console.log(m.text()))
  await page.goto('http://localhost:5197/')
  await page.evaluate(async () => {
    const adapter = await navigator.gpu.requestAdapter()
    window.device = await adapter.requestDevice({
      requiredFeatures: ['texture-compression-bc'].filter((f) => adapter.features.has(f)),
      requiredLimits: {
        maxTextureDimension2D: adapter.limits.maxTextureDimension2D,
        maxBufferSize: adapter.limits.maxBufferSize,
      },
    })
    device.onuncapturederror = (e) => console.log(e.error.message)
    await device.queue.onSubmittedWorkDone()
  })
  await pause(1500)
  const empty = await room(browser)
  const asked = await page.evaluate(async (way) => {
    const { queue } = device,
      all = (window.all = [])
    const use =
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.RENDER_ATTACHMENT |
      GPUTextureUsage.COPY_SRC
    let mb = 0
    const n = 2048,
      dots = new Uint8Array(4 * n * n)
    for (let i = 0; i < dots.length; i++) dots[i] = (i * 2654435761) >>> 24
    const texture = (o) => (
      all.push(device.createTexture({ usage: use, format: 'rgba8unorm', size: [n, n], ...o })),
      all.at(-1)
    )
    const small = parseInt(way)
    // A way to draw whose shader has so many lines, no two alike, reading 14 pictures.
    const drawing = (lines, seed) => {
      let text = `${Array.from({ length: 14 }, (_, i) => `@group(0) @binding(${i}) var a${i}: texture_2d<f32>;`).join('\n')}
        @group(0) @binding(14) var<storage> b: array<vec4f>;
        @vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
          return vec4f(f32(i % 2) * 4 - 1, f32(i / 2) * 4 - 1, 0, 1); }
        @fragment fn f(@builtin(position) p: vec4f) -> @location(0) vec4f {
          var x = p / 900;\n`
      for (let i = 0; i < lines; i++)
        text +=
          i % 10
            ? `x = fract(x.yzwx * ${(1 + ((i * 7919 + seed * 104729) % 9973) / 997).toFixed(4)} + sin(x));\n`
            : `x += textureLoad(a${(i / 10) % 14}, vec2i(x.xy * 60), 0) + b[u32(abs(x.z) * 9)];\n`
      const module = device.createShaderModule({ code: text + 'return x; }' })
      return device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module },
        fragment: { module, targets: [{ format: 'rgba8unorm' }] },
      })
    }
    const group = (pipeline, t, b) =>
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          ...Array.from({ length: 14 }, (_, binding) => ({ binding, resource: t.createView() })),
          { binding: 14, resource: { buffer: b } },
        ],
      })
    const little = () => (
      all.push(
        device.createBuffer({ size: 4096, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }),
      ),
      queue.writeBuffer(all.at(-1), 0, dots, 0, 4096),
      all.at(-1)
    )
    const picture = () => {
      const t = texture({ size: [64, 64] })
      queue.writeTexture({ texture: t }, dots, { bytesPerRow: 256 }, [64, 64])
      return t
    }
    // What has to be used once, or the card never hears of it.
    const drawn = (pipelines, groups) => {
      const target = texture({ size: [16, 16] }),
        e = device.createCommandEncoder()
      const pass = e.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
      })
      pipelines.forEach((pipeline, i) => {
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, groups[i])
        pass.draw(3)
      })
      pass.end()
      queue.submit([e.finish()])
    }
    if (way.includes('triangles')) {
      // A million triangles of a net, each about a dot in size, as often as it takes.
      const million = new Uint32Array(3e6),
        across = 1000,
        looks = way.includes('looked up'),
        alone = way.includes('alone'),
        paired = way.includes('two by two')
      for (let i = 0; i < 5e5; i++) {
        const a = i + Math.floor(i / across)
        const b = a + across + 1
        // Of six corners the third and fourth are the same, and so are the first and last.
        if (alone || paired)
          million.set(
            alone ? [0, 1, 2, 3, 4, 5].map((k) => 6 * i + k) : [0, 1, 2, 2, 4, 0].map((k) => 6 * i + k),
            6 * i,
          )
        else million.set([a + 1, b, a, b, a + 1, b + 1], 6 * i)
      }
      const index = device.createBuffer({
        size: million.byteLength,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
      queue.writeBuffer(index, 0, million)
      all.push(index)
      const numbers = way.includes('16') ? 4 : 0,
        samples = way.includes('samples') ? 4 : 1,
        passes = way.includes('passes') ? 8 : 1
      const each = (line) => Array.from({ length: numbers }, (_, i) => line(i)).join(' ')
      const module = device.createShaderModule({
        code: `@group(0) @binding(0) var held: texture_2d<u32>;
          struct Corner { ${looks ? '@location(0) @interpolate(flat) name: u32,' : ''} @builtin(position) at: vec4f, ${each((i) => `@location(${i}) n${i}: vec4f,`)} }
          fn look(i: u32) -> u32 { return textureLoad(held, vec2u(i & 2047u, (i >> 11u) & 2047u), 0).x; }
          @vertex fn v(@builtin(vertex_index) i_: u32, @builtin(instance_index) k: u32) -> Corner {
            var o: Corner;
            var i = i_;
            ${alone || paired ? 'let q = i / 6u; let a = q + q / 1000u; i = array<u32, 6>(a + 1, a + 1001, a, a, a + 1002, a + 1)[i % 6u];' : ''}
            ${looks ? 'o.name = i_ + k; i += look(i ^ look(i_ + 4096u * k + look(i_ / 48u)));' : ''}
            let x = f32(i % 1001) / 500 - 1; let y = f32(i / 1001) / 250 - 1;
            o.at = vec4f(x + ${way.includes('outside') ? '3' : '0'}, y, f32(k) / 100, 1);
            ${each((i) => `o.n${i} = vec4f(x, y, x * y, ${i});`)}
            return o; }
          @fragment fn f(o: Corner) -> @location(0) ${looks ? 'vec4u { return vec4u(o.name & 65535, o.name >> 16, 0, 0); }' : 'vec4f {'}
          ${looks ? 'fn unused(o: Corner) -> vec4f {' : ''}
            return o.at / 2000 ${each((i) => `+ o.n${i} / 9`)}; }`,
      })
      const format = looks ? 'rg16uint' : 'rgba8unorm'
      const pipeline = await device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module },
        fragment: { module, targets: [{ format }] },
        depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
        multisample: { count: samples },
      })
      const usage = GPUTextureUsage.RENDER_ATTACHMENT
      const target = texture({ size: [2048, 1024], sampleCount: samples, usage, format }),
        depth = texture({ size: [2048, 1024], sampleCount: samples, usage, format: 'depth32float' })
      const tables =
        looks &&
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: texture({ format: 'rgba32uint' }).createView() }],
        })
      const began = performance.now()
      for (let picture = 0; picture < 60; picture++) {
        const e = device.createCommandEncoder()
        for (let k = 0; k < passes; k++) {
          const loadOp = k ? 'load' : 'clear'
          const pass = e.beginRenderPass({
            colorAttachments: [{ view: target.createView(), loadOp, storeOp: 'store' }],
            depthStencilAttachment: {
              view: depth.createView(),
              depthLoadOp: loadOp,
              depthStoreOp: 'store',
              depthClearValue: 1,
            },
          })
          pass.setPipeline(pipeline)
          pass.setIndexBuffer(index, 'uint32')
          if (looks) pass.setBindGroup(0, tables)
          pass.drawIndexed(3e6, small / passes, 0, 0, (k * small) / passes)
          pass.end()
        }
        queue.submit([e.finish()])
        await queue.onSubmittedWorkDone()
      }
      window.took = (performance.now() - began) / 60
      mb = 12 + samples * 16
    } else if (small) {
      window.held = []
      if (way.includes('ways')) {
        const t = picture(),
          b = little()
        for (let i = 0; i < small; i += 10) {
          const some = await Promise.all(
            Array.from({ length: 10 }, (_, k) => drawing(way.includes('long') ? 600 : 150, i + k)),
          )
          drawn(
            some,
            some.map((one) => group(one, t, b)),
          )
          await queue.onSubmittedWorkDone()
          held.push(...some)
        }
      } else if (way.includes('groups')) {
        const pipeline = await drawing(150, 1),
          pictures = Array.from({ length: 100 }, picture),
          b = little()
        for (let i = 0; i < small; i++) held.push(group(pipeline, pictures[i % 100], b))
        drawn(Array(small).fill(pipeline), held)
      } else if (way.includes('buffers')) for (let i = 0; i < small; i++, mb += 1 / 256) little()
      else if (way.includes('pictures')) for (let i = 0; i < small; i++, mb += 1 / 64) picture()
      else if (way.includes('views')) {
        const t = texture({ mipLevelCount: 12 })
        for (let i = 0; i < small; i++)
          held.push(t.createView({ baseMipLevel: i % 12, mipLevelCount: 1 }))
        mb = 21
      } else {
        const pipeline = await drawing(150, 1),
          b = little(),
          t = picture()
        for (let i = 0; i < small; i++) {
          const list = device.createRenderBundleEncoder({ colorFormats: ['rgba8unorm'] })
          list.setPipeline(pipeline)
          for (let k = 0; k < 100; k++) {
            if (k % 10 === 0) list.setBindGroup(0, group(pipeline, t, b))
            list.draw(3)
          }
          held.push(list.finish())
        }
        const e = device.createCommandEncoder()
        const pass = e.beginRenderPass({
          colorAttachments: [
            { view: texture({ size: [16, 16] }).createView(), loadOp: 'clear', storeOp: 'store' },
          ],
        })
        pass.executeBundles(held)
        pass.end()
        queue.submit([e.finish()])
      }
    } else if (way === 'sent dots' || way === 'sent in 40 parts')
      for (let i = 0; i < 32; i++, mb += 16) {
        const t = texture({}),
          rows = way === 'sent dots' ? n : 52
        for (let y = 0; y < n; y += rows)
          queue.writeTexture(
            { texture: t, origin: [0, y] },
            dots,
            { offset: y * 4 * n, bytesPerRow: 4 * n },
            [n, Math.min(rows, n - y)],
          )
        if (i % 4 === 3) await queue.onSubmittedWorkDone()
      }
    else if (way.includes('bitmaps')) {
      const levels = way.includes('smaller') ? 12 : 1
      for (let i = 0; i < 32; i++, mb += levels > 1 ? 21.33 : 16) {
        const bitmap = await createImageBitmap(new ImageData(new Uint8ClampedArray(dots), n, n))
        const t = texture({ mipLevelCount: levels })
        queue.copyExternalImageToTexture({ source: bitmap }, { texture: t }, [n, n])
        bitmap.close()
        const e = device.createCommandEncoder()
        for (let l = 1; l < levels; l++)
          e.beginRenderPass({
            colorAttachments: [
              {
                view: t.createView({ baseMipLevel: l, mipLevelCount: 1 }),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [l / 12, 0, 0, 1],
              },
            ],
          }).end()
        queue.submit([e.finish()])
        if (i % 4 === 3) await queue.onSubmittedWorkDone()
      }
    } else if (way === 'buffers')
      for (let i = 0; i < 32; i++, mb += 16) {
        const b = device.createBuffer({
          size: dots.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        })
        all.push(b)
        queue.writeBuffer(b, 0, dots)
        if (i % 4 === 3) await queue.onSubmittedWorkDone()
      }
    else if (way.startsWith('drawn')) {
      for (let i = 0; i < 4; i++, mb += 128) {
        const t = texture({
          format: 'rgba16float',
          sampleCount: 4,
          usage: GPUTextureUsage.RENDER_ATTACHMENT,
        })
        const e = device.createCommandEncoder()
        e.beginRenderPass({
          colorAttachments: [
            { view: t.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [1, 0, 0, 1] },
          ],
        }).end()
        queue.submit([e.finish()])
      }
    } else if (way.startsWith('packed')) {
      for (let i = 0; i < 128; i++, mb += 4) {
        const t = texture({
          format: 'bc7-rgba-unorm',
          usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
        })
        queue.writeTexture({ texture: t }, dots, { bytesPerRow: n * 4 }, [n, n])
        if (i % 8 === 7) await queue.onSubmittedWorkDone()
      }
    } else {
      const t = texture({ format: 'rgba32uint', size: [4096, 16384 / 2] })
      const some = new Uint32Array(4 * 4096 * 64).fill(7)
      for (let y = 0; y < 8192; y += 64)
        queue.writeTexture({ texture: t, origin: [0, y] }, some, { bytesPerRow: 65536 }, [4096, 64])
      mb = 512
    }
    await queue.onSubmittedWorkDone()
    return mb
  }, way)
  await pause(1000)
  const soon = await room(browser)
  await pause(6000)
  const later = await room(browser)
  await page.evaluate(async () => {
    window.held = undefined
    for (const one of all.splice(0)) one.destroy()
    device.queue.submit([])
    await device.queue.onSubmittedWorkDone()
  })
  await pause(6000)
  const gone = await room(browser)
  const over = (r) => Math.round(r.all - empty.all)
  console.log(
    `${way}: asked ${Math.round(asked)}, held after 1 s ${over(soon)}, after 7 s ${over(later)}, once destroyed ${over(gone)}`,
  )
  const took = await page.evaluate(() => window.took)
  if (took) console.log(`   ${took.toFixed(1)} ms a picture`)
  if (mac)
    console.log('   parts after 7 s', JSON.stringify(later.parts), 'empty', JSON.stringify(empty.parts))
  await browser.close()
}
server.close()
