// What each kind of thing costs by itself: the whole place beside the same place without that kind, on the card, walking and at rest.
//   node tools/audit/kinds.mjs --url=<build> --out=<folder> [--place=moser] [--only=trees,beds] [--rounds=2] [--alone] [--set='{"way":"new"}']
//   node tools/audit/kinds.mjs --url=<build> --out=<folder> --list      the names that kinds.json chooses by, with their triangles
//   node tools/audit/kinds.mjs --beside=<folder of the old>,<folder of the new>
// A kind is a pattern in kinds.json for the name of an object or of what it stands in. What fits none is `rest`. The kind is left
// out when shapes are joined (`leaveOut` in src/marquetry/switches.ts), so each measurement opens the page anew. What a kind hides
// shows once it is gone, so the numbers don't add up to the whole. `--alone` leaves out everything else instead: dearer than in
// the fair, where walls hide much, but it compares two ways to draw one kind best.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const middle = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0 }
const round = (x) => +x.toFixed(2)

/** Which part of the work a step on the card belongs to. `dots` is the size of the picture that the visitor sees. */
export function partOf(name, main) {
  if (/^shows: bare/.test(name)) return 'bare'
  if (/^(shows|pieces|choos|computing)/.test(name)) return 'finding'
  if (/ x4/.test(name)) return name === main ? 'main' : 'mirrors'
  if (/^depth/.test(name)) return 'shadows'
  return 'finishing'
}
/** Milliseconds of each part in a middling picture, from what tools/audit/card.js wrote down. */
export function parts(pictures) {
  const area = (n) => { const m = /(\d+)x(\d+)/.exec(n); return m ? m[1] * m[2] : 0 }
  const rows = []
  for (const { passes } of pictures) {
    const timed = passes.filter((p) => p.length === 3 && p[2] >= p[1])
    if (!timed.length) continue
    const main = timed.map(([n]) => n).filter((n) => / x4/.test(n)).sort((a, b) => area(b) - area(a))[0]
    if (!main) continue
    const row = { all: 0, main: 0, bare: 0, finding: 0, mirrors: 0, shadows: 0, finishing: 0 }
    // The card begins small steps while a large one still runs, and their waiting is no work: each counts from where the last ended.
    let end = 0
    for (const [n, a, b] of [...timed].sort((x, y) => x[2] - y[2])) {
      const own = Math.max(0, b - Math.max(a, end)); end = Math.max(end, b)
      row[partOf(n, main)] += own; row.all += own
    }
    rows.push(row)
  }
  const out = { pictures: rows.length }
  if (rows.length) for (const k of Object.keys(rows[0])) out[k] = round(middle(rows.map((r) => r[k])))
  return out
}
/** What each kind costs: the whole less the place without it. `runs` in the order they were taken. */
export function costs(runs, alone = false) {
  const base = runs.filter((r) => r.kind === (alone ? 'nothing' : 'whole')), out = {}
  const mean = (l, way, k) => l.reduce((s, r) => s + (r[way]?.[k] ?? 0), 0) / l.length
  for (const kind of new Set(runs.map((r) => r.kind))) {
    if (kind === 'whole' || kind === 'nothing') continue
    const own = runs.filter((r) => r.kind === kind); out[kind] = {}
    for (const way of ['walk', 'rest']) {
      const one = (out[kind][way] = {})
      for (const k of ['all', 'main', 'bare', 'finding', 'mirrors', 'shadows', 'finishing', 'triangles']) {
        const d = mean(base, way, k) - mean(own, way, k); one[k] = round(alone ? -d : d)
      }
      // Runs of one thing differ among themselves by so much. A smaller difference says nothing.
      const swing = (l) => { const a = l.map((r) => r[way]?.all ?? 0); return Math.max(...a) - Math.min(...a) }
      one.swing = round(Math.max(swing(base), swing(own)))
    }
  }
  return out
}

