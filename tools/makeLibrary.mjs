// Cuts every shape of the fair when the site is built. The page is opened in a browser,
// joined as for a visitor, and hands over every shape that it would cut (libraryPage.js).
// They are cut here and written to files (src/marquetry/library.ts). So whatever makes or
// changes a shape on the page needs no word about it. The whole fair takes about 10 GB.
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync, writeSync } from 'node:fs'
import { availableParallelism, totalmem } from 'node:os'
import { join, relative } from 'node:path'
import { promisify } from 'node:util'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { gzip } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readPieces } from '../src/marquetry/file.ts'
import { blockSize, layOut } from '../src/marquetry/library.ts'
import { cutBefore, fetcher, listOf } from './cutBefore.mjs'
import { digest, digestOf, folder, list, root } from './library.mjs'
import { bench, markOf } from './pieces.mjs'
import { parts, whole as joinedUp } from './light.mjs'
import { pack } from './shapes.mjs'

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
process.env.READY_SHAPES = '1'
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
// The page and what cuts beside it have to fit in the memory of the machine.
const hands = Math.min(availableParallelism() - 1, Math.floor((totalmem() - 10e9) / 3e9))
const home = readFileSync(join(root, 'src/loading/shapesHome.txt'), 'utf8').trim()
const before =
  home &&
  (await cutBefore(fetcher(home), join(root, 'node_modules/.cache/before')).catch(({ message }) =>
    say(`Nothing cut before was found: ${message}`),
  ))
if (before) say(`${before.many} shapes were cut before, somewhere`)
const cutters = bench({ hands: Math.max(1, hands), before: before || undefined })
const known = new Map()
const fetched = new Set()
let shapes = 0,
  triangles = 0,
  kept = 0,
  told = 0
