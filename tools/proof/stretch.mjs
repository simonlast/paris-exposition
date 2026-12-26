// The bars of the stretch, measured as a visitor meets them: on a published site, full screen, on a line of
// 100 Mbit/s, from the film of what the page shows. What each number means: docs/proof.md, "The stretch".
//   node tools/proof/stretch.mjs --url=https://…  [--only=visit,early,photos,places,turns,walk,shadows] [--some=3] [--file=others.json]
//   --asks also tells for whom shapes were fetched before the door, and takes stills after it.
//        [--mbits=100] [--ratio=2] [--out=.test/stretch] [--name=54.1]
import { chromium } from 'playwright'
import { createServer, connect } from 'node:net'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
let site = option('url')
if (!site) throw Error('--url= is missing')
const parts = option('only', 'visit,early,photos,places,turns,walk,shadows').split(',')
const ratio = +option('ratio', 2),
  mbits = +option('mbits', 100)
const out = join(option('out', '.test/stretch'), option('name', 'now'))
const { photographs, spots } = JSON.parse(
  readFileSync(option('file', join(import.meta.dirname, 'stretch.json'))),
)
// Others may be named for a verdict: --file= in the form of stretch.json.
const chosen = photographs.slice(0, +option('some', photographs.length))
const size = { width: 1512, height: 982 }
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
mkdirSync(out, { recursive: true })

// The browser can only slow down what the page itself asks for, not its workers. So all of it goes through
// here, and everybody shares one line.
// A build on this computer needs no proxy: the browser asks here as if this were the site.
const own = /\/\/(localhost|127\.)/.test(site) ? new URL(site) : undefined
let brought = 0
const line = createServer((from) => {
  from.once('data', (head) => {
    const [, host, port] = own
      ? [0, own.hostname, own.port]
      : (/^CONNECT ([^ :]+):(\d+)/.exec(head) ?? [])
    if (!host) return from.destroy()
    const to = connect(+port, host, () => {
      if (own) to.write(head)
      else from.write('HTTP/1.1 200 OK\r\n\r\n')
    })
    from.pipe(to)
    to.on('data', (bytes) => {
      brought += bytes.length
      const now = performance.now()
      free = Math.max(free, now) + (bytes.length * 8) / (mbits * 1000)
      if (free - now < 4) return from.write(bytes)
      to.pause()
      setTimeout(() => {
        from.write(bytes)
        to.resume()
      }, free - now)
    })
    to.on('end', () => setTimeout(() => from.end(), Math.max(0, free - performance.now()) + 5))
    for (const [one, other] of [
      [from, to],
      [to, from],
    ])
      one.on('error', () => other.destroy())
    from.on('close', () => to.destroy())
  })
  from.on('error', () => {})
})
let free = 0
await new Promise((done) => line.listen(0, '127.0.0.1', done))
if (own) {
  const here = new URL(site)
  here.hostname = 'localhost'
  here.port = line.address().port
  site = here.href
}

const local = '/opt/pw-browsers/chromium'
const how = {
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
  ...(own ? {} : { proxy: { server: `http://127.0.0.1:${line.address().port}` } }),
}
const browser = await chromium.launch(how)
const results = { site, at: new Date().toISOString(), ratio, mbits, ...size }
const keep = () => writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 1))
const judgeIn = await browser.newContext()
const judge = await judgeIn.newPage()

