// Whether Marquetry holds in hard cases, on the example scene and in software.
// node tests/marquetry/hard.mjs [part of a name] [--keep]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const asked = process.argv.find((a) => a.startsWith('--room='))?.slice(7)
const [part = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const keep = process.argv.includes('--keep')
// How many pixels may differ by more than a hair, in percent. Pieces are at most half a
// pixel off, so edges fall a little otherwise.
const most = 1.5
const folder = '.test/marquetry'
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
  ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()

/** Two pictures and where they differ, side by side. */
function png(width, height, rows) {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  const chunk = (name, data) => {
    const body = Buffer.concat([Buffer.from(name), data])
    let crc = 0xffffffff
    for (const v of body) crc = table[(crc ^ v) & 255] ^ (crc >>> 8)
    const [size, end] = [Buffer.alloc(4), Buffer.alloc(4)]
    size.writeUInt32BE(data.length)
    end.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
    return Buffer.concat([size, body, end])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head.set([8, 2], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
function sheet(a, b, width, height) {
  const rows = Buffer.alloc(height * (1 + 9 * width))
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let k = 0; k < 3; k++) {
        const from = 4 * ((height - 1 - y) * width + x) + k,
          to = y * (1 + 9 * width) + 1 + 3 * x + k
        rows[to] = a[from]
        rows[to + 3 * width] = b[from]
        rows[to + 6 * width] = Math.min(255, 4 * Math.abs(a[from] - b[from]))
      }
  return png(3 * width, height, rows)
}

let failed = 0
try {
  const open = async (room) => {
    const page = await browser.newPage()
    await page.addInitScript((probe) => (window.renderProbe = probe), { ...(room && { room }) })
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => console.log('  error:', e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.log('  ' + m.text().slice(0, 400))
    })
    await page.route('**/hard.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Hard cases</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'hard.html')
    return page
  }
  const first = await open()
  const { names, settings } = await first.evaluate(async () => {
    const { cases, settings } = await import('/tests/marquetry/hard.js')
    return { names: Object.keys(cases), settings }
  })
  await first.close()
  for (const name of names.includes(part) ? [part] : names.filter((n) => n.includes(part))) {
    const start = Date.now()
    const run = async (plain) => {
      const page = await open(asked ? asked * 2 ** 20 : settings[name]?.room)
      try {
        return await page.evaluate(
          async ([name, plain]) => {
            const { cases } = await import('/tests/marquetry/hard.js')
            const told = {}
            try {
              return { pictures: await cases[name](plain, told), told }
            } catch (e) {
              return { pictures: {}, told, broke: e.stack ?? String(e) }
            }
          },
          [name, plain],
        )
      } finally {
        await page.close()
      }
    }
    const [then, now] = await Promise.all([run(true), run(false)])
    console.log(`${name} · ${Math.round((Date.now() - start) / 1000)} s`)
    for (const { broke } of [then, now])
      if (broke) (failed++, console.log('  BROKE', broke.slice(0, 700)))
    for (const [key, more] of Object.entries(now.told))
      if (!now.pictures[key]) console.log(`  ${key}:`, JSON.stringify(more))
    for (const key of new Set([...Object.keys(then.pictures), ...Object.keys(now.pictures)])) {
      const a = then.pictures[key],
        b = now.pictures[key]
      if (!a || !b) continue
      let off = 0
      for (let i = 0; i < a.length; i += 4)
        if ([0, 1, 2].some((k) => !(Math.abs(a[i + k] - b[i + k]) <= 24))) off++
      const share = (400 * off) / a.length
      // It has to come to rest too, or it would send pieces for ever.
      const bad =
        a.length !== b.length ||
        share > (settings[name]?.most ?? most) ||
        now.told[key]?.rested === false ||
        now.told[key]?.rough > now.told[key]?.mostRough
      if (bad) failed++
      console.log(
        `  ${bad ? 'DIFFERS' : 'same'}  ${key}: ${share.toFixed(2)} % of the pixels`,
        now.told[key] ? JSON.stringify(now.told[key]) : '',
      )
      if (bad || keep) {
        mkdirSync(folder, { recursive: true })
        const path = `${folder}/${name} - ${key}.png`.replaceAll(' ', '-')
        writeFileSync(path, sheet(a, b, 480, a.length / 1920))
        console.log('    ' + path)
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
