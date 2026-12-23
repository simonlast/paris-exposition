// Cuts every shape of the fair when the site is built. The page is opened in a browser,
// joined as for a visitor, and hands over every shape that it would cut (libraryPage.js).
// They are cut here and written to files (src/marquetry/library.ts). So whatever makes or
// changes a shape on the page needs no word about it. The whole fair takes about 10 GB.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readPieces, trimmed } from '../src/marquetry/file.ts'
import { writeLibrary } from '../src/marquetry/library.ts'
import { digest, digestOf, folder, list, root } from './library.mjs'
import { bench, markOf } from './pieces.mjs'
import { nearest, slope } from './reach.mjs'

const megabytes = (n) => (n / 1e6).toFixed(1) + ' MB'
const kinds = {
  Float32Array,
  Uint32Array,
  Uint16Array,
  Int16Array,
  Uint8Array,
  Int8Array,
  Uint8ClampedArray,
}
function unpack(data) {
  const long = data.readUInt32LE(0)
  const lists = data.subarray(4 + long)
  return JSON.parse(data.subarray(4, 4 + long), (_, v) => {
    if (!v?.kind || !kinds[v.kind]) return v
    const bytes = v.length * kinds[v.kind].BYTES_PER_ELEMENT
    return new kinds[v.kind](new Uint8Array(lists.subarray(v.start, v.start + bytes)).buffer)
  })
}

// The page has to make its own shapes here.
process.env.MARQUETRY = ''
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const cutters = bench()
const known = new Map()
const fetched = new Set()
let shapes = 0,
  triangles = 0,
  kept = 0,
  told = 0
async function take(data) {
  const { job, places, mark } = unpack(data)
  const made = await cutters.cut(job)
  shapes++
  triangles += job.count / 3
  kept += +made.kept
  if (Date.now() - told > 20000) {
    told = Date.now()
    say(`${shapes} shapes`)
  }
  // Two shapes that look the same to a page must be the same, but for the last bits of
  // their size and how their corners are kept.
  const name = JSON.stringify(mark)
  const { index } = job
  const all = markOf({ ...job, scale: 0, index: index && Uint32Array.from(index) }, '')
  const other = known.get(name)
  if (!other) known.set(name, { mark, all, cut: made.mark, places: [places], scale: job.scale })
  else if (other.all !== all)
    throw Error(`Two shapes of ${job.count} corners have the mark ${mark.name}`)
  else other.places.push(places)
}
const server = await createServer({
  root,
  logLevel: 'error',
  cacheDir: '.test/library',
  server: { host: 'localhost', hmr: false, watch: null },
  plugins: [
    {
      name: 'shape',
      configureServer: ({ middlewares }) =>
        void middlewares.use('/shape', (request, response) => {
          const parts = []
          request.on('data', (part) => parts.push(part))
          request.on('end', () =>
            take(Buffer.concat(parts)).then(
              () => response.end(),
              (error) => ((response.statusCode = 500), response.end(error.message)),
            ),
          )
        }),
    },
  ],
})
await server.listen()
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : {}),
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.setDefaultTimeout(0)
  page.on('request', (request) => fetched.add('public' + decodeURI(new URL(request.url()).pathname)))
  const crash = new Promise((_, reject) => {
    page.on('pageerror', reject)
    page.on('crash', () => reject(Error('The page ran out of memory')))
  })
  await page.route('**/library.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Shapes</title><canvas id="view" style="width:320px;height:200px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'library.html?gpu&core=new')
  const failed = await Promise.race([
    page.evaluate(() => import('/tools/libraryPage.js').then((m) => m.handOver())),
    crash,
  ])
  for (const error of failed) console.warn('Stays whole:', error)
} finally {
  await browser.close()
}
await cutters.end()
say(
  `${shapes} shapes, ${known.size} of them different, ${(triangles / 1e6).toFixed(1)} million triangles, ${kept} known from before`,
)
// What is finer than anybody can see from where a visitor may go stays out.
let before = 0,
  after = 0
