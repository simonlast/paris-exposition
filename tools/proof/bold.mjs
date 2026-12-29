// What a jump waits for, second by second: the line, the readers, the card or the order. And whether the
// sun's crisp shadows from files (src/renderer/nearShade.ts) take most of that away.
//   node tools/proof/bold.mjs --url=http://… --bake            keeps the tiles of the places in .test/near
//   node tools/proof/bold.mjs --url=http://… [moser esplanade light] [--after=5,15] [--rounds=2] [--ways=before,stock,near,all]
// Ways: `before` as on the live site; `stock` with what most places need laid in first (src/marquetry/larder.ts),
// `eye` with what the eye moves up, `near` with the tiles, `file` with a file for Moser as well (see below); `all`
// together; and `sunless`, which leaves out all that the sun asks for: the most that any tiles could win.
// The live site has a file with all shapes of the light place and the esplanade, but none for Moser. `file` has
// one there too (tools/makePlaces.mjs --spots, then build again).
// Everything goes to .test/bold/<place>-<way>-<round>.json, with pictures at 1, 3 and 5 s.
import { chromium } from 'playwright'
import { createServer, connect } from 'node:net'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { block, together } from '../../src/renderer/nearShade.ts'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', '').replace(/\/?$/, '/')
const mbits = +option('mbits', 100)
// x, z, height, yaw, pitch.
const spots = {
  moser: [183.6, -182.9, 1.62, 268, -6],
  esplanade: [-0.48, 278.19, 2.03, 210.9, 0],
  light: [0, 97, 2, -134, 0],
}
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const places = asked.length ? asked : Object.keys(spots)
const hashOf = ([x, z, y, yaw, pitch]) => `#0,${x},${z},${y},${yaw},${pitch},1,-1,explore`
const folder = '.test/near'
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

// A line of so many megabits, as proof's other tools have it.
let brought = 0,
  free = 0
const slowed = (bytes) => {
  const now = performance.now()
  free = Math.max(free, now) + (bytes * 8) / (mbits * 1000)
  brought += bytes
  return free - now
}
const line = createServer((from) => {
  from.once('data', (head) => {
    const text = head.toString('latin1')
    const [, host, port] = /^CONNECT ([^ :]+):(\d+)/.exec(text) ?? []
    // Plain http, as a server on this machine has.
    const [, plain, at = 80] = /^[A-Z]+ http:\/\/([^/: ]+):?(\d+)?/.exec(text) ?? []
    if (!host && !plain) return from.destroy()
    const to = connect(+(port ?? at), host ?? plain, () =>
      host ? from.write('HTTP/1.1 200 OK\r\n\r\n') : to.write(head),
    )
    from.pipe(to)
    to.on('data', (bytes) => {
      const late = slowed(bytes.length)
      if (late < 4) return from.write(bytes)
      to.pause()
      setTimeout(() => {
        from.write(bytes)
        to.resume()
      }, late)
    })
    to.on('end', () => setTimeout(() => from.end(), Math.max(0, free - performance.now()) + 5))
    from.on('error', () => to.destroy())
    to.on('error', () => from.destroy())
    from.on('close', () => to.destroy())
  })
  from.on('error', () => {})
})
await new Promise((done) => line.listen(0, '127.0.0.1', done))

// Without a card it only shows that these steps run, in a small picture.
const local = '/opt/pw-browsers/chromium',
  cloud = existsSync(local)
