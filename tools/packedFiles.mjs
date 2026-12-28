// The stored light of the whole fair in two files, so that nobody waits at the gate for that of
// distant rooms. src/baked/bounce.bin itself stays as the bake writes it (tools/bounce.py).
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

// Rooms closer to the gate than this, in metres, come at once.
const near = 100
const gate = [0, -220]

/** Which slices of the volume lie in which of the two files, as runs from one to another. */
export function runsOf(grid) {
  const site = grid.counts[2] + 2 * grid.wings
  const parts = [[[0, site]], []]
  let from = site
  for (const { at, slices } of grid.rooms) {
    const part = parts[Math.hypot(at[0] - gate[0], at[2] - gate[1]) < near ? 0 : 1]
    const last = part.at(-1)
    if (last?.[1] === from) last[1] += slices
    else part.push([from, from + slices])
    from += slices
  }
  return parts
}

/** The runs of a volume, with each number as its step from the one before, which packs tighter. */
export function cut(planes, grid, runs) {
  const layer = grid.counts[0] * grid.counts[1]
  const all = planes.length / 10
  const many = runs.reduce((sum, [from, to]) => sum + to - from, 0) * layer
  const out = new Uint8Array(10 * many)
  let to = 0
  for (let plane = 0; plane < 10; plane++) {
    let last = 0
    for (const [from, end] of runs)
      for (let i = plane * all + from * layer; i < plane * all + end * layer; i++) {
        out[to++] = planes[i] - last
        last = planes[i]
      }
  }
  return out
}

// The grown trees, with the same byte of every node and of every leaf behind each other. That
// packs a sixth tighter, and nothing is lost (`inRows` in src/plants/treeMesh.ts puts it back).
export function planesOfTrees(plain) {
  const words = new Uint32Array(plain.buffer, plain.byteOffset, plain.length >> 2)
  const heads = [],
    nodes = [],
    leaves = []
  for (let i = 1; heads.length < words[0];) {
    const [n, count] = words.subarray(i, i + 2)
    heads.push(words.subarray(i, (i += 5)))
    nodes.push(words.subarray(i, (i += 6 * n)))
    leaves.push(words.subarray(i, (i += 5 * count)))
  }
  const bytes = (list) =>
    Buffer.concat(list.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))
  const planes = (all, wide) => {
    const many = all.length / wide
    const out = new Uint8Array(all.length)
    for (let i = 0; i < all.length; i++) out[(i % wide) * many + Math.floor(i / wide)] = all[i]
    return out
  }
  const first = Buffer.alloc(4)
  // The highest bit says that it is written this way.
  first.writeUInt32LE((words[0] | 0x80000000) >>> 0)
  return Buffer.concat([first, bytes(heads), planes(bytes(nodes), 24), planes(bytes(leaves), 20)])
}

/** Where files lie that a build packs and every visit needs, for the head of the page (startsWith.mjs). */
export const opening = { scene: new Set(), trees: undefined }

export function treeFile() {
  const name = 'virtual:trees'
  let root, building
  return {
    name: 'tree-file',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      const whole = join(root, 'src/plants/trees.bin')
      if (!building) return `export { default } from ${JSON.stringify(whole + '?url')}`
      const packed = readFileSync(whole)
      const mark = createHash('sha256').update(packed).update(`${planesOfTrees}`)
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const path = join(store, `trees-${mark.digest('hex').slice(0, 16)}.bin`)
      if (!existsSync(path))
        writeFileSync(path, gzipSync(planesOfTrees(gunzipSync(packed)), { level: 9 }))
      opening.trees = path
      return `export { default } from ${JSON.stringify(path + '?url&no-inline')}`
    },
    // Tests plant the trees from the file itself. Nobody who visits asks for that one.
    generateBundle(_, bundle) {
      for (const [key, { originalFileNames }] of Object.entries(bundle))
        if (originalFileNames?.includes('src/plants/trees.bin')) delete bundle[key]
    },
  }
}

export function lightParts() {
  const name = 'virtual:bounce'
  let root, building
  return {
    name: 'light-parts',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      const whole = join(root, 'src/baked/bounce.bin')
      if (!building)
        return `import url from ${JSON.stringify(whole + '?url')}
export default [{ url }]`
      const packed = readFileSync(whole)
      const grid = JSON.parse(readFileSync(join(root, 'src/baked/bounceGrid.json'), 'utf8'))
      const parts = runsOf(grid)
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const mark = createHash('sha256').update(packed).update(JSON.stringify(parts)).update(`${cut}`)
      const stem = join(store, mark.digest('hex').slice(0, 16))
      let planes
      const files = parts.map((runs, i) => {
        const path = `${stem}-${i}.bin`
        if (!existsSync(path)) {
          planes ??= gunzipSync(packed)
          writeFileSync(path, gzipSync(cut(planes, grid, runs), { level: 9 }))
        }
        return path
      })
      return `${files.map((path, i) => `import url${i} from ${JSON.stringify(path + '?url&no-inline')}`).join('\n')}
export default [${parts.map((runs, i) => `{ url: url${i}, runs: ${JSON.stringify(runs)} }`)}]`
    },
  }
}
