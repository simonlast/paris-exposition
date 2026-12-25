// Cuts trees back from buildings and takes out those whose trunk stands in one.
// Run after a building or a tree has moved: node tools/clearTrees.mjs
// Writes src/baked/treeTrim.json. tools/geometry.mjs fails while anything is left.
import { readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { createServer } from 'vite'
import { allowed, keepsTree, pressed, treeCheck } from '../tests/treesClear.mjs'
import { assemble } from './assemble.mjs'

const file = new URL('../src/baked/treeTrim.json', import.meta.url)
const before = await readFile(file, 'utf8')
await writeFile(file, '[]\n')
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
try {
  const mod = (name) => server.ssrLoadModule('/src/' + name + '.ts')
  const { scene } = await assemble(mod)
  const { standing } = await mod('plants/foliage')
  const { readTrees } = await mod('plants/treeMesh')
  const packed = gunzipSync(await readFile(new URL('../src/plants/trees.bin', import.meta.url)))
  const forms = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))
  const check = treeCheck(scene, forms)
  // The least change that clears the building: narrower, lower, or drawn up
  // over its roof.
  const cuts = []
  for (const height of [1, 0.85, 0.7, 1.15, 1.3])
    for (const width of [1, 0.88, 0.76, 0.64, 0.52, 0.42]) cuts.push([width, height])
  const loss = ([width, height]) => 1 - width + 1.5 * Math.abs(1 - height)
  cuts.sort((a, b) => loss(a) - loss(b))
  const trims = []
  for (const s of standing) {
    if (s.tree.seen || keepsTree(s.tree)) continue
    const whole = check(s)
    if (!whole.pierced && whole.share <= allowed) continue
    let best = [1, 0, 0]
    for (const [width, height] of cuts) {
      const { pierced, share } = check({
        ...s,
        matrix: s.matrix
          .clone()
          .multiply(new T.Matrix4().makeScale(width * height, height, width * height)),
      })
      if (!pierced && share < best[0]) best = [share, width, height]
      if (best[0] <= allowed) break
    }
    const cut = best[0] <= pressed && best.slice(1)
    trims.push([+s.tree.x.toFixed(1), +s.tree.z.toFixed(1), ...(cut || [0, 0])])
    console.log(
      ...trims.at(-1),
      whole.pierced ? 'trunk' : whole.share.toFixed(2),
      whole.indoors ? 'INDOORS' : '',
      cut ? '' : best.join('/'),
      whole.name || '',
    )
  }
  await writeFile(file, '[\n' + trims.map((t) => '  ' + JSON.stringify(t)).join(',\n') + '\n]\n')
  console.log(
    `${standing.length} trees, ${trims.length} cut back, ${trims.filter((t) => !t[2]).length} taken out`,
  )
} catch (error) {
  await writeFile(file, before)
  throw error
} finally {
  await server.close()
}
process.exit()
