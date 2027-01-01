// Files that a build packs for the page out of what the bakes write.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

const gate = [0, -220]

/**
 * The stored light of the open air, every second point each way: what polished things mirror needs no more, and
 * the card fills in between. The rooms behind it in src/baked/bounce.bin stay out, as their light is that of the
 * air (src/light/air.ts). Plane by plane, each number as its step from the one before, which packs tighter.
 */
export function thinned(planes, grid) {
  const [nx, ny, main] = grid.counts
  const all = planes.length / 10
  const out = []
  for (let plane = 0; plane < 10; plane++) {
    let last = 0
    for (let z = 0; z < main + 2 * grid.wings; z += 2)
      for (let y = 0; y < ny; y += 2)
        for (let x = 0; x < nx; x += 2) {
          const v = planes[plane * all + (z * ny + y) * nx + x]
          out.push((v - last) & 255)
          last = v
        }
  }
  return Uint8Array.from(out)
}

// The grown trees, with the same byte of every node and of every leaf behind each other. That
// packs a sixth tighter, and nothing is lost (`inRows` in src/plants/treeMesh.ts puts it back).
export function planesOfTrees(plain) {
  const { words, heads, nodes, leaves } = partsOfTrees(plain)
  const first = Buffer.alloc(4)
  // The highest bit says that it is written this way.
  first.writeUInt32LE((words[0] | 0x80000000) >>> 0)
  return Buffer.concat([first, bytes(heads), planes(bytes(nodes), 24), planes(bytes(leaves), 20)])
}
function partsOfTrees(plain) {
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
  return { words, heads, nodes, leaves }
}
const bytes = (list) => Buffer.concat(list.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))
function planes(all, wide) {
  const many = all.length / wide
  const out = new Uint8Array(all.length)
  for (let i = 0; i < all.length; i++) out[(i % wide) * many + Math.floor(i / wide)] = all[i]
  return out
}

/**
 * The trees without their wood, a third of the file. It arrives cut into shapes, and nothing else on a
 * visitor's page asks for it but the pruning, so this says which leaves the pruners left (`readLeaves` in
 * src/plants/treeMesh.ts). `grown` are all forms as that file reads them.
 */
export function leavesOfTrees(plain, grown) {
  const { words, heads, leaves } = partsOfTrees(plain)
  const [cuts, bits] = [[], []]
  const own = grown.map(({ leaves: l }) => Buffer.from(l.buffer, l.byteOffset, l.byteLength))
  const of = leaves.map((l) => Buffer.from(l.buffer, l.byteOffset, l.byteLength))
  const whole = new Set(of.map((all) => own.findIndex((b) => b.equals(all))))
  grown.forEach(({ count }, form) => {
    if (whole.has(form)) return
    // They stand in the same order as on the tree they were cut from.
    const from = of.findIndex((all, t) => {
      const kept = new Uint32Array(Math.ceil(heads[t][1] / 32))
      let next = 0
      for (let i = 0; i < heads[t][1] && next < count; i++)
        if (!all.compare(own[form], 20 * next, 20 * next + 20, 20 * i, 20 * i + 20)) {
          kept[i >> 5] |= 1 << (i & 31)
          next++
        }
      return next === count && bits.push(kept)
    })
    if (from < 0) throw new Error(`No grown tree has all leaves of form ${form}`)
    cuts.push(Uint32Array.of(from, count))
  })
  const first = Uint32Array.of((words[0] | 0xc0000000) >>> 0)
  return Buffer.concat([
    bytes([first, ...heads, Uint32Array.of(cuts.length), ...cuts, ...bits]),
    planes(bytes(leaves), 20),
  ])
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
    async load(id) {
      if (id !== '\0' + name) return
      const whole = join(root, 'src/plants/trees.bin')
      if (!building)
        return `export { default } from ${JSON.stringify(whole + '?url')}
export const whole = undefined`
      const packed = readFileSync(whole)
      const reader = join(root, 'src/plants/treeMesh.ts')
      const mark = createHash('sha256')
        .update(packed)
        .update(`${planesOfTrees}${leavesOfTrees}${partsOfTrees}${planes}`)
        .update(readFileSync(reader))
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const sum = mark.digest('hex').slice(0, 16)
      const [leaves, all] = [`trees-${sum}.bin`, `trees-whole-${sum}.bin`].map((file) =>
        join(store, file),
      )
      if (![leaves, all].every((path) => existsSync(path))) {
        const plain = new Uint8Array(gunzipSync(packed))
        const { readTrees } = await import(pathToFileURL(reader).href)
        writeFileSync(leaves, gzipSync(leavesOfTrees(plain, readTrees(plain.buffer)), { level: 9 }))
        writeFileSync(all, gzipSync(planesOfTrees(plain), { level: 9 }))
      }
      opening.trees = leaves
      return `export { default } from ${JSON.stringify(leaves + '?url&no-inline')}
export { default as whole } from ${JSON.stringify(all + '?url&no-inline')}`
    },
    // Tests plant the trees from the file itself. Nobody who visits asks for that one.
    generateBundle(_, bundle) {
      for (const [key, { originalFileNames }] of Object.entries(bundle))
        if (originalFileNames?.includes('src/plants/trees.bin')) delete bundle[key]
    },
  }
}

