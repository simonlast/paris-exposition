// What of the shapes is never chosen around the entrance (around.mjs) is laid aside, so that it takes no
// room when zipped: copies without a size, pieces whose ball is in no view, the rows of the table that place
// those copies, and the vertices and corners of those pieces. What stays of the last lies together.

/** What the steps that choose read and write, by the names they have there. */
export function namesOf(objects, frame) {
  const found = {}
  const lists = new Set()
  const see = (commands, state) => {
    for (const [name, args, inner] of commands) {
      if (inner) see(inner, { groups: [] })
      else if (name === 'setPipeline') state.pipeline = args[0].$
      else if (name === 'setBindGroup') state.groups[args[0]] = args[1]?.$
      else if (/^(draw|dispatch)/.test(name)) {
        const { compute, vertex } = objects[state.pipeline].args[0]
        const { code } = objects[(compute ?? vertex).module.$].args[0]
        const chooses = compute && /\b(seen|places)\b/.test(code)
        for (const [, group, binding, how, name] of code.matchAll(
          /@group\((\d+)\)\s*@binding\((\d+)\)\s*var(?:<storage,\s*(read|read_write)>)?\s*(\w+)\s*:/g,
        )) {
          const resource = objects[state.groups[group]]?.args[0].entries.find(
            (e) => e.binding === +binding,
          )?.resource
          if (!resource) continue
          const id = resource.buffer?.$ ?? objects[resource.$]?.by
          if (compute && how === 'read_write') lists.add(`${name} ${id}`)
          else if (chooses && ['copies', 'pieces', 'places', 'held'].includes(name)) found[name] = id
          else if (vertex && name === 'joinedTable_t') found.table = id
        }
      }
    }
  }
  for (const [name, args] of frame)
    if (name === 'submit') for (const id of args) see(objects[id].cmds, { groups: [] })
  return { found, lists: [...lists].map((l) => l.split(' ')).map(([name, id]) => [name, +id]) }
}
const nowhere = new Uint8Array(Float32Array.of(0, 0, 0, -1e9, 0, 0, 0, 0).buffer)
const has = (bits, i) => (bits[i >> 5] >>> (i & 31)) & 1
const mark = (bits, from, many) => {
  for (let i = from; i < from + many; i++) bits[i >> 5] |= 1 << (i & 31)
}
/** `file` is what around.mjs wrote, `whole(id)` all bytes of a buffer or a picture. */
export function asideOf({ found, objects, whole, file }) {
  const words = new Uint32Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  const copies = words.subarray(1, 1 + words[0])
  const pieces = words.subarray(1 + words[0])
  const dots = (id) => {
    const [w, h] = objects[id].args[0].size
    return { wide: w, bits: new Uint32Array(Math.ceil((w * h) / 32)) }
  }
  // Rows of copies that are used stay, and so do those that belong to no copy. The first three say where a
  // copy stands, which the list of copies says too. So the card fills them in from there.
  const table = dots(found.table)
  const all = whole(found.copies)
  const bases = new Float32Array(all.buffer)
  const rows = new Uint32Array(whole(found.table).buffer)
  const say = new Uint32Array(all.buffer)
  const none = new Uint32Array(table.bits.length)
  const each = (deed) => {
    for (let i = 0; 16 * i < bases.length; i++) {
      const base = bases[16 * i + 13]
      if (base) deed(i, Math.abs(base), base < 0 ? 5 : 4)
    }
  }
  let placed = true
  each((i, at) => {
    for (let k = 0; placed && has(copies, i) && k < 12; k++)
      placed = rows[4 * at + k] === say[16 * i + k]
  })
  each((i, at, many) => {
    mark(none, at, many)
  })
  each((i, at, many) => {
    if (!has(copies, i)) return
    if (!placed) mark(table.bits, at, 3)
    mark(table.bits, at + 3, many - 3)
  })
  for (const [i, unused] of none.entries()) table.bits[i] |= ~unused
  // The pieces that stay move together, four dots at a time as a piece's place is told in fours. All of
  // them would take gigabytes of the card's memory, next to the fair itself.
  const [wide] = objects[found.held].args[0].size
  const lies = new Uint32Array(whole(found.places).buffer)
  const own = new Uint32Array(whole(found.pieces).buffer)
  const was = new Uint32Array(whole(found.held).buffer)
  const many = (i) => own[8 * i + 7] + Math.ceil((own[8 * i + 6] & 65535) / 8)
  const moved = new Uint32Array(lies.length)
  const stays = Array.from({ length: own.length / 8 }, (_, i) => i).filter((i) => has(pieces, i))
  let next = 0
  for (const i of stays) {
    moved[i] = next
    next += Math.ceil(many(i) / 4)
  }
  const high = Math.max(1, Math.ceil((4 * next) / wide))
  const held = { id: found.held, size: [wide, high, 1], bytes: new Uint8Array(16 * wide * high) }
  const now = new Uint32Array(held.bytes.buffer)
  for (const i of stays) now.set(was.subarray(16 * lies[i], 16 * lies[i] + 4 * many(i)), 16 * moved[i])
  /** Lays aside what a part of the record has too much. */
  const laid = (part, bytes) => {
    const buffer = { [found.copies]: [64, copies], [found.pieces]: [32, pieces] }[part.id]
    if (buffer) {
      const [each, bits] = buffer
      for (let i = 0; i < bytes.length / each; i++) {
        if (has(bits, part.at / each + i)) continue
        bytes.fill(0, i * each, (i + 1) * each)
        if (each === 32) bytes.set(nowhere, i * each)
      }
    }
    if (part.id === found.places)
      bytes.set(
        new Uint8Array(moved.buffer, part.at, Math.min(bytes.length, 4 * moved.length - part.at)),
      )
    if (part.id === found.table && !part.mip)
      for (let i = 0; i < bytes.length / 16; i++)
        if (!has(table.bits, part.y * table.wide + i)) bytes.fill(0, 16 * i, 16 * i + 16)
    return bytes
  }
  return { laid, placed, held }
}
