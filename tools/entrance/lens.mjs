// Finds in a record every number that hangs on the visitor's eye, by the names that the shaders give
// them. No list of draws is needed for that.
import { inverse, seenBy, times } from '../../src/loading/entrance/eye.ts'

const structs = new Map()
function structsOf(code) {
  if (structs.has(code)) return structs.get(code)
  const all = new Map()
  for (const [, name, body] of code.matchAll(/struct\s+(\w+)\s*\{([^}]*)\}/g)) {
    const fields = []
    const plain = body.replaceAll(/\/\/.*/g, '')
    for (const part of plain.split(/,(?![^<]*>)/)) {
      const field = /(?:@\w+(?:\([^)]*\))?\s*)*(\w+)\s*:\s*([\s\S]+)/.exec(part.trim())
      if (field) fields.push([field[1], field[2].replaceAll(/\s/g, '')])
    }
    all.set(name, fields)
  }
  const blocks = [
    ...code.matchAll(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var<uniform>\s*\w+\s*:\s*([^;]+);/g),
  ].map(([, group, binding, type]) => ({
    group: +group,
    binding: +binding,
    type: type.replaceAll(/\s/g, ''),
  }))
  const counts = new Map(
    [...code.matchAll(/const\s+(\w+)[^=]*=\s*(\d+)u?;/g)].map(([, name, many]) => [name, +many]),
  )
  const told = { all, blocks, counts, fields: new Map() }
  structs.set(code, told)
  return told
}
const up = (x, by) => Math.ceil(x / by) * by
/** How much room a type takes, by the rules of WGSL. */
function room(type, told) {
  let m
  if (/^(f32|i32|u32)$/.test(type)) return { size: 4, align: 4 }
  if ((m = /^vec(\d)(?:<\w+>|[fiu])$/.exec(type))) return { size: 4 * m[1], align: +m[1] === 2 ? 8 : 16 }
  if ((m = /^mat(\d)x(\d)(?:<\w+>|f)$/.exec(type))) {
    const align = +m[2] === 2 ? 8 : 16
    return { size: m[1] * align, align }
  }
  if ((m = /^array<(.*),(\w+)>$/.exec(type))) {
    const one = room(m[1], told)
    const many = told.counts.get(m[2]) ?? parseInt(m[2])
    const stride = up(one.size, one.align)
    return { size: stride * many, align: one.align, stride, many, of: m[1] }
  }
  let at = 0
  let align = 4
  const list = []
  for (const [name, of] of told.all.get(type)) {
    const own = room(of, told)
    at = up(at, own.align)
    list.push([name, of, at])
    at += own.size
    align = Math.max(align, own.align)
  }
  return { size: up(at, align), align, list }
}
function fieldsOf(type, told) {
  if (!told.fields.has(type)) {
    const out = []
    const go = (type, at, name) => {
      const own = room(type, told)
      if (own.list) for (const [n, of, from] of own.list) go(of, at + from, name ? `${name}.${n}` : n)
      else if (own.of && !own.of.startsWith('vec4'))
        for (let i = 0; i < own.many; i++) go(own.of, at + i * own.stride, name)
      else out.push({ name: name.split('.').at(-1), type, at, size: own.size })
    }
    go(type, 0, '')
    told.fields.set(type, out)
  }
  return told.fields.get(type)
}

/** Every block of numbers that a picture reads: the buffer, where in it, and before which step. */
function blocksOf(objects, frame) {
  const out = new Map()
  const see = (step, commands, state) => {
    for (const [name, args, inner] of commands) {
      if (inner) see(step, inner, { groups: [] })
      else if (name === 'executeBundles')
        for (const { $ } of args[0]) see(step, objects[$].cmds, { groups: [] })
      else if (name === 'setPipeline') state.pipeline = objects[args[0].$].args[0]
      else if (name === 'setBindGroup') state.groups[args[0]] = args[1] && [args[1].$, args[2] ?? []]
      else if (/^(draw|dispatch)/.test(name)) {
        const { vertex, fragment, compute } = state.pipeline
        for (const stage of [vertex, fragment, compute]) {
          if (!stage) continue
          const told = structsOf(objects[stage.module.$].args[0].code)
          for (const { group, binding, type } of told.blocks) {
            if (!state.groups[group]) continue
            const [id, moved] = state.groups[group]
            const { entries, layout } = objects[id].args[0]
            const resource = entries.find((e) => e.binding === binding)?.resource
            const buffer = resource?.buffer?.$
            if (!buffer) continue
            const own = objects[layout.$]
            const moving =
              own.kind === 'BindGroupLayout'
                ? own.args[0].entries
                    .filter((e) => e.buffer?.hasDynamicOffset)
                    .map((e) => e.binding)
                    .sort((a, b) => a - b)
                : []
            const at = (resource.offset ?? 0) + (moved[moving.indexOf(binding)] ?? 0)
            const key = [step, buffer, at, type, told.fields.size, room(type, told).size].join()
            const block = out.get(key) ?? { step, buffer, at, draws: 0, fields: fieldsOf(type, told) }
            block.draws++
            out.set(key, block)
          }
        }
      }
    }
  }
  frame.forEach(([name, args], step) => {
    if (name === 'submit') for (const id of args) see(step, objects[id].cmds, { groups: [] })
  })
  return [...out.values()]
}
const like = (a, b, by = 2e-4) =>
  a.length >= b.length && [...b].every((x, i) => Math.abs(a[i] - x) <= by * Math.max(1, Math.abs(x)))