async function run() {
  const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
  const has = (name) => process.argv.includes('--' + name)
  if (option('beside')) {
    const [a, b] = option('beside').split(',').map((f) => JSON.parse(readFileSync(join(f, 'kinds.json'), 'utf8')))
    const rows = []
    for (const kind of Object.keys(a.costs)) for (const way of ['walk', 'rest']) {
      const [o, n] = [a.costs[kind][way], b.costs[kind]?.[way]]
      if (n) rows.push({ kind, way, old: o.all, new: n.all, less: round(o.all - n.all), 'more than chance': Math.abs(o.all - n.all) > Math.max(o.swing, n.swing), 'old triangles': o.triangles, 'new triangles': n.triangles })
    }
    console.table(rows)
    return
  }
  const { chromium } = await import('playwright')
  const url = option('url'), out = option('out', '.test/audit/kinds'), rounds = +option('rounds', 2), alone = has('alone')
  if (!url) throw Error('--url=<build> is needed')
  const patterns = JSON.parse(readFileSync(option('kinds', new URL('./kinds.json', import.meta.url)), 'utf8'))
  const only = option('only')?.split(',') ?? [...Object.keys(patterns), 'rest']
  const places = { moser: '0,183.6,-190,1.62,180,-6,0,-1,explore', pool: '0,183.6,-182.9,1.62,268,-12,0,-1,explore', court: '0,-1.15,533.8,1.62,180,-12,0,-1,explore', flight: '0,0.4,-250,45,180,-14,1,-1,explore' }
  const place = places[option('place', 'moser')] ?? option('place')
  const local = '/opt/pw-browsers/chromium', here = existsSync(local), slower = here ? 5 : 1
  const wait = (ms) => new Promise((d) => setTimeout(d, ms))
  mkdirSync(out, { recursive: true })
  const open = async (kind) => {
    const folder = mkdtempSync(join(tmpdir(), 'kinds-'))
    const context = await chromium.launchPersistentContext(folder, {
      viewport: here ? { width: 640, height: 400 } : { width: 1512, height: 982 }, deviceScaleFactor: here ? 1 : 2,
      ...(here ? { executablePath: local, proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined } : { channel: 'chromium' }),
      args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(here ? ['--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--disable-gpu-watchdog'] : ['--use-angle=metal'])],
    })
    const page = context.pages()[0] ?? (await context.newPage())
    page.setDefaultTimeout(9e5)
    page.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)))
    page.on('console', (m) => m.type() !== 'log' && !has('list') && console.log(m.type(), m.text().slice(0, 200)))
    await page.addInitScript(({ patterns, kind, alone, set, list }) => {
      const tests = Object.entries(patterns).map(([k, p]) => [k, new RegExp(p, 'i')])
      const kindOf = (o) => {
        for (let p = o; p; p = p.parent) for (const n of [p.userData?.kind, p.name, p.material?.name]) if (n) for (const [k, t] of tests) if (t.test(n)) return k
        return 'rest'
      }
      const all = (window.kindsSeen = {})
      window.renderProbe = {
        asVisited: true, begin() {}, end() {}, frame() {}, mark() {}, present: (_, t) => (window.kindsTriangles = t),
        // The number of dots is held, or a cheaper picture would only get more of them.
        drawn: 0.354, every: 1,
        leaveOut(o) {
          const k = kindOf(o)
          if (o.isMesh) {
            const g = o.geometry, n = ((g.index ?? g.attributes.position)?.count ?? 0) / 3, many = o.count ?? 1
            const path = []; for (let p = o; p && path.length < 4; p = p.parent) path.push(p.name || p.type)
            const key = list ? `${path.join(' < ')} [${o.material?.name ?? ''}]` : k
            const one = (all[key] ??= { kind: k, meshes: 0, triangles: 0, near: 0 }); one.meshes++; one.triangles += n * many
            if (list) { g.boundingSphere ?? g.computeBoundingSphere(); const e = o.matrixWorld.elements, c = (o.boundingSphere ?? g.boundingSphere)?.center; if (c) { const x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; if (Math.hypot(x - list[0], z - list[1]) < 60) one.near += n * many } }
          }
          if (!kind || kind === 'whole') return false
          return kind === 'nothing' ? true : alone ? k !== kind : k === kind
        },
        ...set,
      }
    }, { patterns, kind, alone, set: JSON.parse(option('set', '{}')), list: has('list') ? place.split(',').slice(1, 3).map(Number) : undefined })
    await page.addInitScript({ content: readFileSync(new URL('./card.js', import.meta.url), 'utf8') })
    await page.goto(url + '#' + place, { waitUntil: 'commit' })
    return { page, close: async () => { await context.close(); rmSync(folder, { recursive: true, force: true }) } }
  }
  const enter = async (page) => {
    await page.waitForSelector('#poster.ready', { state: 'attached' }); await page.click('#poster', { force: true }).catch(() => {})
    await page.waitForSelector('#outlook', { state: 'detached' })
  }
  if (has('list')) {
    // The names are there before anything is drawn, so this works on a slow card too.
    const { page, close } = await open()
    let seen = {}, count = -1, same = 0
    for (let i = 0; i < 100 && same < 6; i++) {
      await wait(5000)
      seen = await page.evaluate(() => window.kindsSeen).catch(() => seen)
      const now = Object.values(seen).reduce((s, o) => s + o.meshes, 0)
      same = now > 0 && now === count ? same + 1 : 0
      count = now
    }
    const rows = Object.entries(seen).sort((a, b) => b[1].near - a[1].near)
    writeFileSync(join(out, 'names.json'), JSON.stringify(rows, null, 1))
    console.log('kind, triangles within 60 m, triangles, objects, name')
    for (const [n, o] of rows.slice(0, 80)) console.log(o.kind.padEnd(8), String(Math.round(o.near)).padStart(10), String(Math.round(o.triangles)).padStart(11), String(o.meshes).padStart(6), n)
    return close()
  }
  const runs = []
  const base = alone ? 'nothing' : 'whole', order = [base, ...only, base]
  // The first page of a build is slower than any after it, so it doesn't count.
  for (const [i, kind] of [base, ...Array.from({ length: rounds }, (_, r) => (r % 2 ? [...order].reverse() : order)).flat()].entries()) {
    const { page, close } = await open(kind)
    try {
      await enter(page); await wait(12000 * slower)
      const take = async (ms, move) => {
        const heard = []; await page.evaluate(() => auditTake())
        const until = Date.now() + ms
        while (Date.now() < until) { if (move) await move(); else await wait(300); heard.push(await page.evaluate(() => window.kindsTriangles ?? 0)) }
        const { pictures } = await page.evaluate(() => auditTake())
        return { ...parts(pictures), triangles: middle(heard) }
      }
      const rest = await take(2000 * slower)
      let left = false
      const walk = await take(5000 * slower, async () => { const key = (left = !left) ? 'a' : 'd'; await page.keyboard.down(key); await wait(600); await page.keyboard.up(key) })
      const one = { kind, rest, walk, left: await page.evaluate(() => window.kindsSeen) }
      if (i) runs.push(one)
      console.log(i ? '' : '(not counted)', kind, 'walking', JSON.stringify(walk), 'at rest', JSON.stringify(rest))
      if (kind !== base && !one.left[kind]) console.log(`NOTHING IS CALLED ${kind}, see --list`)
    } finally { await close() }
    writeFileSync(join(out, 'kinds.json'), JSON.stringify({ url, place, alone, runs, costs: costs(runs, alone) }, null, 1))
  }
  const table = costs(runs, alone)
  console.table(Object.entries(table).flatMap(([kind, w]) => ['walk', 'rest'].map((way) => ({ kind, way, ...w[way] }))))
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await run()
