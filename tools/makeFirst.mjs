// Puts what the view from the entrance needs into one file, when the site is built
// (src/marquetry/first.ts). Nothing is drawn, but the card chooses the pieces as for a visitor.
// Needs the shapes of makeLibrary.mjs. A small shadow map or missing shaders do not matter.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { writeFirst } from '../src/marquetry/first.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { digest, folder, root } from './library.mjs'
import { visit } from './visit.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_FIRST = '1'
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
// What stands after this line would also leave out the choosing.
const [pretend, rest] = readFileSync(join(root, 'tools/pretend.js'), 'utf8').split('// Nor does anyone')
if (!rest) throw Error('Cannot tell drawing from choosing in tools/pretend.js')
const shapes = await visit({
  module: '/tools/firstPage.js',
  call: 'handOver',
  // Pictures would take gigabytes here, and choosing needs none.
  before:
    pretend +
    ";for (const name of ['writeTexture', 'copyExternalImageToTexture']) GPUQueue.prototype[name] = none",
  word: 'first',
  say,
  // The page of a laptop, as many dots as the scene ever draws while walking.
  width: 1440,
  height: 900,
  fine: 2,
})
const files = readdirSync(folder)
  .filter((file) => file.endsWith('.bin'))
  .sort()
const start = new Uint8Array(gunzipSync(readFileSync(join(folder, files[0]))))
const library = await openLibrary(async () => start)
const long = library.packed
const wanted = new Map()
for (const { where, steps } of shapes) {
  const { at, begin } = readPieces(library.at(where).head)
  for (const s of steps)
    for (const [file, block] of library.blocksOf(where, at[begin[s]], at[begin[s + 1]]))
      wanted.set(`${file} ${block}`, [file, block])
}
const read = new Map()
const blocks = [...wanted.values()]
  .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  .map(([file, block]) => {
    if (!read.has(file)) read.set(file, readFileSync(join(folder, files[file])))
    const from = long[file].slice(0, block).reduce((a, b) => a + b, 0)
    return [file, block, read.get(file).subarray(from, from + long[file][block])]
  })
const all = writeFirst(new Map(shapes.map(({ where, steps }) => [where[0], steps])), blocks)
mkdirSync(join(folder, 'first'), { recursive: true })
writeFileSync(join(folder, 'first', `${digest(all).slice(0, 12)}.bin`), all)
say(
  `${shapes.length} shapes, ${shapes.reduce((n, { steps }) => n + steps.length, 0)} steps, ${blocks.length} blocks, ${(all.length / 1e6).toFixed(1)} MB`,
)
process.exit()
