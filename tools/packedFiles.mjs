// The stored light of the whole fair in two files, so that nobody waits at the gate for that of
// distant rooms. src/baked/bounce.bin itself stays as the bake writes it (tools/bounce.py).
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

// Rooms closer to the gate than this, in metres, come at once, and so does the open air as fine as it is.
// Of all beyond, the first file has every second point each way, a seventh of the bytes.
const near = 100
const gate = [0, -220]

/** Which slices of the volume come first and which later, as runs from one to another. */
export function runsOf(grid) {
  const main = grid.counts[2],
    site = main + 2 * grid.wings
  const wide = grid.extent[2] / main
  const fine = Math.min(main, Math.max(1, Math.ceil((gate[1] + near - grid.lower[2]) / wide)))
  const parts = [[[0, fine]], fine < site ? [[fine, site]] : []]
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

// The open air beyond comes in lengths of so many slices, and rooms that stand closer together than this,
// in metres, come in one file.
const length = 90
const together = 60
/**
 * The second of these in smaller files, each with the ground that it lights, `around`: from x and z to x and
 * z. So whoever wants to see one place waits only for its own.
 */
export function farRunsOf(grid) {
  const main = grid.counts[2],
    site = main + 2 * grid.wings
  const wide = grid.extent[2] / main
  const [x, , z] = grid.lower
  const parts = []
  let from = site
  const starts = grid.rooms.map(({ slices }) => (from += slices) - slices)
  for (const [first, end] of runsOf(grid)[1]) {
    for (let at = first; at < Math.min(end, main); at += length) {
      const to = Math.min(end, main, at + length)
      parts.push({ runs: [[at, to]], around: [x, z + at * wide, x + grid.extent[0], z + to * wide] })
    }
    // Both wings go on to the sides of the main block, the eastern one first.
    for (const [at, away] of [
      [main, grid.extent[0]],
      [main + grid.wings, -grid.extent[0]],
    ])
      if (grid.wings && first <= at && end >= at + grid.wings)
        parts.push({
          runs: [[at, at + grid.wings]],
          around: [x + away, z, x + away + grid.extent[0], z + grid.wings * wide],
        })
    grid.rooms.forEach(({ at, size = [0, 0, 0], slices }, i) => {
      if (starts[i] < first || starts[i] >= end) return
      const run = [starts[i], starts[i] + slices]
      const reach = Math.hypot(size[0], size[2]) / 2
      const box = [at[0] - reach, at[2] - reach, at[0] + reach, at[2] + reach]
      const group = parts.find((p) => p.at && Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) < together)
      if (!group) return parts.push({ at, runs: [run], around: box })
      const last = group.runs.at(-1)
      if (last[1] === run[0]) last[1] = run[1]
      else group.runs.push(run)
      group.around = box.map((v, k) => Math[k < 2 ? 'min' : 'max'](v, group.around[k]))
    })
  }
  return parts.map(({ runs, around }) => ({ runs, around: around.map((v) => Math.round(v)) }))
}

/** Slices that the first file has softened: what is beyond in the main block, and both wings. */
export function softOf(grid) {
  const main = grid.counts[2]
  const [[, fine]] = runsOf(grid)[0]
  return [
    [fine, main],
    [main, main + grid.wings],
    [main + grid.wings, main + 2 * grid.wings],
  ].filter(([from, to]) => to > from)
}
/** Every second point of such runs, as steps from one number to the next, plane by plane. */
export function thinned(planes, grid, runs) {
  const [nx, ny] = grid.counts
  const all = planes.length / 10
  const out = []
  for (const [from, to] of runs)
    for (let plane = 0; plane < 10; plane++) {
      let last = 0
      for (let z = from; z < to; z += 2)
        for (let y = 0; y < ny; y += 2)
          for (let x = 0; x < nx; x += 2) {
            const v = planes[plane * all + (z * ny + y) * nx + x]
            out.push((v - last) & 255)
            last = v
          }
    }
  return Uint8Array.from(out)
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
 * src/plants/treeMesh.ts). `grown` are all forms as that file reads them. Leaves are told in steps nobody
 * can see (`stepped`).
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
    planes(stepped(bytes(leaves)), 20),
  ])
}

/**
 * The numbers of a leaf are random, so every bit is paid for on the way, and a grown leaf has more of them
 * than show: half a millimetre for its place, half a degree for its turn. Here a leaf keeps its place to a
 * millimetre, its length to half of one, its two directions to a degree and its light and tone to one in
 * 128. The four depths of sun lose the two bits that no picture reads (`leafTexels` in
 * src/plants/crownNumbers.ts), and stay as bright in the middle.
 */
export function stepped(leaves) {
  const out = Buffer.from(leaves)
  for (let o = 0; o < out.length; o += 20) {
    for (let k = 0; k < 6; k += 2) out.writeInt16LE(4 * Math.round(out.readInt16LE(o + k) / 4), o + k)
    out.writeUInt16LE(8 * Math.round(out.readUInt16LE(o + 6) / 8), o + 6)
    for (const k of [8, 9, 10, 12, 13, 14])
      out.writeInt8(Math.max(-126, Math.min(126, 2 * Math.round(out.readInt8(o + k) / 2))), o + k)
    for (const k of [11, 15]) out[o + k] = Math.min(255, 4 * Math.round(out[o + k] / 4))
    for (let k = 16; k < 20; k++) out[o + k] = (out[o + k] & 252) | 2
  }
  return out
}

/**
 * Where files lie that a build packs and every visit needs, for the head of the page (startsWith.mjs). Those
 * `behind` are part of `scene` too, but nothing waits for them before the bridge stands.
 */
export const opening = { scene: new Set(), behind: new Set(), trees: undefined }

export function treeFile() {
  const name = 'virtual:trees'
  let root, building
  return {
    name: 'tree-file',
    configResolved(config) {
      root = config.root
      // Also for the page that hands its shapes over to be cut, and those that look for them among what was
      // cut: other leaves than a visitor's would not be found, and the door would wait until each was cut anew.
      building =
        config.command === 'build' || process.env.READY_SHAPES === '1' || process.env.MARQUETRY === '1'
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
        .update(`${planesOfTrees}${leavesOfTrees}${stepped}${partsOfTrees}${planes}`)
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
      const soft = softOf(grid)
      const parts = [{ runs: runsOf(grid)[0], soft }, ...farRunsOf(grid)]
      const store = join(root, 'node_modules/.cache/light')
      mkdirSync(store, { recursive: true })
      const mark = createHash('sha256')
        .update(packed)
        .update(JSON.stringify(parts))
        .update(`${cut}${thinned}`)
      const stem = join(store, mark.digest('hex').slice(0, 16))
      let planes
      const files = parts.map(({ runs }, i) => {
        const path = `${stem}-${i}.bin`
        if (!existsSync(path)) {
          planes ??= gunzipSync(packed)
          const some = [cut(planes, grid, runs), i ? new Uint8Array(0) : thinned(planes, grid, soft)]
          writeFileSync(path, gzipSync(Buffer.concat(some), { level: 9 }))
        }
        return path
      })
      return `${files.map((path, i) => `import url${i} from ${JSON.stringify(path + '?url&no-inline')}`).join('\n')}
export default [${parts.map((part, i) => `{ url: url${i}, ...${JSON.stringify(part)} }`)}]`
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