/**
 * The eye of the record's last picture, and a mark for every number that hangs on it. `runs` says
 * where each run of numbers lies in `data`, `held(id, at, many)` what a buffer held before.
 */
export function lensOf({ objects, frame, runs, data, held }) {
  const writes = new Map()
  frame.forEach(([name, args], step) => {
    if (name !== 'writeBuffer') return
    const list = writes.get(args[0].$) ?? []
    writes.set(args[0].$, list)
    list.push({ step, at: args[1], run: args[2].d, many: runs[args[2].d][1] })
  })
  const all = blocksOf(objects, frame).map((block) => ({
    ...block,
    fields: block.fields.flatMap((field) => {
      if (!/^(mat[34]|vec[34]|array<vec4)/.test(field.type)) return []
      const at = block.at + field.at
      const write = (writes.get(block.buffer) ?? []).findLast(
        (w) => w.step < block.step && at >= w.at && at < w.at + w.many,
      )
      let bytes
      if (write) {
        const from = runs[write.run][0] + at - write.at
        bytes = data.slice(from, from + field.size)
      } else bytes = held(block.buffer, at, field.size)?.slice()
      if (!bytes || bytes.length < field.size) return []
      const place = write ? { run: write.run, at: at - write.at } : { id: block.buffer, at }
      return [{ ...field, place, is: [...new Float32Array(bytes.buffer)] }]
    }),
  }))
  // The visitor's eye is the one that most draws see with.
  const votes = new Map()
  for (const { fields, draws } of all) {
    const view = fields.find((f) => f.name === 'viewMatrix')?.is
    const lens = fields.find((f) => f.name === 'projectionMatrix')?.is
    if (!view || !lens || lens[11] !== -1) continue
    const key = [...view, ...lens].join()
    const one = votes.get(key) ?? { many: 0, view, lens }
    one.many += draws
    votes.set(key, one)
  }
  const [{ view, lens }] = [...votes.values()].sort((a, b) => b.many - a.many)
  const eye = { view, lens }
  const is = seenBy(eye, eye)
  const whole = ['view', 'lens', 'clip', 'world', 'fromLens', 'fromClip']
  const marks = new Map()
  for (const { fields } of all) {
    const own = fields.find((f) => f.name === 'viewMatrix')
    const ours = own
      ? like(own.is, view)
      : fields.some((f) => f.type.startsWith('mat4') && like(f.is, lens))
    for (const { name, type, place, is: was } of fields) {
      let kind
      if (name === 'past') kind = was.some((x) => x) && 'past'
      else if (type.startsWith('mat4x4')) {
        kind = whole.find((kind) => like(was, is(kind)))
        if (!kind && name === 'modelViewMatrix' && ours) kind = 'stands'
      } else if (type.startsWith('mat3x3')) kind = name === 'normalMatrix' && ours && 'turns'
      else if (name === 'sides') kind = like(was, is('sides').slice(0, 16), 2e-3) && 'sides'
      else if (type.startsWith('vec3') && like(was, is('at'), 1e-5)) kind = 'at'
      else if (type.startsWith('vec') && (name === 'sun' || (name === 'direction' && ours))) kind = 'way'
      if (kind)
        marks.set(JSON.stringify(place), {
          kind,
          ...place,
          ...(['stands', 'turns', 'way'].includes(kind) && { was }),
        })
    }
  }
  return { eye, marks: [...marks.values()] }
}
export { inverse, times }
