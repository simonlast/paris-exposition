// How long a visitor can see finer shapes come in: after the opening, on a walk, after a turn
// and after a flight. A real browser with a real card walks through a built site.
//   npm run build && node tools/proof/fine.mjs [--latency=30] [--mbit=100] [--visits=1]
//   node tools/proof/fine.mjs --url=https://…    the published site, over the real line
// A piece counts as rough when it is drawn off by more than half a pixel, as the renderer
// chooses. `share` is how many of the pieces in view are. In view all is fine below 0.2 %.
import { chromium } from 'playwright'
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const latency = +option('latency', 30),
  mbit = +option('mbit', 100),
  root = option('dist', 'dist')
const kinds = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
}
// Everything shares one line, workers too, which the browser's own brake leaves out.
let free = 0,
  sent = 0,
  asks = 0
const server = createServer((ask, answer) => {
  const path = normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname))
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path)
  if (!existsSync(file) || !statSync(file).isFile()) return answer.writeHead(404).end()
  const { size } = statSync(file)
  const [, a, b] = ask.headers.range?.match(/bytes=(\d+)-(\d*)/) ?? []
  const start = +(a ?? 0),
    end = Math.min(b ? +b : size - 1, size - 1)
  free = Math.max(free, performance.now()) + ((end - start + 1) * 8) / (mbit * 1000)
  asks++
  sent += end - start + 1
  setTimeout(
    () => {
      answer.writeHead(a ? 206 : 200, {
        'Content-Type': kinds[extname(file)] ?? 'application/octet-stream',
        'Content-Length': end - start + 1,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=14400',
        ...(a && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
      })
      createReadStream(file, { start, end }).pipe(answer)
    },
    latency + free - performance.now(),
  )
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const site = option('url', `http://127.0.0.1:${server.address().port}/`)

function watch() {
  const none = () => {}
  const seen = (window.fineness = [])
  window.renderProbe = { begin: none, end: none, frame: none, present: none }
  const tick = () => {
    requestAnimationFrame(tick)
    const told = window.renderProbe.joined?.told?.()
    if (told?.seen) seen.push([performance.now(), told.rough / told.seen, told.missed])
  }
  requestAnimationFrame(tick)
}
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const fine = 0.002
const rows = []
try {
  for (let visit = 0; visit < +option('visits', 1); visit++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    page.setDefaultTimeout(400000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.addInitScript(watch)
    ;[sent, asks] = [0, 0]
    await page.goto(site, { waitUntil: 'commit' })
    await page.waitForSelector('#poster.ready')
    // Until then the pictures of the view all round hang before the scene.
    await page.waitForSelector('#outlook', { state: 'detached' })
    const now = () => page.evaluate(() => performance.now())
    const part = async (name, does, after = 0) => {
      const [from, bytes, many] = [await now(), sent, asks]
      await does()
      await page.waitForTimeout(after)
      const to = await now()
      const all = await page.evaluate(() => window.fineness)
      const list = all.filter(([t]) => t >= from && t < to)
      let rough = 0,
        longest = 0,
        begun
      list.forEach(([t, share], i) => {
        if (share <= fine) return (begun = undefined)
        rough += (list[i + 1]?.[0] ?? to) - t
        longest = Math.max(longest, (list[i + 1]?.[0] ?? to) - (begun ??= t))
      })
      const last = list.findLastIndex(([, share]) => share > fine)
      const s = (ms) => +(ms / 1000).toFixed(2)
      const row = {
        visit,
        part: name,
        seconds: s(to - from),
        'rough for': s(rough),
        'longest at once': s(longest),
        'all fine after':
          last + 1 === list.length && last >= 0 ? 'never' : s(last < 0 ? 0 : list[last + 1][0] - from),
        'worst share %': +(100 * Math.max(0, ...list.map(([, share]) => share))).toFixed(1),
        'mean share %': +(
          (100 * list.reduce((n, [, share]) => n + share, 0)) /
          Math.max(1, list.length)
        ).toFixed(2),
        ...(!option('url') && { MB: +((sent - bytes) / 1e6).toFixed(1), asks: asks - many }),
      }
      rows.push(row)
      return row
    }
    const key = (name, ms) => async () => {
      await page.keyboard.down(name)
      await page.waitForTimeout(ms)
      await page.keyboard.up(name)
    }
    const turn = async () => {
      await page.mouse.move(1100, 450)
      await page.mouse.down()
      for (let i = 1; i <= 30; i++) {
        await page.mouse.move(1100 - 30 * i, 450)
        await page.waitForTimeout(16)
      }
      await page.mouse.up()
    }
    await part('opening', () => page.click('#poster'), 8000)
    await part('walk', key('w', 15000))
    await part('rest', () => {}, 3000)
    await part('turn', turn, 3000)
    await part('walk on', key('w', 10000))
    await part(
      'up',
      async () => {
        for (let i = 0; i < 12; i++) {
          await page.mouse.wheel(0, 300)
          await page.waitForTimeout(100)
        }
      },
      6000,
    )
    await part('flight down', () => page.mouse.click(720, 600), 12000)
    await context.close()
  }
} finally {
  await browser.close()
  server.close()
}
console.table(rows)
writeFileSync(option('out', '.test/fine.json'), JSON.stringify(rows, null, 1))
process.exit()