const to = (m, x, y, z) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])
// A ball around all pieces of a shape.
function around({ ball }) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < ball.length; i++) {
    if (i % 4 === 3) continue
    lo[i % 4] = Math.min(lo[i % 4], ball[i])
    hi[i % 4] = Math.max(hi[i % 4], ball[i])
  }
  const middle = lo.map((v, k) => (v + hi[k]) / 2)
  let r = 0
  for (let i = 0; i < ball.length; i += 4)
    r = Math.max(r, Math.hypot(...middle.map((v, k) => ball[i + k] - v)) + ball[i + 3])
  return [...middle, r]
}
function shown(cut, whole, matrices) {
  // A shape that stands in many places is looked at as a whole.
  const many = matrices.length > 4
  const stands = matrices.map((m) => {
    const most = Math.max(...[0, 4, 8].map((k) => Math.hypot(m[k], m[k + 1], m[k + 2])))
    const away = (x, y, z, r) => nearest(...to(m, x, y, z), r * most)
    return { most, away, all: away(...whole) }
  })
  const less = trimmed(cut, (x, y, z, r, error) =>
    stands.some(({ most, away, all }) => {
      const fine = (error * most) / slope
      return all < fine && (many || away(x, y, z, r) < fine)
    }),
  )
  before += cut.body.length
  after += less.body.length
  return less
}
const files = writeLibrary(
  [...known.values()].map(({ mark, cut, places, scale }) => {
    const matrices = places.flatMap((list) =>
      Array.from({ length: list.length / 16 }, (_, i) => list.subarray(16 * i, 16 * i + 16)),
    )
    const all = cutters.read(cut)
    if (!all) return { mark, scale, at: [...matrices[0].subarray(12, 15)] }
    const whole = around(readPieces(all.head))
    return {
      mark,
      scale,
      at: to(matrices[0], ...whole.slice(0, 3)),
      cut: shown(all, whole, matrices),
    }
  }),
)
say(`nobody can see ${megabytes(before - after)} of ${megabytes(before)}`)
rmSync(folder, { recursive: true, force: true })
mkdirSync(folder, { recursive: true })
let bytes = 0
const names = [...files.keys()].map((i) => String(i).padStart(4, '0'))
const waiting = [...files.entries()]
const zip = async () => {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const data = await promisify(gzip)(Buffer.concat(next[1]), { level: 9 })
    names[next[0]] += `-${digest(data).slice(0, 12)}.bin`
    writeFileSync(join(folder, names[next[0]]), data)
    bytes += data.length
    if (!next[0]) say(`the first file has ${megabytes(data.length)}`)
  }
}
await Promise.all(Array.from({ length: 4 }, zip))
say(`${files.length} files, ${megabytes(bytes)}`)
// Everything that the page read, whatever it is. Only the part of Marquetry that draws may
// change without new files: it makes no shape. If it ever did, the page would miss that shape
// by its mark and cut it itself.
const draws = new Set(
  'again blend chooser dots gl glsl kept lists reading ready room sheet shows store support switches webgpu'
    .split(' ')
    .map((name) => `src/marquetry/${name}.ts`),
)
const used = [
  ...new Set([
    ...[...server.environments.client.moduleGraph.idToModuleMap.values()]
      .map(({ file }) => file)
      .filter((file) => file && existsSync(file) && !/node_modules|\.test/.test(file))
      .map((file) => relative(root, file)),
    ...[...fetched].filter((file) => file !== 'public/' && existsSync(join(root, file))),
    ...['cut', 'measure', 'file', 'shape', 'library'].map((name) => `src/marquetry/${name}.ts`),
    'src/fair.ts',
    'src/matches.ts',
    ...['library', 'makeLibrary', 'pieces', 'reach'].map((name) => `tools/${name}.mjs`),
    'package-lock.json',
  ]),
].filter((file) => !draws.has(file))
writeFileSync(list, JSON.stringify(Object.fromEntries(used.map((file) => [file, digestOf(file)]))))
process.exit()