async function open(switches, files, slow) {
  const browser = await chromium.launch({
    ...(cloud ? { executablePath: local } : { channel: 'chromium' }),
    args: cloud
      ? [
          ...['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader'],
          ...['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
        ]
      : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
    ...(cloud && { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } }),
    ...(slow &&
      !cloud && {
        proxy: { server: `http://127.0.0.1:${line.address().port}`, bypass: '<-loopback>' },
      }),
  })
  const page = await browser.newPage({
    viewport: cloud ? { width: 504, height: 328 } : { width: 1512, height: 982 },
    deviceScaleFactor: cloud ? 1 : 2,
  })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  await page.route('**/near-shade/*', async (route) => {
    const body = readFileSync(join(folder, new URL(route.request().url()).pathname.split('/').at(-1)))
    // These don't go through the line above, so they take their share of it here, and a way there and back.
    await wait(30 + slowed(body.length))
    await route.fulfill({ body, contentType: 'application/octet-stream' })
  })
  await page.addInitScript(
    ({ switches, files }) => {
      const none = () => {}
      window.renderProbe = {
        ...{ begin: none, end: none, frame: none, present: none, mark: none, asVisited: true },
        ...switches,
      }
      if (files)
        window.renderProbe.nearShade = Object.fromEntries(
          Object.entries(files).map(([name, one]) => [
            name,
            { ...one, url: new URL(`near-shade/${one.url}`, location.href.split('#')[0]).href },
          ]),
        )
    },
    { switches, files },
  )
  await page.goto(url + '#0,0,-190,1.62,180,0,0', { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  await page.click('#poster', { force: true }).catch(() => {})
  await page.waitForSelector('#outlook', { state: 'detached' })
  return { browser, page }
}
const join = (...parts) => parts.join('/')

async function bake() {
  mkdirSync(folder, { recursive: true })
  const { browser, page } = await open(cloud ? { queued: 0 } : {}, undefined, false)
  // Of each tile the one that was drawn nearest to the visitor, as trees are finest there.
  const best = new Map()
  let dots = 256
  for (const name of places) {
    const [x, z, ...rest] = spots[name]
    for (const [dx, dz] of [
      [0, 0],
      [22, 0],
      [-22, 0],
      [0, 22],
      [0, -22],
    ]) {
      await page.evaluate((hash) => void (location.hash = hash), hashOf([x + dx, z + dz, ...rest]))
      const told = await page.evaluate(async () => {
        const { joined } = window.renderProbe
        const begun = performance.now()
        let calm = 0
        while (calm < 30 && performance.now() - begun < 60000) {
          await new Promise((done) => setTimeout(done, 100))
          const { asked, away, came } = joined.store().queue()
          calm = asked + away + came || joined.shadeLacks() ? 0 : calm + 1
        }
        window.near = await window.renderProbe.readNear()
        const { tiles, left, dots } = window.near
        return {
          at: tiles.map(({ at }) => at),
          left,
          dots,
          seconds: (performance.now() - begun) / 1000,
          calm,
        }
      })
      dots = told.dots
      const middle = [0, 1].map((k) => told.at.reduce((sum, at) => sum + at[k], 0) / told.at.length)
      const wanted = told.at.flatMap((at, i) => {
        const away = Math.hypot(at[0] - middle[0], at[1] - middle[1])
        return away < (best.get(at.join())?.away ?? Infinity) ? [{ i, away, key: at.join() }] : []
      })
      for (let k = 0; k < wanted.length; k += 32) {
        const some = wanted.slice(k, k + 32)
        const got = await page.evaluate(
          (list) =>
            list.map((i) => {
              const { range, numbers } = window.near.tiles[i]
              const bytes = new Uint8Array(numbers.buffer)
              let text = ''
              for (let n = 0; n < bytes.length; n += 8192)
                text += String.fromCharCode(...bytes.subarray(n, n + 8192))
              return { range, text: btoa(text) }
            }),
          some.map(({ i }) => i),
        )
        for (const [n, { range, text }] of got.entries()) {
          const bytes = new Uint8Array(Buffer.from(text, 'base64'))
          best.set(some[n].key, { away: some[n].away, range, numbers: new Uint16Array(bytes.buffer) })
        }
      }
      console.log(
        `${name} ${dx},${dz}: ${told.at.length} tiles, ${wanted.length} taken, ${told.left} not yet as fine as they get, ${told.seconds.toFixed(0)} s, ${told.calm < 30 ? 'NOT CALM' : 'calm'}`,
      )
    }
  }
  await browser.close()
  const blocks = new Map()
  for (const [key, one] of best) {
    const [i, j] = key.split(',').map(Number)
    const [a, b] = [Math.floor(i / block), Math.floor(j / block)]
    const name = `${a},${b}`
    if (!blocks.has(name)) blocks.set(name, Array(block * block).fill(null))
    blocks.get(name)[i - a * block + block * (j - b * block)] = one
  }
  const files = {}
  let bytes = 0
  for (const [name, tiles] of blocks) {
    const packed = gzipSync(
      together(
        tiles.map((one) => one && one.numbers),
        dots,
      ),
      { level: 9 },
    )
    const file = `${name.replace(',', '_')}.bin`
    writeFileSync(join(folder, file), packed)
    files[name] = { url: file, tiles: tiles.map((one) => one && one.range) }
    bytes += packed.length
  }
  writeFileSync(join(folder, 'index.json'), JSON.stringify(files))
  console.log(
    `${best.size} tiles in ${blocks.size} files, ${(bytes / 1e6).toFixed(1)} MB, ${(bytes / best.size / 1e3).toFixed(1)} KB a tile`,
  )
}

const before = { impatient: true, unraised: true, unstocked: true }
const ways = {
  before,
  // One change each.
  stock: { ...before, unstocked: false },
  eye: { unstocked: true },
  near: before,
  file: before,
  sunless: before,
  // And all of them together.
  all: {},
}
const withTiles = ['near', 'all'],
  withFile = ['file', 'all']
async function jump(place, way, round, after) {
  const files = withTiles.includes(way)
    ? JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8'))
    : undefined
  const { browser, page } = await open(
    {
      ...ways[way],
      unlisted: place === 'moser' && !withFile.includes(way),
      ...(cloud && { queued: 0 }),
    },
    files,
    true,
  )
  await page.waitForTimeout(after * 1000)
  await page.evaluate(
    ({ hash, sunless, long }) => {
      const { joined } = window.renderProbe,
        store = joined.store()
      store.counts = {}
      if (sunless) for (const who of ['sun', 'cast', 'map in parts']) store.deaf.add(who)
      const rows = (window.rows = []),
        begun = performance.now()
      let last = begun,
        longest = 0,
        pictures = 0,
        late = 0
      const tick = (now) => {
        const took = now - last
        last = now
        pictures++
        longest = Math.max(longest, took)
        if (took > 20) late++
        const ms = now - begun
        if (ms - (rows.at(-1)?.ms ?? -Infinity) >= 100) {
          const { rough = 0, plain = 0, seen = 0, missed = 0 } = joined.told() ?? {}
          rows.push({
            ms: Math.round(ms),
            ...{ rough, plain, seen, missed },
            ...{ longest: Math.round(longest), pictures, late },
            queue: store.queue(),
            ...store.waiting?.(),
            sent: Object.fromEntries(
              Object.entries(store.counts).map(([who, { sent }]) => [who, +(sent / 1e6).toFixed(1)]),
            ),
            gone: store.forgotten,
            strain: +store.strain.toFixed(2),
            wide: +store.wide.toFixed(1),
          })
          longest = pictures = late = 0
        }
        if (ms < long) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      location.hash = hash
    },
    { hash: hashOf(spots[place]), sunless: way === 'sunless', long: +option('long', 26000) },
  )
  const from = performance.now(),
    first = brought,
    onLine = []
  const clock = setInterval(
    () => onLine.push([Math.round(performance.now() - from), brought - first]),
    100,
  )
  for (const at of [1000, 3000, 5000]) {
    await wait(Math.max(0, at - (performance.now() - from)))
    await page.screenshot({
      path: `.test/bold/${place}-${way}${after}-${round}-${at / 1000}s.jpg`,
      type: 'jpeg',
      quality: 92,
    })
  }
  await wait(+option('long', 26000) + 300 - (performance.now() - from))
  clearInterval(clock)
  const rows = await page.evaluate(() => window.rows)
  await browser.close()
  writeFileSync(`.test/bold/${place}-${way}${after}-${round}.json`, JSON.stringify({ rows, onLine }))
  // Since when fewer than one in 500 pieces in view were too rough, and none came back.
  const since = (is) => {
    const bad = rows.findLastIndex((row) => !row.seen || !is(row))
    return bad === rows.length - 1 ? '-' : (rows[bad + 1].ms / 1000).toFixed(1)
  }
  const lineAt = (ms) => onLine.findLast(([at]) => at <= ms)?.[1] ?? 0
  // What the picture waits for in each tenth of a second in which it is unfinished.
  const why = { line: 0, readers: 0, card: 0, order: 0 }
  for (const [i, row] of rows.entries()) {
    if (!i || row.rough <= 0.002 * row.seen) continue
    const { ms, queue } = row,
      took = ms - rows[i - 1].ms
    const mbit = ((lineAt(ms) - lineAt(ms - 300)) * 8) / 3e5
    const eye = (row.waits?.eye ?? 0) + (row.comes?.eye ?? 0)
    why[
      row.waits && !eye && !queue.came
        ? 'order'
        : mbit > 0.8 * mbits
          ? 'line'
          : queue.came > 20
            ? 'card'
            : 'readers'
    ] += took / 1000
  }
  const end = rows.at(-1)
  console.log(
    `${place} ${way} ${after} s after the door, ${round}: nothing plain after ${since((r) => r.plain <= 0.002 * r.seen)} s, nothing rough after ${since((r) => r.rough <= 0.002 * r.seen)} s, ` +
      `${(first / 1e6).toFixed(0)} MB before the jump, ${(lineAt(1e9) / 1e6).toFixed(0)} after it (${[1, 3, 5, 10].map((s) => (lineAt(1000 * s) / 1e6).toFixed(0)).join(', ')} at 1, 3, 5, 10 s), ` +
      `to the card ${JSON.stringify(end.sent)}, seconds waited for ${JSON.stringify(Object.fromEntries(Object.entries(why).map(([k, v]) => [k, +v.toFixed(1)])))}, ` +
      `pictures over 20 ms ${rows.reduce((sum, r) => sum + r.late, 0)}, longest ${Math.max(...rows.map((r) => r.longest))} ms`,
  )
}

if (process.argv.includes('--bake')) await bake()
else {
  mkdirSync('.test/bold', { recursive: true })
  for (let round = 1; round <= +option('rounds', 2); round++)
    for (const place of places)
      for (const way of option('ways', 'before,stock,near,all').split(','))
        for (const after of option('after', '5').split(',')) await jump(place, way, round, +after)
}
line.close()
process.exit()