export function lightFile() {
  const name = 'virtual:bounce'
  let root
  return {
    name: 'light-file',
    configResolved: (config) => void (root = config.root),
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      const packed = readFileSync(join(root, 'src/baked/bounce.bin'))
      const grid = JSON.parse(readFileSync(join(root, 'src/baked/bounceGrid.json'), 'utf8'))
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const mark = createHash('sha256').update(packed).update(JSON.stringify(grid)).update(`${thinned}`)
      const path = join(store, `air-${mark.digest('hex').slice(0, 16)}.bin`)
      if (!existsSync(path))
        writeFileSync(path, gzipSync(thinned(gunzipSync(packed), grid), { level: 9 }))
      return `export { default } from ${JSON.stringify(path + '?url&no-inline')}`
    },
  }
}

// Trees this near to the gate have their light when the door opens, in metres, and so has everything that
// can be in view through it: so many degrees to either side.
const beside = 250
const aside = 60
const fromTheGate = ([x, z]) => {
  const [across, along] = [x - gate[0], z - gate[1]]
  return (
    Math.hypot(across, along) < beside || Math.abs(Math.atan2(across, along)) * (180 / Math.PI) < aside
  )
}
/** The light on the leaves (src/light/crowns.ts) of some trees only. The first and the third number of each cell
 * are told as what they are more than the second, which packs a fifth tighter. */
export function crownsOf(file, wanted) {
  const whole = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
  const [trees, forms, x, y, z] = new Int32Array(whole, 0, 5)
  const boxes = 20 + 28 * forms
  const places = new Int32Array(whole, boxes, 2 * trees)
  const cells = new Uint8Array(whole, boxes + 8 * trees)
  const some = Array.from({ length: trees }, (_, i) => i).filter((i) =>
    wanted([places[2 * i] / 100, places[2 * i + 1] / 100]),
  )
  const each = x * y * z
  const out = new Uint8Array(boxes + some.length * (8 + 4 * each))
  out.set(new Uint8Array(whole, 0, boxes))
  new DataView(out.buffer).setUint32(0, (some.length | 0x80000000) >>> 0, true)
  new Int32Array(out.buffer, boxes, 2 * some.length).set(
    some.flatMap((i) => [...places.subarray(2 * i, 2 * i + 2)]),
  )
  let to = boxes + 8 * some.length
  for (let k = 0; k < 4; k++)
    for (const i of some)
      for (let n = i * each; n < (i + 1) * each; n++)
        out[to++] = cells[k * trees * each + n] - (k % 2 ? 0 : cells[trees * each + n])
  return { trees: some.length, file: out }
}

export function crownParts() {
  const name = 'virtual:crowns'
  let root, building
  return {
    name: 'crown-parts',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      const { home, crowns } = JSON.parse(readFileSync(join(root, 'src/baked/softLight.json'), 'utf8'))
      if (!building || !crowns) return 'export default []'
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const kept = join(store, crowns)
      if (!existsSync(kept)) {
        const answer = await fetch(home + crowns).catch(() => undefined)
        // Then a visitor gets the file at its home, with all trees at once.
        if (!answer?.ok)
          return (this.warn('The light on the leaves stays in one file'), 'export default []')
        writeFileSync(kept, new Uint8Array(await answer.arrayBuffer()))
      }
      const whole = gunzipSync(readFileSync(kept))
      const mark = createHash('sha256')
        .update(crowns)
        .update(`${crownsOf}${fromTheGate}${beside},${aside}`)
      const stem = join(store, 'crowns-' + mark.digest('hex').slice(0, 16))
      const parts = [fromTheGate, (at) => !fromTheGate(at)].map((wanted, i) => {
        const { trees, file } = crownsOf(whole, wanted)
        writeFileSync(`${stem}-${i}.bin`, gzipSync(file, { level: 9 }))
        return { trees, path: `${stem}-${i}.bin` }
      })
      return `${parts.map(({ path }, i) => `import url${i} from ${JSON.stringify(path + '?url&no-inline')}`).join('\n')}
export default [${parts.map(({ trees }, i) => `{ url: url${i}, trees: ${trees} }`)}]`
    },
  }
}
