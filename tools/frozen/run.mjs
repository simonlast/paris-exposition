// Draws the entrance from a recording: does an almost empty page show the same picture, and how soon?
//   copy the folder into tools/frozen, then: node tools/frozen/run.mjs --url=http://127.0.0.1:PORT/ [--out=.test/frozen] [--only=play]
// 1. Opens the fair as a visitor, goes two steps ahead, writes down three pictures with all they need.
// 2. Opens a page with nothing but play.js, in a new browser profile (first visit) and again (later visits).
// Prints the times of each stage and how far the two pictures differ. Files in --out.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, createReadStream, statSync, rmSync, openSync, writeSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { deflateSync, crc32 } from 'node:zlib'
const here = dirname(fileURLToPath(import.meta.url))
const option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const url = option('url'), out = option('out', '.test/frozen'), only = option('only'), soft = process.argv.includes('--soft')
const many = +option('pictures', 3), wait = +option('wait', 8000)
mkdirSync(out, { recursive: true })
const local = '/opt/pw-browsers/chromium'
const how = {
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: soft
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--no-sandbox']
    : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
}
let grown = 0, file
const server = createServer((q, a) => {
  a.setHeader('Access-Control-Allow-Origin', '*')
  a.setHeader('Access-Control-Allow-Headers', '*')
  a.setHeader('Access-Control-Allow-Private-Network', 'true')
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(1))
  if (q.method === 'OPTIONS') return a.end()
  if (q.method === 'POST') {
    const all = []
    q.on('data', (x) => all.push(x))
    q.on('end', () => {
      if (name !== 'all') return (+new URL(q.url, 'http://x').searchParams.get('at') ? appendFileSync : writeFileSync)(join(out, name.replaceAll(/[^\w.-]/g, '')), Buffer.concat(all)), a.end('ok')
      const from = grown
      file ??= openSync(join(out, 'all'), 'w')
      for (const x of all) for (let n = 0; n < x.length; ) { const m = writeSync(file, x, n); n += m; grown += m }
      a.end(String(from))
    })
    return
  }
  if (name === 'play.html') return a.setHeader('Content-Type', 'text/html'), a.end('<style>body{margin:0}canvas{width:100%}</style><canvas></canvas><script src=lens.js></script><script src=play.js></script>')
  const where = /^(play|lens)\.js$/.test(name) ? join(here, name) : join(out, name.replaceAll(/[^\w.-]/g, ''))
  if (!existsSync(where)) return (a.statusCode = 404), a.end()
  const [, from, to] = /bytes=(\d+)-(\d+)/.exec(q.headers.range ?? '') ?? []
  if (from) a.statusCode = 206
  a.setHeader('Content-Length', from ? to - from + 1 : statSync(where).size)
  a.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
  createReadStream(where, from ? { start: +from, end: +to, highWaterMark: 4 << 20 } : {}).pipe(a)
})
await new Promise((d) => server.listen(0, '127.0.0.1', d))
const base = `http://127.0.0.1:${server.address().port}/`
const png = (w, h, rgba, bgra) => {
  const raw = Buffer.alloc((3 * w + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) raw[(3 * w + 1) * y + 1 + 3 * x + c] = rgba[4 * (w * y + x) + (bgra ? 2 - c : c)]
  const part = (k, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(k, 4); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b }
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), part('IHDR', head), part('IDAT', deflateSync(raw, { level: 3 })), part('IEND', Buffer.alloc(0))])
}
const hears = (page) => {
  page.setDefaultTimeout(1800000)
  page.on('pageerror', (e) => console.error('page:', e.message))
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.error('console:', m.text().slice(0, 300)))
}
if (only !== 'play') {
  const browser = await chromium.launch(how)
  const page = await browser.newPage(soft ? { viewport: { width: 640, height: 400 } } : { viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  hears(page)
  // For the pictures that are written down every draw is made the usual way (`anew`), so that all of it is there.
  await page.addInitScript(() => {
    const none = () => {}
    window.renderProbe = { begin: none, end: none, frame: none, present: none, mark: none, asVisited: true }
  })
  await page.addInitScript({ path: join(here, 'rec.js') })
  await page.goto(url, { waitUntil: 'commit' })
  if (!soft) {
    await page.waitForSelector('#poster.ready')
    await page.click('#poster')
    await page.waitForSelector('#outlook', { state: 'detached' })
    await page.waitForTimeout(wait)
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(300)
  } else await page.waitForFunction(() => window.ready)
  const told = await page.evaluate(async ([base, many]) => {
    const post = async (n, b) => (await fetch(base + n, { method: 'POST', body: new Blob([b]) })).text()
    // In pieces, and as blobs: the driver hears every other body as a text, and none may be longer than 512 MB.
    const send = async (n, b) => {
      if (n === 'all' || b.length <= 32 << 20) return post(n, b)
      for (let i = 0; i < b.length; i += 32 << 20) await post(n + '?at=' + i, b.subarray(i, i + (32 << 20)))
    }
    const s = performance.now()
    window.renderProbe.anew = true
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    await __rec.take(many)
    const p = await __rec.picture()
    await send('picture.raw', p.bytes)
    window.stopped = true
    const told = await __rec.pack(send)
    return { ...told, format: __rec.config.format, w: p.width, h: p.height, s: ((performance.now() - s) / 1000) | 0 }
  }, [base, many])
  if (soft) {
    const poses = await page.evaluate(async (base) => {
      const out = []
      for (const [i, to] of [[-2, 1.2, 7, -0.3, -0.1], [3, 0.4, 5, 0.7, 0.05]].entries()) {
        const { V, P, p } = await window.at(...to)
        await fetch(base + 'pose-' + i + '.raw', { method: 'POST', body: new Blob([p.bytes]) })
        out.push({ V, P })
      }
      return out
    }, base)
    writeFileSync(join(out, 'poses.json'), JSON.stringify(poses))
  }
  if (!soft) await page.keyboard.up('ArrowUp')
  console.log('written down:', JSON.stringify(told, null, 1))
  writeFileSync(join(out, 'recorded.png'), png(told.w, told.h, readFileSync(join(out, 'picture.raw')), told.format === 'bgra8unorm'))
  await browser.close()
}
const F = JSON.parse(readFileSync(join(out, 'frame.json')))
// What it takes, by kind.
{
  const sum = {}
  for (const p of F.parts) {
    const e = F.objects[p.id], d = e.args[0]
    const k = e.kind === 'buffer' ? `buffer ${d.label ?? ''} ${(d.size / 1e6).toFixed(1)} MB` : `${d.format} ${(d.size[Symbol.iterator] ? [...d.size] : [d.size.width, d.size.height, d.size.depthOrArrayLayers ?? 1]).join('x')}${(d.mipLevelCount ?? 1) > 1 ? ' mips' : ''}`
    ;(sum[k] ??= { n: new Set(), MB: 0 }).n.add(p.id)
    sum[k].MB += p.bytes / 1e6
  }
  console.log('largest:', Object.entries(sum).sort((a, b) => b[1].MB - a[1].MB).slice(0, 45).map(([k, { n, MB }]) => `${k} (${n.size}): ${MB.toFixed(1)}`).join('\n  '))
  const draws = {}
  for (const f of F.frames.slice(-1)) for (const [k, a] of f) if (k === 'submit') for (const id of a) for (const [n, , inner] of F.objects[id].cmds) { draws[n] = (draws[n] ?? 0) + 1; for (const [m] of inner ?? []) draws[m] = (draws[m] ?? 0) + 1 }
  console.log('one picture:', JSON.stringify(draws))
}
const profile = join(tmpdir(), 'frozen-' + process.pid)
for (const visit of ['first', 'later', 'later again']) {
  const browser = await chromium.launchPersistentContext(profile, { ...how, viewport: soft ? { width: 640, height: 400 } : { width: 1512, height: 982 }, deviceScaleFactor: soft ? 1 : 2 })
  const page = await browser.newPage()
  hears(page)
  await page.goto(base + 'play.html')
  const poses = visit !== 'later' ? undefined : existsSync(join(out, 'poses.json')) ? JSON.parse(readFileSync(join(out, 'poses.json'))) : 'some'
  const r = await page.evaluate(async ([base, again, poses]) => {
    const { picture, ...r } = await play(base, { again, poses })
    for (const [i, p] of (r.looks?.pictures ?? []).entries()) await fetch(base + 'look-' + i + '.raw', { method: 'POST', body: new Blob([p]) })
    if (r.looks) delete r.looks.pictures
    await fetch(base + 'played.raw', { method: 'POST', body: new Blob([picture]) })
    return r
  }, [base, visit === 'first' ? 0 : 30, poses])
  if (r.looks) {
    console.log('other eyes:', JSON.stringify(r.looks))
    for (let i = 0; existsSync(join(out, `look-${i}.raw`)); i++) {
      if (!existsSync(join(out, `pose-${i}.raw`))) { writeFileSync(join(out, `look-${i}.png`), png(...r.size, readFileSync(join(out, `look-${i}.raw`)), F.canvas.format === 'bgra8unorm')); continue }
      const a = readFileSync(join(out, `pose-${i}.raw`)), b = readFileSync(join(out, `look-${i}.raw`))
      let off = 0, big = 0
      for (let k = 0; k < a.length; k++) { const d = Math.abs(a[k] - b[k]); off += d > 2; big += d > 16 }
      console.log(`  eye ${i}: off by more than 2: ${((100 * off) / a.length).toFixed(3)} %, more than 16: ${((100 * big) / a.length).toFixed(3)} %`)
      writeFileSync(join(out, `look-${i}.png`), png(...r.size, b, F.canvas.format === 'bgra8unorm'))
      writeFileSync(join(out, `pose-${i}.png`), png(...r.size, a, F.canvas.format === 'bgra8unorm'))
    }
  }
  const a = readFileSync(join(out, 'picture.raw')), b = readFileSync(join(out, 'played.raw'))
  let off = 0, sum = 0, big = 0
  for (let i = 0; i < a.length; i++) if (i % 4 < 3) { const d = Math.abs(a[i] - b[i]); sum += d; off += d > 2; big += d > 16 }
  const n = (a.length * 3) / 4
  console.log(`${visit} visit:`, r.t.map(([n, t]) => `${n} ${t}`).join(' | '))
  console.log(`  dots off by more than 2: ${((100 * off) / n).toFixed(3)} %, more than 16: ${((100 * big) / n).toFixed(3)} %, mean ${(sum / n).toFixed(3)} of 255; page and whole ms a picture: ${r.cost.slice(-5).map((c) => c.join('/')).join(' ')}`)
  if (r.errors.length) console.log('  card says:', r.errors.join('\n   '))
  writeFileSync(join(out, `played-${visit.replace(' ', '-')}.png`), png(...r.size, b, F.canvas.format === 'bgra8unorm'))
  await browser.close()
}
rmSync(profile, { recursive: true, force: true })
server.close()
