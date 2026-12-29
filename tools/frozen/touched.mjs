// What the pictures of a record really read, from the folder run.mjs leaves: node touched.mjs FOLDER > touched.txt
// Prints bytes of vertices, places and pictures; writes FOLDER/touched.json: each piece that is drawn (where its
// vertices begin in the store, how many, the first texels as they lie there, its box in the world), each picture that is
// bound, and the cells of the light volumes in which something that is drawn stands.
import { appendFileSync, openSync, readSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
const dir = process.argv[2]
const F = JSON.parse(readFileSync(join(dir, 'frame.json'))), O = F.objects
const all = openSync(join(dir, 'all'), 'r')
const partsOf = new Map()
for (const p of F.parts) (partsOf.get(p.id) ?? partsOf.set(p.id, []).get(p.id)).push(p)
const bytesOf = new Map()
const sizeOf = (d) => (d.size[Symbol.iterator] ? [...d.size, 1, 1].slice(0, 3) : [d.size.width, d.size.height ?? 1, d.size.depthOrArrayLayers ?? 1])
/** All bytes of a buffer, or of the first layer and largest size of a picture. */
function whole(id) {
  if (bytesOf.has(id)) return bytesOf.get(id)
  const e = O[id], d = e.args[0], ps = partsOf.get(+id) ?? []
  let out
  if (e.kind === 'buffer') { out = new Uint8Array(Math.ceil(d.size / 4) * 4); for (const p of ps) readSync(all, out, p.at, Math.min(p.bytes, out.length - p.at), p.from) }
  else {
    const [w, h] = sizeOf(d), row = w * 16
    out = new Uint8Array(row * h)
    for (const p of ps) if (!p.mip && !p.z) readSync(all, out, p.y * p.row, p.bytes, p.from)
  }
  bytesOf.set(id, out)
  return out
}
const u32 = (id) => { const b = whole(id); return new Uint32Array(b.buffer) }
const f32 = (id) => { const b = whole(id); return new Float32Array(b.buffer) }
const textureOf = (ref) => { let id = ref.$; while (O[id].kind === 'view') id = O[id].by; return id }
const dynamic = (id) => { const l = O[id]; return l?.kind === 'BindGroupLayout' ? [...l.args[0].entries].filter((e) => e.buffer?.hasDynamicOffset).sort((a, b) => a.binding - b.binding).map((e) => e.binding) : [] }
// ---- where two numbers lie in the first block of a program
const sizes = (t) => { let m; if (/^(f32|i32|u32)$/.test(t)) return [4, 4]; if ((m = /^vec(\d)/.exec(t))) return [4 * m[1], +m[1] === 2 ? 8 : 16]; if ((m = /^mat(\d)x(\d)/.exec(t))) return [m[1] * (+m[2] === 2 ? 8 : 16), +m[2] === 2 ? 8 : 16] }
const known = new Map()
function read(code) {
  if (known.has(code)) return known.get(code)
  let r = null
  if (code.includes('joinedCorners_t')) {
    r = { at: {}, bind: {} }
    for (const m of code.matchAll(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var(?:<uniform>)?\s*(\w+)\s*:\s*([^;]+);/g)) {
      r.bind[m[3]] = [+m[1], +m[2]]
      const s = new RegExp(`struct ${m[4]}\\s*\\{([^}]*)\\}`).exec(code)
      if (!s) continue
      let at = 0
      for (const x of s[1].matchAll(/(\w+)\s*:\s*([\w<>, ]+?),?\s*\n/g)) {
        const z = sizes(x[2].trim())
        if (!z) break
        at = Math.ceil(at / z[1]) * z[1]
        r.at[x[1]] = [+m[1], +m[2], at]
        at += z[0]
      }
    }
  }
  known.set(code, r)
  return r
}
// ---- every draw of the last picture
const draws = []
const bound = new Set()
const walk = (cmds, pass) => {
  let pipe, index, kind
  const groups = []
  for (const [n, a, inner] of cmds) {
    if (n === 'setPipeline') pipe = a[0].$
    else if (n === 'setIndexBuffer') { index = a; kind = a[1] }
    else if (n === 'setBindGroup') groups[a[0]] = a[1] ? { id: a[1].$, by: a[2] ?? [] } : undefined
    else if (n === 'executeBundles') for (const b of a[0]) walk(O[b.$].cmds, pass)
    else if (/^draw|^dispatch/.test(n)) {
      const v = [...a]
      let count = v
      if (/Indirect/.test(n)) { const w = u32(v[0].$); count = [...w.subarray(v[1] / 4, v[1] / 4 + 5)] }
      if (/^draw/.test(n) && !(count[0] * (count[1] ?? 1))) continue
      for (const g of groups) if (g) bound.add(g.id)
      if (/^drawIndexed/.test(n)) draws.push({ pipe, index: index[0].$, off: index[2] ?? 0, wide: kind === 'uint32' ? 4 : 2, groups: [...groups], count, pass })
    }
    if (inner) walk(inner, n)
  }
}
for (const [k, a] of F.frames.at(-1)) if (k === 'submit') for (const id of a) walk(O[id].cmds, id)
const find = (d, [g, b]) => {
  const group = d.groups[g], e = O[group.id].args[0], r = [...e.entries].find((x) => x.binding === b).resource
  return { r, dyn: group.by[dynamic(e.layout.$).indexOf(b)] ?? 0 }
}
const number = (d, [g, b, at]) => { const { r, dyn } = find(d, [g, b]); return new Int32Array(whole(r.buffer.$).buffer)[((r.offset ?? 0) + dyn + at) / 4] }
const stores = new Map(), tables = new Map(), pieces = new Map()
const mark = (map, id, from, to) => { const m = map.get(id) ?? map.set(id, new Uint8Array(whole(id).length / 16 + 8)).get(id); m.fill(1, from, to) }
const swaps = { joined: 0, drawn: 0, corners: 0 }
for (const d of draws) {
  const p = O[d.pipe].args[0], code = read(O[p.vertex.module.$].args[0].code)
  swaps.drawn++
  if (!code) continue
  swaps.joined++
  const [n, copies, first, base = 0, one = 0] = d.count, stride = number(d, code.at.joinedStride), shift = number(d, code.at.joinedShift)
  const store = textureOf(find(d, code.bind.joinedCorners_t).r), table = textureOf(find(d, code.bind.joinedTable_t).r)
  const rows = f32(table), order = code.bind.joinedOrder_t && textureOf(find(d, code.bind.joinedOrder_t).r)
  const listed = code.at.listed ? number(d, code.at.listed) : 0
  const b = whole(d.index), list = d.wide === 4 ? new Uint32Array(b.buffer, d.off) : new Uint16Array(b.buffer, d.off, (b.length - d.off) >> 1)
  swaps.corners += n * copies
  const add = (base, instance, from, vertices) => {
    const at = Math.floor(Math.abs(base) + (base < 0 ? 5 : 4) * (instance & 65535))
    mark(tables, table, at, at + (base < 0 ? 5 : 4))
    const key = `${store}:${from}:${at}`
    const e = pieces.get(key) ?? pieces.set(key, { store, from, at, stride, table, most: 0, passes: new Set() }).get(key)
    for (const v of vertices) { mark(stores, store, from + v * stride, from + (v + 1) * stride); if (v > e.most) e.most = v }
    e.passes.add(d.pass)
  }
  if (shift === -1073741824) {
    const slots = f32(textureOf(find(d, code.bind.joinedSlots_t).r)), by = new Map()
    for (let i = first; i < first + n; i++) { const x = list[i] + base; (by.get(x >>> 11) ?? by.set(x >>> 11, new Set()).get(x >>> 11)).add(x & 2047) }
    for (const [slot, vs] of by) if (slots[4 * slot]) add(slots[4 * slot], one, 4 * slots[4 * slot + 1], vs)
  } else {
    const vs = new Set()
    let least = Infinity
    for (let i = first; i < first + n; i++) { const x = list[i] + base; vs.add(x); if (x < least) least = x }
    const own = [...vs].map((v) => v - least)
    for (let c = one; c < one + copies; c++) {
      const k = (c >>> 16) | listed
      const b = shift < 0 ? f32(order)[k - 1 - shift] : rows[shift + k]
      add(b, c, least * stride, own)
    }
  }
}
// ---- boxes, cells, sums
const MB = (n) => (n / 1e6).toFixed(2) + ' MB'
const sum = (m) => m.reduce((s, x) => s + x, 0)
const out = { pieces: [], pictures: [], cells: [] }
const cells = new Set()
for (const e of pieces.values()) {
  const words = u32(e.store), real = f32(e.store), rows = f32(e.table)
  const M = rows.subarray(4 * e.at, 4 * e.at + 12), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]
  for (let v = 0; v <= e.most; v++) {
    const at = 4 * (e.from + v * e.stride), p = [real[at], real[at + 1], real[at + 2]], w = []
    for (let k = 0; k < 3; k++) { w[k] = M[4 * k] * p[0] + M[4 * k + 1] * p[1] + M[4 * k + 2] * p[2] + M[4 * k + 3]; lo[k] = Math.min(lo[k], w[k]); hi[k] = Math.max(hi[k], w[k]) }
    cells.add(w.map((x) => Math.floor(x / 2)).join())
  }
  out.pieces.push({ from: e.from, vertices: e.most + 1, texels: e.stride, first: [...words.subarray(4 * e.from, 4 * e.from + 8)], lo: lo.map((x) => +x.toFixed(2)), hi: hi.map((x) => +x.toFixed(2)), place: [...M].map((x) => +x.toFixed(4)), passes: e.passes.size })
}
out.cells = [...cells]
const seen = new Set()
for (const g of bound) for (const e of O[g].args[0].entries) if (e.resource?.$ && ['view', 'texture'].includes(O[e.resource.$].kind)) seen.add(textureOf(e.resource))
for (const id of seen) { const d = O[id].args[0]; out.pictures.push({ id: +id, format: d.format, size: sizeOf(d), mips: d.mipLevelCount ?? 1, bytes: (partsOf.get(+id) ?? []).reduce((s, p) => s + p.bytes, 0) }) }
writeFileSync(join(dir, 'touched.json'), JSON.stringify(out))
console.log('draws:', JSON.stringify(swaps), 'pieces with their places:', pieces.size, 'pieces alone:', new Set([...pieces.values()].map((e) => e.store + ':' + e.from)).size)
for (const [id, m] of stores) console.log(`store ${id}: ${MB(16 * sum(m))} of ${MB(whole(id).length)} read`)
for (const [id, m] of tables) console.log(`places ${id}: ${MB(16 * sum(m))} of ${MB(whole(id).length)} read`)
console.log('pictures bound:', seen.size, MB(out.pictures.reduce((s, p) => s + p.bytes, 0)), 'of all', Object.values(O).filter((e) => e.kind === 'texture').length)
console.log('cells of 2 m with something drawn in them:', cells.size)