// What came over the line for the page and its workers, by kind.
const kinds = ['shapes', 'pictures', 'light', 'rest']
const kindOf = (address) => {
  const path = new URL(address).pathname
  if (/\/(light|plates|surfaces|air|sun)\//.test(path)) return 'light'
  if (/\.(webp|jpe?g|png|ktx2)$/.test(path)) return 'pictures'
  return path.endsWith('.bin') ? 'shapes' : 'rest'
}
let came = []
const byKind = () =>
  Object.fromEntries(
    kinds.map((kind) => {
      const some = came.filter((one) => kindOf(one.address) === kind)
      return [kind, +(some.reduce((n, { bytes }) => n + bytes, 0) / 1e6).toFixed(1)]
    }),
  )
/** Each file: when it was there and when it was asked for, in seconds, its kind, bytes, name and which part. */
const filesSince = (begun) =>
  came.map(({ at, asked, address, range, bytes }) => [
    +((at - begun) / 1000).toFixed(2),
    +((asked - begun) / 1000).toFixed(2),
    kindOf(address),
    bytes,
    new URL(address).pathname.split('/').slice(-2).join('/'),
    range,
  ])
function listen(page) {
  page.on('requestfinished', async (request) => {
    const at = Date.now()
    const size = await request.sizes().catch(() => undefined)
    if (size)
      came.push({
        at,
        asked: request.timing().startTime || at,
        address: request.url(),
        range: request.headers().range?.slice(6) ?? '',
        bytes: Math.max(0, size.responseBodySize),
      })
  })
}

const asks = process.argv.includes('--asks')
let doors = 0
const newVisitor = () => browser.newContext({ viewport: size, deviceScaleFactor: ratio })
/** Opens the page. Tells the seconds until one can enter, and until the scene shows. */
async function open(visitor) {
  const page = await visitor.newPage()
  page.setDefaultTimeout(400000)
  listen(page)
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 300)))
  // Who asks for shapes before the door: --asks. Every quarter of a second what each view has got so far.
  if (asks)
    await page.addInitScript(() => {
      const none = () => {}
      const stages = [],
        rows = []
      const now = () => Math.round(performance.now())
      window.asksTold = { stages, rows }
      let seen
      const probe = {
        frame: none,
        present: none,
        end: none,
        begin: (name) => stages.push([now(), name]),
        mark: (name) => stages.push([now(), '= ' + name]),
        set joined(joined) {
          seen = joined
        },
        get joined() {
          return seen
        },
      }
      window.renderProbe = probe
      const timer = setInterval(() => {
        const store = seen?.store()
        if (!store) return
        store.counts ??= {}
        const told = seen.told?.()
        const mb = Object.entries(store.counts).map(([who, { sent, again }]) => [
          who,
          +(sent / 1e6).toFixed(1),
          +(again / 1e6).toFixed(1),
        ])
        rows.push([
          now(),
          told && [told.plain, told.rough, told.missed, told.seen, +told.strain?.toFixed(2)],
          +(store.sent / 1e6).toFixed(1),
          mb,
        ])
        if (rows.length > 400) clearInterval(timer)
      }, 250)
    })
  const begun = performance.now(),
    clock = Date.now(),
    before = brought
  came = []
  await page.goto(site, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  const ready = performance.now()
  const poster = brought - before
  await page.click('#poster')
  // Until then the pictures of the view all round hang before the scene.
  await page.waitForSelector('#outlook', { state: 'detached' })
  const seconds = (at) => +((at - begun) / 1000).toFixed(1)
  const entered = performance.now()
  const all = {
    page,
    told: {
      ready: seconds(ready),
      walks: seconds(entered),
      posterMB: +(poster / 1e6).toFixed(1),
      MB: +((brought - before) / 1e6).toFixed(1),
      ...byKind(),
    },
    files: filesSince(clock),
  }
  if (asks) {
    const visit = ++doors
    writeFileSync(
      join(out, `asks-${visit}.json`),
      JSON.stringify(await page.evaluate(() => window.asksTold)),
    )
    // What may still arrive late: the first seconds after the door.
    for (const after of [0, 500, 1000]) {
      await wait(Math.max(0, entered + after - performance.now()))
      const at = Math.round(performance.now() - entered)
      await page.screenshot({ path: join(out, `door-${visit}-${after}.png`) })
      console.log(`door ${visit}: still for ${after} ms begun at ${at} ms`)
    }
  }
  return all
}
const drawn = (page) =>
  page.evaluate(() => {
    const view = document.querySelector('canvas#view')
    return view.width * view.height
  })
