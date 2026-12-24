// What a Mac's graphics process holds for half a gigabyte made in each of the ways that the fair
// makes it, and what is left of it once it is destroyed. Two to three minutes, on a Mac, with
// nothing beside it, from the folder of the repository:
//   node tools/proof/roomOf.mjs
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
const ways = [
  'sent dots',
  'from bitmaps',
  'bitmaps, smaller sizes drawn',
  'buffers',
  'drawn into, 4 samples',
  'packed blocks',
  'sent in 40 parts',
  'large dots 4096x16384',
]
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
    const m = /^\s*([\d.]+ [KMG]?B)\s+[\d.]+ [KMG]?B\s+([\d.]+ [KMG]?B)\s+\d+\s+(.+)$/.exec(line)
    if (m && size(m[1]) > 20) parts[m[3].trim()] = Math.round(size(m[1]))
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
    if (way === 'sent dots' || way === 'sent in 40 parts')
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
  if (mac)
    console.log('   parts after 7 s', JSON.stringify(later.parts), 'empty', JSON.stringify(empty.parts))
  await browser.close()
}
server.close()
