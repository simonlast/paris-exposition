// The whole fair, put together with the ready-made files of a build and without
// them, must be the same to the last bit. A builder that passes through made() of
// src/loading/workshop/made.ts with a key that leaves something out fails here. So does a
// large shape whose light version is told apart wrongly from the full one.
//   npm run check:ready
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { assemble } from '../tools/assemble.mjs'
import { readyShapes } from '../tools/shapes.mjs'
import { open } from '../src/loading/workshop/stored.ts'

const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '')
const { files, later } = await readyShapes(root)
const sum = ({ array, itemSize, normalized, isFloat16BufferAttribute: half = false }) =>
  createHash('sha1')
    .update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength))
    .digest('base64') +
  itemSize +
  normalized +
  // The same bytes mean other numbers as half floats.
  half
async function build(ready) {
  const server = await createServer({
    root,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'error',
  })
  if (ready) {
    const { receive } = await server.ssrLoadModule('/src/loading/workshop/jobs.ts')
    const { unpack } = await server.ssrLoadModule('/src/loading/workshop/pack.ts')
    const read = async ({ path }) => open(gunzipSync(readFileSync(path)))
    const whole = []
    for (const file of later) whole.push((await read(file)).flatMap(({ pack }) => unpack(pack)))
    for (const file of files)
      for (const result of await read(file))
        receive(result, (note) => {
          const g = whole[note.file][note.at]
          assert.equal(g.attributes.position.count, note.vertices)
          assert.equal((g.index ?? g.attributes.position).count, note.corners)
          return g
        })
  }
  const begun = performance.now()
  const { scene } = await assemble((file) => server.ssrLoadModule('/src/' + file + '.ts'))
  const seconds = ((performance.now() - begun) / 1000).toFixed(1)
  console.log(`${ready ? 'With' : 'Without'} the files: ${seconds} s`)
  scene.updateMatrixWorld(true)
  const parts = []
  scene.traverse((o) => {
    if (!o.geometry) return
    const { attributes, index, drawRange, name } = o.geometry
    const arrays = { ...attributes, index, copies: o.instanceMatrix, colours: o.instanceColor }
    parts.push(
      [
        o.name || name || 'unnamed',
        Object.values(drawRange).join(),
        o.matrixWorld.elements.join(),
        ...Object.entries(arrays).map(([key, a]) => key + (a ? sum(a.data ?? a) : '')),
      ].join(' '),
    )
  })
  await server.close()
  return parts
}
const [plain, ready] = [await build(false), await build(true)]
const other = (a, b) => {
  const known = new Set(b)
  return a.filter((part) => !known.has(part)).map((part) => part.slice(0, 160))
}
assert.deepEqual(other(plain, ready).slice(0, 5), [], 'Parts that the files change')
assert.deepEqual(other(ready, plain).slice(0, 5), [], 'Parts that only the files bring')
assert.equal(ready.length, plain.length)
console.log(`All ${plain.length} parts are the same`)
process.exit()
