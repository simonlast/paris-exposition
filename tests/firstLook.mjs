// One looks about in the six pictures from the entrance (src/loading/outlook.worker.ts) before it is known how
// far away things in them are, which comes last, or never if the pictures were made without it.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  ...{ configFile: false, logLevel: 'error', cacheDir: '.test/first-look' },
  server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
server.middlewares.stack.unshift(
  {
    route: '/first-look',
    handle: (_, answer) => {
      answer.setHeader('content-type', 'text/html')
      answer.end('<!doctype html><style>*{margin:0}</style><canvas width="64" height="64">')
    },
  },
  // Distances that are still on their way.
  { route: '/never', handle: () => {} },
)
await server.listen()
const path = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : {}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
let bad = 0
try {
  for (const [name, way] of [
    ['without distances', undefined],
    ['before the distances come', { at: [0, 1.62, 0], opens: [1, 1], far: '/never', steps: [] }],
  ]) {
    const page = await browser.newPage({ viewport: { width: 64, height: 64 } })
    await page.goto(server.resolvedUrls.local[0] + 'first-look')
    const seen = await page.evaluate(async (way) => {
      const plain = (colour, width) => {
        const canvas = Object.assign(document.createElement('canvas'), { width, height: 16 })
        const on = canvas.getContext('2d')
        on.fillStyle = colour
        on.fillRect(0, 0, width, 16)
        return canvas.toDataURL()
      }
      const shown = document.querySelector('canvas')
      const canvas = shown.transferControlToOffscreen()
      const worker = new Worker('/src/loading/outlook.worker.ts', { type: 'module' })
      const ready = new Promise((done) => (worker.onmessage = ({ data }) => done(data)))
      const faces = Array(6).fill(plain('rgb(200,120,40)', 16))
      worker.postMessage({ canvas, faces, small: plain('rgb(200,120,40)', 96), yaw: 0, way }, [canvas])
      worker.postMessage({ yaw: 10, pitch: 0, fov: 60, width: 64, height: 64, go: [0, 0] })
      if ((await ready) !== 'ready') return 'failed'
      await new Promise((done) => setTimeout(done, 500))
      const copy = new OffscreenCanvas(64, 64).getContext('2d')
      copy.drawImage(shown, 0, 0)
      return [...copy.getImageData(32, 32, 1, 1).data.slice(0, 3)]
    }, way)
    const good = Array.isArray(seen) && [200, 120, 40].every((v, i) => Math.abs(v - seen[i]) < 4)
    console.log(`${good ? 'ok ' : 'BAD'} ${name}: ${seen}`)
    if (!good) bad++
    await page.close()
  }
  // Whoever stands still needs only what is ahead, and the fair needs the line.
  const page = await browser.newPage({ viewport: { width: 64, height: 64 } })
  const asked = []
  page.on('request', (one) => asked.push(new URL(one.url()).pathname))
  const behind = () => asked.filter((path) => path === '/never').length
  await page.goto(server.resolvedUrls.local[0] + 'first-look')
  await page.evaluate(async () => {
    const plain = document.createElement('canvas').toDataURL()
    const canvas = document.querySelector('canvas').transferControlToOffscreen()
    const worker = (window.worker = new Worker('/src/loading/outlook.worker.ts', { type: 'module' }))
    const ready = new Promise((done) => (worker.onmessage = done))
    const faces = [plain, plain, '/never', plain, plain, plain]
    worker.postMessage({ canvas, faces, small: plain, yaw: 0 }, [canvas])
    worker.postMessage({ yaw: 10, pitch: 0, fov: 60, width: 64, height: 64, go: [0, 0] })
    await ready
  })
  const look = async (yaw) => {
    await page.evaluate(
      (yaw) => window.worker.postMessage({ yaw, pitch: 0, fov: 60, width: 64, height: 64, go: [0, 0] }),
      yaw,
    )
    await page.waitForTimeout(500)
    return behind()
  }
  const [still, turned] = [await look(10), await look(12)]
  const good = still === 0 && turned === 1
  console.log(
    `${good ? 'ok ' : 'BAD'} the picture behind comes with the first turn: ${still}, ${turned}`,
  )
  if (!good) bad++
} finally {
  await browser.close()
  await server.close()
}
process.exit(bad ? 1 : 0)