// The copies that arrive are cleared away in time, and not only when memory runs short.
setFlagsFromString('--expose-gc')
const tidy = runInNewContext('gc')
let arrived = 0
function clear(bytes) {
  arrived += bytes
  if (arrived < 5e8) return
  arrived = 0
  tidy()
}
// HAND=file writes down every shape as it came, and ONLY=x,z,x,z takes those of one place alone.
// CUT=no leaves it at that and cuts nothing.
const { HAND, ONLY, CUT } = process.env
const hand = HAND && openSync(HAND, 'w')
async function take(data) {
  clear(data.length)
  // The light of the surfaces is traced from the same shapes (tools/light/surfaces).
  if (hand) {
    const long = Buffer.alloc(8)
    long.writeBigUInt64LE(BigInt(data.length))
    writeSync(hand, long)
    writeSync(hand, data)
  }
  if (CUT === 'no') return { cut: false }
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
  if (!other) {
    const pieces = !!cutters.read(made.mark)
    known.set(name, { mark, all, cut: made.mark, pieces, places: [places] })
  } else if (other.all !== all)
    throw Error(`Two shapes of ${job.count} corners have the mark ${mark.name}`)
  else other.places.push(places)
  return { cut: known.get(name).pieces }
}
// The finished shapes of a job, without the numbers that only their pieces need.
const lean = []
// Those that take the most, for whoever has to find out why.
const heaviest = []
function namesOf({ pack: { arrays, shapes }, made = [], reliefs = [] }, job) {
  const known = new Set()
  return shapes.map(({ name, attributes, index }, k) => {
    let bytes = 0
    const lists = []
    for (const [of, i] of [...attributes, ['corners', index]]) {
      const long = arrays[i]?.array?.byteLength ?? 0
      if (!long || known.has(i)) continue
      known.add(i)
      bytes += long
      lists.push(of)
    }
    const { key } =
      reliefs.find((one) => one.shape === k) ?? made.find((one) => one.shapes.includes(k)) ?? {}
    return {
      bytes,
      text: `job ${job}, ${name || 'without a name'}, ${key ?? 'no key'}: ${lists.join(', ')}`,
    }
  })
}
async function keep(data) {
  clear(data.length)
  const { result, job } = unpack(data)
  heaviest.push(...namesOf(result, job))
  heaviest.sort((a, b) => b.bytes - a.bytes).splice(20)
  lean.push({ job, name: result.made?.[0]?.key ?? '', data: await pack(result) })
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
        Object.entries({ '/shape': take, '/lean': keep }).forEach(([path, does]) =>
          middlewares.use(path, (request, response) => {
            const parts = []
            request.on('data', (part) => parts.push(part))
            request.on('end', () =>
              does(Buffer.concat(parts)).then(
                (answer) => response.end(JSON.stringify(answer ?? null)),
                (error) => ((response.statusCode = 500), response.end(error.message)),
              ),
            )
          }),
        ),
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
    '--js-flags=--expose-gc',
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
  await page.goto(
    server.resolvedUrls.local[0] +
      'library.html?gpu&core=new' +
      (ONLY ? '&only=' + ONLY : '') +
      (CUT === 'no' ? '&shapes' : ''),
  )
  const failed = await Promise.race([
    page.evaluate(() => import('/tools/libraryPage.js').then((m) => m.handOver())),
    crash,
  ])
  for (const error of failed) console.warn('Stays whole:', error)
} finally {
  await browser.close()
}
await cutters.end()
if (CUT === 'no') process.exit()
if (before) before.end()
say(
  `${shapes} shapes, ${known.size} of them different, ${(triangles / 1e6).toFixed(1)} million triangles, ${kept} known from before`,
)
const to = (m, x, y, z) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])
// The middle of all pieces of a shape.
function middleOf({ ball }) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < ball.length; i++) {
    if (i % 4 === 3) continue
    lo[i % 4] = Math.min(lo[i % 4], ball[i])
    hi[i % 4] = Math.max(hi[i % 4], ball[i])
  }
  return lo.map((v, k) => (v + hi[k]) / 2)
}
/** How long a metre of a shape is in its largest copy. */
function largest(places) {
  let most = 0
  for (const m of places)
    for (let i = 0; i < m.length; i += 4)
      if (i % 16 < 12) most = Math.max(most, Math.hypot(m[i], m[i + 1], m[i + 2]))
  return most
}
const { files, begin, where } = layOut(
  [...known.values()].map(({ mark, cut, places }) => {
    const first = places[0],
      scale = largest(places)
    const all = cutters.read(cut)
    if (!all) return { mark, scale, at: [...first.subarray(12, 15)] }
    return { mark, scale, at: to(first, ...middleOf(readPieces(all.head))), cut: all }
  }),
)
rmSync(folder, { recursive: true, force: true })
mkdirSync(folder, { recursive: true })
let bytes = 0
const names = [...files.keys()].map((i) => String(i).padStart(4, '0'))
const zipped = (data) => promisify(gzip)(data, { level: 9 })
const store = (i, data) => {
  names[i] += `-${digest(data).slice(0, 12)}.bin`
  writeFileSync(join(folder, names[i]), data)
  bytes += data.length
}
// Each block is packed by itself, so that a page can fetch those that it needs. One after the
// other they are still a file that any gunzip reads.
const blocks = files.map(() => [])
const waiting = [...files.entries()].slice(1)
const zip = async () => {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const [i, parts] = next,
      whole = Buffer.concat(parts),
      packed = []
    for (let at = 0; at < whole.length; at += blockSize)
      packed.push(await zipped(whole.subarray(at, at + blockSize)))
    blocks[i] = packed.map(({ length }) => length)
    store(i, Buffer.concat(packed))
  }
}
await Promise.all(Array.from({ length: 4 }, zip))
const first = await zipped(Buffer.concat(begin(blocks)))
store(0, first)
say(`the first file has ${megabytes(first.length)}`)
say(`${files.length} files, ${megabytes(bytes)}`)
writeFileSync(
  join(folder, 'cuts.json'),
  JSON.stringify(
    listOf(
      names,
      [...known.values()].map(({ mark, cut }) => [cut, where(mark)]),
    ),
  ),
)
// Now it is known where the pieces are.
mkdirSync(join(folder, 'lean'))
const bundles = []
// Files that load side by side come in any order, and the same fair makes the same files.
lean.sort((a, b) => a.job - b.job || (a.name < b.name ? -1 : 1))
for (const { job, data } of lean) {
  const { result, packed } = parts(data)
  for (const one of result.pack.pieces) {
    one.where = where(one.mark)
    if (!one.where?.length) throw Error('The pieces of a shape are missing')
    delete one.mark
  }
  const bytes = joinedUp({ result, packed })
  let last = bundles.at(-1)
  if (!last || last.size > 3e6) bundles.push((last = { jobs: [], parts: [], size: 0 }))
  // What is not the work of a job comes last and has no number.
  if (job < 1e9) last.jobs.push(job)
  last.parts.push(bytes)
  last.size += bytes.length
}
let small = 0
const leanFiles = []
for (const { jobs, parts } of bundles) {
  const data = await promisify(gzip)(Buffer.concat(parts), { level: 9 })
  const file = digest(data).slice(0, 16) + '.bin'
  writeFileSync(join(folder, 'lean', file), data)
  leanFiles.push({ file, jobs })
  small += data.length
}
// Every visitor waits for these. They once grew from 20 to 63 MB unnoticed, as one search read the
// numbers of all shapes, and once from 9 to 19 MB, as one step rounded the directions of a few hundred.
if (small > 15e6) {
  for (const { bytes, text } of heaviest) console.warn(`${megabytes(bytes)} of ${text}`)
  throw Error(
    `The finished shapes take ${megabytes(small)}. Something on the page reads their numbers, or nothing draws them: see docs/loading.md`,
  )
}
writeFileSync(join(folder, 'lean/list.json'), JSON.stringify(leanFiles))
say(
  `${lean.length} jobs without the numbers of their pieces, ${megabytes(small)} in ${leanFiles.length} files`,
)
// Everything that the page read, whatever it is. Only the part of Marquetry that draws may
// change without new files: it makes no shape. If it ever did, the page would miss that shape
// by its mark and cut it itself.
const draws = new Set(
  'again ahead blend chooser dots gl glsl kept lists reading ready room sheet shows store support switches webgpu'
    .split(' ')
    .map((name) => `src/marquetry/${name}.ts`),
)
const used = [
  ...new Set([
    ...[...server.environments.client.moduleGraph.idToModuleMap.values()]
      .map(({ file }) => file)
      .filter((file) => file && existsSync(file))
      .map((file) => relative(root, file))
      // From the root on, as the whole fair may lie in a folder of such a name.
      .filter((file) => !/node_modules|\.test/.test(file)),
    ...[...fetched].filter((file) => file !== 'public/' && existsSync(join(root, file))),
    ...['cut', 'exposed', 'pairs', 'likeness', 'measure', 'file', 'shape', 'library'].map(
      (name) => `src/marquetry/${name}.ts`,
    ),
    'src/world/fair.ts',
    'src/archive/matches.ts',
    ...['cutBefore', 'library', 'libraryPage', 'light', 'makeLibrary', 'pieces', 'shapes'].map(
      (name) => `tools/${name}.mjs`,
    ),
    'package-lock.json',
  ]),
].filter((file) => !draws.has(file))
// A list without the fair would call its shapes and shadows up to date for ever.
if (!used.includes('src/places/cours/index.ts'))
  throw Error('The files that the shapes come from are not known')
writeFileSync(list, JSON.stringify(Object.fromEntries(used.map((file) => [file, digestOf(file)]))))
process.exit()