/** Films what the page shows while `does` and for some seconds after. Time counts from when `does` is over. */
async function film(page, does, seconds) {
  const cast = await page.context().newCDPSession(page)
  const frames = []
  cast.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp * 1000, data })
    void cast.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cast.send('Page.startScreencast', { format: 'jpeg', quality: 85 })
  const before = brought
  came = []
  const begun = await does()
  await wait(seconds * 1000)
  // What stands still sends no frame, so the last one is what still shows.
  await cast.send('Page.stopScreencast')
  await cast.detach()
  const all = frames
    .map(({ at, data }) => ({ at: (at - begun) / 1000, data }))
    .filter(({ at }) => at >= 0)
  // Twenty a second say enough, and four once it has had its time.
  let next = 0
  const list = all.filter(({ at }, i) => {
    if (at < next && i < all.length - 1) return false
    next = at + (at < 5 ? 0.045 : 0.245)
    return true
  })
  return {
    frames: list,
    MB: +((brought - before) / 1e6).toFixed(1),
    byKind: byKind(),
    files: filesSince(begun),
    dots: await drawn(page),
  }
}
/**
 * Compares each frame with the last. `off` is the share of the picture that lacks something large: dots of a small copy
 * that differ by over 16 of 255. `soft` is the share of small squares at full size in which the dots differ by over 5 on
 * the mean. What still moves at the end, such as water, is left out of both.
 */
async function compared(frames, box) {
  if (!frames.length) return []
  const run = (list, last) =>
    judge.evaluate(
      async ({ list, last, box, width }) => {
        const side = 32,
          small = 480
        const read = async (data) => {
          const image = await createImageBitmap(
            await (await fetch('data:image/jpeg;base64,' + data)).blob(),
          )
          const scale = image.width / width
          const [x, y, w, h] = [box.x + 2, box.y + 2, box.width - 4, box.height - 4].map((v) =>
            Math.round(v * scale),
          )
          const take = (wide, high) => {
            const c = new OffscreenCanvas(wide, high).getContext('2d', { willReadFrequently: true })
            c.imageSmoothingQuality = 'high'
            c.drawImage(image, x, y, w, h, 0, 0, wide, high)
            return c.getImageData(0, 0, wide, high).data
          }
          return { w, h, full: take(w, h), few: take(small, Math.round((small * h) / w)) }
        }
        const squares = (a, b) => {
          const across = Math.floor(a.w / side),
            down = Math.floor(a.h / side)
          const all = new Float32Array(across * down)
          for (let y = 0; y < down * side; y++)
            for (let x = 0; x < across * side; x++) {
              const i = 4 * (y * a.w + x) + 1
              all[Math.floor(y / side) * across + Math.floor(x / side)] += Math.abs(
                a.full[i] - b.full[i],
              )
            }
          return all.map((v) => v / side ** 2)
        }
        const far = (a, b) => {
          const all = new Uint8Array(a.few.length / 4)
          for (let i = 0; i < all.length; i++)
            all[i] = Math.abs(a.few[4 * i + 1] - b.few[4 * i + 1]) > 16
          return all
        }
        if (last) window.end = { image: await read(last) }
        const { end } = window
        const told = []
        for (const { data, moves } of list) {
          const one = await read(data)
          const s = squares(one, end.image),
            f = far(one, end.image)
          if (moves) {
            end.restless = (end.restless ?? new Uint8Array(s.length)).map((v, i) => v || s[i] > 5)
            end.unsteady = (end.unsteady ?? new Uint8Array(f.length)).map((v, i) => v || f[i])
          }
          const share = (all, skip, over) => {
            let n = 0
            for (let i = 0; i < all.length; i++) if (all[i] > over && !skip?.[i]) n++
            return n / all.length
          }
          told.push({
            soft: share(s, end.restless, 5),
            off: share(f, end.unsteady, 0),
            moving: end.restless ? share(end.restless, undefined, 0) : 0,
          })
        }
        return told
      },
      { list, last, box, width: size.width },
    )
  const last = frames.at(-1)
  // The last second first: it says what never rests.
  const end = frames.filter(({ at }) => at > last.at - 1).slice(-8)
  await run(
    end.map(({ data }) => ({ data, moves: true })),
    last.data,
  )
  const told = []
  for (let i = 0; i < frames.length; i += 6)
    told.push(...(await run(frames.slice(i, i + 6).map(({ data }) => ({ data })))))
  return told.map((one, i) => ({ ...one, at: frames[i].at }))
}
/** From when on all frames stay within that share. */
function since(list, key, most) {
  const late = list.findLastIndex((one) => one[key] > most)
  const at = late + 1 < list.length ? list[late + 1].at : NaN
  return +at.toFixed(2)
}
const save = (name, frames, told) => {
  mkdirSync(join(out, name), { recursive: true })
  const write = ({ at, data }) =>
    writeFileSync(join(out, name, at.toFixed(2).padStart(6, '0') + '.jpg'), data, 'base64')
  // Those that say most: one, two and five seconds after, and the last. And each that changes much.
  const some = new Set([frames.length - 1])
  for (const t of [0.3, 0.5, 1, 2, 3, 5])
    some.add(
      Math.max(
        0,
        frames.findLastIndex(({ at }) => at <= t),
      ),
    )
  told?.forEach(({ off }, i) => i && Math.abs(off - told[i - 1].off) > 0.05 && some.add(i))
  for (const i of some) if (frames[i]) write(frames[i])
}