// ---- the same record with nothing in it that the last picture does not read: small.json and small.gz
{
  const need = new Set()
  const plain = (v) => { if (v && typeof v === 'object') { if ('$' in v) see(v.$); else for (const x of Object.values(v)) plain(x) } }
  const cmds = (list) => { for (const [, a, inner] of list) { plain(a); if (inner) cmds(inner) } }
  const see = (id) => { if (need.has(+id)) return; need.add(+id); const e = O[id]; if (e.by) see(e.by); plain(e.args); if (e.cmds) cmds(e.cmds) }
  const last = F.frames.at(-1), used = new Set()
  for (const [k, a] of last) if (k === 'submit') a.forEach(see); else plain(a)
  const G = { ...F, frames: [last], order: F.order.filter((id) => need.has(+id)), objects: Object.fromEntries(Object.entries(O).filter(([id]) => need.has(+id))), parts: [], at: [...F.at] }
  const seeData = (v) => { if (v && typeof v === 'object') { if (typeof v.d === 'number') used.add(v.d); else for (const x of Object.values(v)) seeData(x) } }
  seeData(last)
  const data = readFileSync(join(dir, 'data')), pieces = []
  let to = 0
  G.at = F.at.map(([a, n], i) => { if (!used.has(i)) return [0, 0]; pieces.push(data.subarray(a, a + n)); const r = [to, n]; to += n; return r })
  writeFileSync(join(dir, 'small.data.gz'), gzipSync(Buffer.concat(pieces), { level: 6 }))
  // Which bytes of an index buffer any draw names.
  const ranges = new Map()
  for (const d of draws) { const m = ranges.get(d.index) ?? ranges.set(d.index, []).get(d.index); m.push([d.off + d.count[2] * d.wide, d.off + (d.count[2] + d.count[0]) * d.wide]) }
  const other = new Set()
  for (const id of G.order) if (O[id].kind === 'BindGroup') for (const x of O[id].args[0].entries) if (x.resource?.buffer) other.add(x.resource.buffer.$)
  const file = join(dir, 'small.gz')
  writeFileSync(file, '')
  let from = 0, zipped = 0
  for (const p of F.parts) {
    if (!need.has(p.id)) continue
    const b = Buffer.alloc(p.bytes)
    readSync(all, b, 0, p.bytes, p.from)
    const m = stores.get(p.id) ?? tables.get(p.id) ?? stores.get(String(p.id)) ?? tables.get(String(p.id))
    if (m && !p.mip && !p.z) { const first = (p.y * p.row) / 16; for (let i = 0; i < p.bytes / 16; i++) if (!m[first + i]) b.fill(0, 16 * i, 16 * i + 16) }
    const r = ranges.get(p.id)
    if (r && !other.has(p.id)) { const keep = new Uint8Array(p.bytes); for (const [a, z] of r) keep.fill(1, Math.max(0, a - p.at), Math.max(0, z - p.at)); for (let i = 0; i < p.bytes; i++) if (!keep[i]) b[i] = 0 }
    if (!b.some((x) => x)) continue
    const z = gzipSync(b, { level: 6 })
    appendFileSync(file, z)
    G.parts.push({ ...p, from, zip: [zipped, z.length] })
    from += p.bytes
    zipped += z.length
  }
  writeFileSync(join(dir, 'small.json.gz'), gzipSync(JSON.stringify(G)))
  console.log('small.gz:', MB(zipped), 'for', MB(from), 'in', G.parts.length, 'parts,', G.order.length, 'objects')
  const by = {}
  for (const p of G.parts) { const e = O[p.id], k = e.kind === 'buffer' ? `buffer ${(e.args[0].size / 1e6).toFixed(1)} MB` : `${e.args[0].format} ${sizeOf(e.args[0]).join('x')}`; (by[k] ??= [0, 0, new Set()])[0] += p.zip[1]; by[k][1] += p.bytes; by[k][2].add(p.id) }
  console.log(Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).slice(0, 40).map(([k, [z, n, s]]) => `  ${k} (${s.size}): ${MB(z)} of ${MB(n)}`).join('\n'))
}
