// Draws eyes on the way out of the kept pictures (src/loading/outlook.worker.ts), to lay beside the real thing.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { root } from './library.mjs'
import { kept, names } from './outlook.mjs'

/** `eyes` are { eye: [x, y, z], yaw, pitch }. Returns a square PNG of each, 60 degrees high. */
export async function seenFrom(eyes, size, ahead) {
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    cacheDir: '.test/outlook-eyes',
    server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  server.middlewares.stack.unshift({
    route: '/outlook-eyes',
    handle: (_, answer) => {
      answer.setHeader('content-type', 'text/html')
      answer.end(`<!doctype html><style>*{margin:0}</style><canvas width="${size}" height="${size}">`)
    },
  })
  await server.listen()
  const mac = process.platform === 'darwin'
  const path = '/opt/pw-browsers/chromium'
  const browser = await chromium.launch(
    mac
      ? { channel: 'chromium' }
      : {
          ...(existsSync(path) ? { executablePath: path } : {}),
          args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        },
  )
  try {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    const base = server.resolvedUrls.local[0]
    await page.goto(base + 'outlook-eyes')
    const url = (name) => `${base}tools/outlook/${name}.webp`
    const [first, ...rest] = JSON.parse(readFileSync(join(kept, 'way.json')))
    const steps = rest.map((place, i) => ({
      ...place,
      sight: url(`sight-${i + 1}`),
      far: url(`far-${i + 1}`),
    }))
    await page.evaluate(
      (told) => {
        const canvas = document.querySelector('canvas').transferControlToOffscreen()
        window.worker = new Worker('/src/loading/outlook.worker.ts', { type: 'module' })
        worker.postMessage({ canvas, ...told }, [canvas])
      },
      {
        ...{ faces: names.slice(0, 6).map(url), small: url('small'), yaw: ahead },
        way: { ...first, far: url('far-0'), steps },
      },
    )
    await page.waitForLoadState('networkidle')
    const pictures = []
    for (const { eye, yaw, pitch } of eyes) {
      const order = { yaw, pitch, fov: 60, width: size, height: size, go: [0, 0], eye }
      await page.evaluate((order) => worker.postMessage(order), order)
      // It turns there by and by, and in software each picture takes a second.
      await page.waitForTimeout(mac ? 2500 : 9000)
      pictures.push(await page.screenshot())
    }
    return pictures
  } finally {
    await browser.close()
    await server.close()
  }
}