const poseOf = ({ stop, x, z, y, yaw, pitch }) =>
  `#${[stop ?? 0, x, z, y, yaw, pitch, 1, -1, 'explore'].join(',')}`
const photoOf = (one) => `${poseOf(one)}&match=${one.id}`
const go = (page, hash) => () =>
  page.evaluate((hash) => {
    location.hash = hash
    return Date.now()
  }, hash)
/** Leaps to one place after the other. */
async function leaps(page, hashOf, name, seconds, list = chosen) {
  const rows = []
  for (const one of list) {
    const { frames, MB, byKind, files, dots } = await film(page, go(page, hashOf(one)), seconds)
    const box = await page.locator('canvas#view').boundingBox()
    const told = await compared(frames, box)
    save(join(name, one.id), frames, told)
    writeFileSync(join(out, name, one.id, 'came.json'), JSON.stringify(files))
    const all = Math.round(box.width * ratio) * Math.round(box.height * ratio)
    rows.push({
      id: one.id,
      complete: since(told, 'off', 0.02),
      sharp: since(told, 'soft', 0.01),
      off1: +(100 * (told.findLast(({ at }) => at <= 1)?.off ?? 1)).toFixed(1),
      soft3: +(100 * (told.findLast(({ at }) => at <= 3)?.soft ?? 1)).toFixed(1),
      moving: +(100 * (told[0]?.moving ?? 0)).toFixed(1),
      dots: +(dots / all).toFixed(2),
      MB,
      ...byKind,
      frames: frames.length,
    })
    results[name] = rows
    keep()
  }
  console.log(name)
  console.table(rows)
}
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]

try {
  if (parts.includes('visit')) {
    // Programs that this computer has made before are kept by the system: a new computer takes longer.
    // A profile on disk, as visitors have: a private window forgets most files before the second visit.
    const profile = mkdtempSync(join(tmpdir(), 'stretch-'))
    const visitor = await chromium.launchPersistentContext(profile, {
      ...how,
      viewport: size,
      deviceScaleFactor: ratio,
    })
    const first = await open(visitor)
    await wait(3000)
    await first.page.close()
    const again = await open(visitor)
    results.visit = { newProfile: first.told, again: again.told }
    writeFileSync(
      join(out, 'visit.json'),
      JSON.stringify({ newProfile: first.files, again: again.files }),
    )
    console.log('visit')
    console.table(results.visit)
    keep()
    await visitor.close()
    rmSync(profile, { recursive: true, force: true })
  }
  if (parts.includes('early')) {
    // Whoever has just come in clicks at once.
    for (const one of option('file') ? chosen : chosen.slice(0, 2)) {
      const visitor = await newVisitor()
      const { page } = await open(visitor)
      await leaps(page, one.photo === false ? poseOf : photoOf, `early ${one.id}`, 20, [one])
      await visitor.close()
    }
  }
  for (const [part, hashOf] of [
    ['photos', photoOf],
    ['places', poseOf],
  ]) {
    if (!parts.includes(part)) continue
    const visitor = await newVisitor()
    const { page } = await open(visitor)
    await wait(5000)
    await leaps(page, hashOf, part, 15)
    await leaps(page, hashOf, part + ' again', 8)
    await visitor.close()
  }
  if (parts.includes('turns')) {
    // Whoever stands still, looks behind them and back again finds everything as it was.
    const visitor = await newVisitor()
    const { page } = await open(visitor)
    await wait(5000)
    const store = () =>
      page.evaluate(() => {
        const store = window.renderProbe?.joined?.store?.()
        return store && { sent: store.sent, strain: store.strain, counts: { ...store.counts } }
      })
    // The page turns by 0.19 degrees a dot. As many dots back lead to just where one was.
    const half = Math.round(180 / 0.19)
    const left = Math.round((size.width - half) / 2),
      high = Math.round(size.height / 2)
    const pull = async (from, to) => {
      await page.mouse.move(from, high)
      await page.mouse.down()
      for (let i = 1; i <= 50; i++) {
        await page.mouse.move(Math.round(from + ((to - from) * i) / 50), high)
        await wait(20)
      }
      await page.mouse.up()
    }
    results.turns = []
    for (const spot of spots.filter(({ walk }) => walk))
      for (const stays of [0, 2000, 10000]) {
        await go(page, poseOf(spot))()
        await wait(15000)
        const still = async () =>
          (await page.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')
        const before = await still()
        const begun = await store()
        const { frames, MB, byKind } = await film(
          page,
          async () => {
            await pull(left, left + half)
            await wait(stays)
            await pull(left + half, left)
            return page.evaluate(() => Date.now())
          },
          8,
        )
        const ended = await store()
        const end = await still()
        const box = await page.locator('canvas#view').boundingBox()
        // Against how it looked before, not against how it ends.
        const last = (frames.at(-1)?.at ?? 0) + 0.01
        const told = (
          await compared([...frames, { at: last, data: end }, { at: last + 0.01, data: before }], box)
        ).slice(0, -1)
        const name = join('turns', `${spot.name} ${stays / 1000}s`)
        save(name, [...frames, { at: last, data: end }], told)
        writeFileSync(join(out, name, 'before.jpg'), before, 'base64')
        const share = (key, i) => +(100 * (told.at(i)?.[key] ?? 1)).toFixed(1)
        const best = Math.max(0.01, 1.2 * (told.at(-1)?.soft ?? 0))
        results.turns.push({
          place: spot.name,
          stays: stays / 1000,
          off: share('off', 0),
          soft: share('soft', 0),
          softAtEnd: share('soft', -1),
          whole: since(told, 'off', 0.02),
          asBefore: since(told, 'soft', best),
          MB,
          shapes: byKind.shapes,
          toCard: begun && ended ? Math.round((ended.sent - begun.sent) / 1e6) : undefined,
          strain: ended?.strain,
        })
        if (ended) writeFileSync(join(out, name, 'store.json'), JSON.stringify({ begun, ended }))
        keep()
      }
    console.log('turns')
    console.table(results.turns)
    await visitor.close()
  }
  if (parts.includes('walk')) {
    const visitor = await newVisitor()
    const { page } = await open(visitor)
    const up = await page.evaluate(() => (/Mac|iP(hone|ad)/.test(navigator.platform) ? 1 : -1))
    const wheel = async (way, times) => {
      for (let i = 0; i < times; i++) {
        await page.mouse.wheel(0, way * up * 60)
        await wait(30)
      }
    }
    // Along the way: walk, rise, fly on, come down.
    async function goes() {
      await page.keyboard.down('w')
      await wait(5000)
      await page.keyboard.up('w')
      await wait(1000)
      await wheel(1, 50)
      await page.keyboard.down('w')
      await wait(3000)
      await page.keyboard.up('w')
      await wheel(-1, 60)
      return page.evaluate(() => Date.now())
    }
    results.walk = []
    for (const spot of spots.filter(({ walk }) => walk)) {
      const begin = async (ms) => {
        await go(page, poseOf(spot))()
        await wait(ms)
        await page.mouse.move(size.width / 2, size.height / 2)
      }
      // Once without the film, as filming takes time itself.
      await begin(5000)
      await page.evaluate(() => {
        const seen = (window.seen = { gaps: [], sizes: [], on: true })
        const view = document.querySelector('canvas#view')
        let last = performance.now()
        const next = (now) => {
          seen.gaps.push(now - last)
          last = now
          const many = view.width * view.height
          if (seen.sizes.at(-1)?.[1] !== many) seen.sizes.push([Date.now(), many])
          if (seen.on) requestAnimationFrame(next)
        }
        requestAnimationFrame(next)
      })
      const stopped = await goes()
      await wait(2000)
      const { gaps, sizes } = await page.evaluate(() => ((window.seen.on = false), window.seen))
      const all = size.width * size.height * ratio ** 2
      // The size it had when it stopped, and each after that.
      const later = sizes.slice(
        Math.max(
          0,
          sizes.findLastIndex(([at]) => at <= stopped),
        ),
      )
      const full = later.find(([, many]) => many >= 0.98 * all)
      const sorted = [...gaps].sort((a, b) => a - b)
      const { frames } = await (await begin(5000), film(page, goes, 5))
      const box = await page.locator('canvas#view').boundingBox()
      const told = await compared(frames, box)
      save(join('walk', spot.name), frames, told)
      results.walk.push({
        place: spot.name,
        // A screen of 60 pictures a second shows one each 16.7 ms, told with some jitter.
        smooth: +((100 * gaps.filter((ms) => ms < 18).length) / gaps.length).toFixed(1),
        middle: +middle(gaps).toFixed(1),
        late95: +sorted[Math.floor(0.95 * sorted.length)].toFixed(1),
        over50: gaps.filter((ms) => ms > 50).length,
        longest: Math.round(sorted.at(-1)),
        frames: gaps.length,
        dotsMoving: +(Math.min(...sizes.map(([, many]) => many)) / all).toFixed(2),
        allDotsAfter: full ? +(Math.max(0, full[0] - stopped) / 1000).toFixed(2) : 'never',
        sharpAfter: since(told, 'soft', 0.01),
      })
      keep()
    }
    console.log('walk')
    console.table(results.walk)
    await visitor.close()
  }
  if (parts.includes('shadows')) {
    // The same patch of ground from four distances, always along the same line.
    const visitor = await newVisitor()
    const { page } = await open(visitor)
    const metres = [2, 6, 20, 40],
      wide = 1.2
    results.shadows = []
    for (const spot of spots)
      for (const aside of [-3, 0, 3]) {
        const patches = []
        for (const far of metres) {
          const off = far * Math.SQRT1_2
          const pose = { x: spot.x + aside, z: spot.z + off, y: off, yaw: 0, pitch: -45 }
          await go(page, poseOf(pose))()
          await wait(5000)
          const data = (await page.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')
          const file = `${spot.name} ${aside} ${far}m.jpg`
          mkdirSync(join(out, 'shadows'), { recursive: true })
          writeFileSync(join(out, 'shadows', file), data, 'base64')
          patches.push(
            await judge.evaluate(
              async ({ data, side }) => {
                const image = await createImageBitmap(
                  await (await fetch('data:image/jpeg;base64,' + data)).blob(),
                )
                const c = new OffscreenCanvas(24, 24).getContext('2d')
                c.imageSmoothingQuality = 'high'
                const long = side * image.height
                c.drawImage(
                  image,
                  (image.width - long) / 2,
                  (image.height - long) / 2,
                  long,
                  long,
                  0,
                  0,
                  24,
                  24,
                )
                return [...c.getImageData(0, 0, 24, 24).data].filter((_, i) => i % 4 === 1)
              },
              // The view is 55 degrees high.
              { data, side: wide / (2 * far * Math.tan((27.5 * Math.PI) / 180)) },
            ),
          )
        }
        const mean = patches.map((p) => p.reduce((n, v) => n + v, 0) / p.length)
        results.shadows.push({
          place: `${spot.name} ${aside}`,
          ...Object.fromEntries(metres.map((m, i) => [`${m} m`, Math.round(mean[i])])),
          spread: Math.round(Math.max(...mean) - Math.min(...mean)),
        })
        keep()
      }
    console.log('shadows, brightness of the same patch out of 255')
    console.table(results.shadows)
    await visitor.close()
  }
} finally {
  keep()
  await browser.close()
  line.close()
}
console.log(`Pictures and results.json in ${out}`)
process.exit()
