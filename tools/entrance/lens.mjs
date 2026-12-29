// Finds in a record every number that hangs on the visitor's eye, by the names that the shaders give
// them. No list of draws is needed for that.
import { drawnOf, inverse, seenBy, times } from '../../src/loading/entrance/eye.ts'
import { partOf } from '../../src/loading/entrance/size.ts'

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
    ...code.matchAll(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var<uniform>\s*(\w+)\s*:\s*([^;]+);/g),
  ].map(([, group, binding, name, type]) => ({
    name,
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
function fieldsOf(type, told, own) {
  // A number of its own goes by the name of its block.
  if (/^(vec|f32)/.test(type)) return [{ name: own, type, at: 0, size: room(type, told).size }]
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

/** What the scene tells its clock to (src/app/world.ts), and other single numbers. */
const clocks = new Set(['clock', 'summerTime', 'breeze'])
/** What tells of the size of the picture or the scene, and how many times a part of it. */
const sizes = { dotView: 2, picture: 1, tall: 1, pixels: 1, dots: 1, r: 1 }
/** What the last steps ask about the picture before (src/renderer/steady.ts, contact.ts). */
const lasts = new Set(['fresh', 'rest', 'crisp', 'lapse', 'scarce', 'lacked'])
const numbers = new Set([...clocks, ...Object.keys(sizes), ...lasts, 'slope', 'phase', 'focal'])
for (const name of ['strain', 'near', 'rougher', 'pastSize']) numbers.add(name)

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
          for (const { group, binding, name, type } of told.blocks) {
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
            const key = [step, buffer, at, type, name, told.fields.size, room(type, told).size].join()
            const block = out.get(key) ?? {
              step,
              buffer,
              at,
              draws: 0,
              fields: fieldsOf(type, told, name),
            }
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
export function lensOf({ objects, frame, runs, data, held, size, far = farOf({ objects, frame }) }) {
  const writes = new Map()
  frame.forEach(([name, args], step) => {
    if (name !== 'writeBuffer') return
    const list = writes.get(args[0].$) ?? []
    writes.set(args[0].$, list)
    list.push({ step, at: args[1], run: args[2].d, many: runs[args[2].d][1] })
  })
  /** The bytes of a stretch before a step, and where they are written. */
  const lying = (buffer, at, many, before) => {
    const write = (writes.get(buffer) ?? []).findLast(
      (w) => w.step < before && at >= w.at && at < w.at + w.many,
    )
    if (!write) return { bytes: held(buffer, at, many)?.slice(), place: { id: buffer, at } }
    const from = runs[write.run][0] + at - write.at
    return { bytes: data.slice(from, from + many), place: { run: write.run, at: at - write.at } }
  }
  // Numbers that the card itself puts in place, from a list of what changed (src/marquetry/again.ts).
  const spread = new Map()
  frame.forEach(([name, args], step) => {
    if (name !== 'submit') return
    for (const id of args)
      for (const [, , inner] of objects[id].cmds) {
        if (!inner) continue
        const pipeline = inner.find(([name]) => name === 'setPipeline')?.[1][0].$
        const compute = objects[pipeline]?.args[0].compute
        if (
          !compute ||
          !objects[compute.module.$].args[0].code.includes('numbers[to[i].x]=values[to[i].y]')
        )
          continue
        const { entries } = objects[inner.find(([name]) => name === 'setBindGroup')[1][1].$].args[0]
        const [to, values, numbers] = [0, 1, 2].map(
          (i) => entries.find((e) => e.binding === i).resource.buffer.$,
        )
        const { bytes } = lying(to, 0, objects[to].args[0].size, step)
        const pairs = new Uint32Array(bytes.buffer)
        const words = spread.get(numbers) ?? new Map()
        spread.set(numbers, words)
        for (let i = 0; i < pairs.length; i += 2) {
          const { bytes, place } = lying(values, 4 * pairs[i + 1], 4, step)
          if (place.run !== undefined) words.set(4 * pairs[i], { step, bytes, place })
        }
      }
  })
  const all = blocksOf(objects, frame).map((block) => ({
    ...block,
    fields: block.fields.flatMap((field) => {
      if (!/^(mat[34]|vec[234]|array<vec4)/.test(field.type) && !numbers.has(field.name)) return []
      const at = block.at + field.at
      const { bytes, place } = lying(block.buffer, at, field.size, block.step)
      if (!bytes || bytes.length < field.size) return []
      const words = spread.get(block.buffer)
      let more
      if (words)
        for (let i = 0; 4 * i < field.size; i++) {
          const word = words.get(at + 4 * i)
          if (!word || word.step >= block.step) continue
          bytes.set(word.bytes, 4 * i)
          more ??= [word.place.run, Array(field.size / 4).fill(-1)]
          more[1][i] = word.place.at
        }
      return [{ ...field, place, more, is: [...new Float32Array(bytes.buffer)] }]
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
  // The scene may have fewer dots than the picture, as the last steps are told.
  const last = all.find(({ fields }) =>
    ['lacked', 'pixels'].every((n) => fields.some((f) => f.name === n)),
  )
  const [lacked, pixels] = ['lacked', 'pixels'].map((n) => last?.fields.find((f) => f.name === n).is)
  let across = pixels ? 1 / (1 + lacked[0]) : 1
  // Those numbers are rounded, and just below a whole dot one would be missing.
  while (pixels && drawnOf(size, across).some((n, i) => n < Math.round(1 / pixels[i]))) across += 1e-7
  const eye = { view, lens, size, across }
  const both = [size, drawnOf(size, across)]
  const is = seenBy(eye, eye)
  const whole = ['view', 'lens', 'clip', 'world', 'fromLens', 'fromClip']
  const marks = new Map()
  /** Matrices and planes that hang on no eye that is known here: those of a shadow, or a gap. */
  const others = new Map()
  for (const { fields } of all) {
    // One that its shader has no use for is all nought.
    const own = fields.find((f) => f.name === 'viewMatrix' && f.is.some((x) => x))
    const ours = own
      ? like(own.is, view)
      : fields.some((f) => f.type.startsWith('mat4') && like(f.is, lens))
    // What the chooser asks for this eye, not for the sun or a mirror.
    const rougher = fields.find((f) => f.name === 'rougher' && f.type === 'f32')?.is[0] ?? 1
    const ofEye = like(fields.find((f) => f.name === 'eye')?.is ?? [], is('at'), 1e-5)
    for (const { name, type, place, more, is: was } of fields) {
      let kind
      let of
      if (sizes[name] && type !== 'i32') {
        of = was.map((x, i) => {
          const [side, by] = type === 'f32' ? [1, 1] : [i % 2, sizes[name]]
          return (x && partOf(x, both, side, by)) || null
        })
        kind = of.some((x) => x) && 'dots'
      } else if (lasts.has(name))
        kind =
          type === 'f32' &&
          (name === 'lapse' || fields.some((f) => ['ray', 'back'].includes(f.name))) &&
          name
      else if (name === 'dotGrain') kind = 'grain'
      else if (name === 'focal') kind = like(was, is('focal')) && 'focal'
      else if (name === 'back') kind = fields.some((f) => f.name === 'rest') && 'back'
      // How far one saw then is only known where it is found out anew for each picture.
      else if (name === 'past') kind = far && was.some((x) => x) && 'past'
      else if (name === 'pastSize') kind = far && was[0] && 'half'
      else if (name === 'pastLens') kind = far && was[0] && 'pastAcross'
      else if (['strain', 'near', 'rougher'].includes(name)) kind = ofEye && rougher !== 1 && 'rough'
      else if (type.startsWith('mat4x4')) {
        kind = whole.find((kind) => like(was, is(kind)))
        if (!kind && name === 'modelViewMatrix' && ours) kind = 'stands'
      } else if (type.startsWith('mat3x3')) {
        if (name === 'normalMatrix') kind = ours && 'turns'
        else kind = like(was, is('turned')) && 'turned'
      }
      // They may be wider than the view, to serve while one turns (src/marquetry/serves.ts).
      else if (clocks.has(name)) kind = 'clock'
      else if (name === 'phase') kind = type.startsWith('vec2') && 'drift'
      else if (name === 'slope') kind = ofEye && (rougher === 1 ? 'slope' : 'roughSlope')
      else if (name === 'sides') kind = ofEye && 'sides'
      else if (type.startsWith('vec4') && name === 'lens') kind = like(was, is('across')) && 'across'
      else if (type.startsWith('vec3') && like(was, is('at'), 1e-5)) kind = 'at'
      // With one number more, which stays.
      else if (type.startsWith('vec4') && like(was, is('at'), 1e-5)) kind = 'at'
      else if (type.startsWith('vec4') && like(was, is('ray'))) kind = 'ray'
      else if (type.startsWith('vec2') && like(was, is('flat'), 1e-5)) kind = 'flat'
      else if (type.startsWith('vec') && (name === 'sun' || (name === 'direction' && ours))) kind = 'way'
      if (!kind && /^mat4|^array/.test(type)) others.set(name, (others.get(name) ?? 0) + 1)
      if (kind)
        marks.set(JSON.stringify(place), {
          kind,
          ...place,
          ...(more && { more }),
          ...([
            'stands',
            'turns',
            'way',
            'slope',
            'rough',
            'roughSlope',
            'clock',
            'drift',
            'dots',
          ].includes(kind) && { was }),
          ...(of && { of }),
        })
    }
  }
  // Where it was in the picture before, which is told by what brings a dot back there.
  const back = all.flatMap(({ fields }) => fields).find((f) => f.name === 'back' && f.is.some((x) => x))
  const before = back && [...times(inverse(lens), times(back.is, is('clip')))]
  const seconds = [...marks.values()].find(({ kind }) => kind === 'clock')?.was[0]
  return {
    eye: { ...eye, ...(seconds !== undefined && { seconds }) },
    before,
    marks: [...marks.values()],
    others: Object.fromEntries(others),
  }
}

/** How many dots the scene is drawn with: the only picture with several samples that the canvas comes from. */
export function sceneOf({ objects, frame }) {
  let size
  for (const [name, args] of frame)
    if (name === 'submit')
      for (const id of args)
        for (const [name, [pass]] of objects[id].cmds) {
          const view = name === 'beginRenderPass' && pass.depthStencilAttachment?.view.$
          const own = view && objects[objects[view].by].args[0]
          if (own?.sampleCount > 1) size = own.size.slice(0, 2)
        }
  return size
}
/**
 * The picture of how far one saw the time before, as the steps that choose read it, and the depth of the
 * scene that it is made of.
 */
export function farOf({ objects, frame }) {
  let far
  let depth
  for (const [name, args] of frame)
    if (name === 'submit')
      for (const id of args)
        for (const [name, [pass], inner] of objects[id].cmds) {
          const view = name === 'beginRenderPass' && pass.depthStencilAttachment?.view.$
          // The eye's is the only one with several samples.
          if (view && objects[objects[view].by].args[0].sampleCount > 1) depth = objects[view].by
          if (name !== 'beginComputePass') continue
          const at = inner.find(([name]) => name === 'setPipeline')[1][0].$
          const { code } = objects[objects[at].args[0].compute.module.$].args[0]
          const [, binding] =
            /@binding\((\d+)\)\s*var last\s*:\s*texture_2d<f32>/.exec(
              code.includes('seesPast') ? code : '',
            ) ?? []
          if (!binding) continue
          const group = inner.find(([name]) => name === 'setBindGroup')[1][1].$
          const read = objects[group].args[0].entries.find((e) => e.binding === +binding).resource.$
          const picture = objects[read]?.by
          if (picture && objects[picture].args[0].size[0] > 1) far = picture
        }
  return far && depth && { id: far, depth }
}
/**
 * Pictures that hold what was drawn the time before, each with the one that takes its place the next
 * time: a step draws into one and reads another of the same kind, which nothing has drawn into.
 */
export function lastOf({ objects, frame }) {
  const drawn = new Set()
  const pairs = new Map()
  const pictureOf = (view) => (objects[view]?.kind === 'view' ? objects[view].by : undefined)
  const like = (a, b) =>
    ['size', 'format'].every((k) => `${objects[a].args[0][k]}` === `${objects[b].args[0][k]}`)
  const read = (commands) =>
    commands.flatMap(([name, args]) =>
      name === 'executeBundles'
        ? args[0].flatMap(({ $ }) => read(objects[$].cmds))
        : name === 'setBindGroup' && args[1]
          ? objects[args[1].$].args[0].entries.flatMap(({ resource }) => pictureOf(resource.$) ?? [])
          : [],
    )
  for (const [name, args] of frame) {
    if (name !== 'submit') continue
    for (const id of args)
      for (const [name, [pass], inner] of objects[id].cmds) {
        if (name !== 'beginRenderPass') continue
        const to = pass.colorAttachments.flatMap((a) => (a && pictureOf(a.view.$)) ?? [])
        const depth = pass.depthStencilAttachment && pictureOf(pass.depthStencilAttachment.view.$)
        for (const a of to)
          if (objects[a].kind === 'texture' && objects[a].args[0].format.endsWith('16float'))
            for (const b of read(inner))
              if (b !== a && !drawn.has(b) && objects[b].args[0].usage & 16 && like(a, b))
                pairs.set(b, a)
        for (const a of to) drawn.add(a)
        if (depth) drawn.add(depth)
      }
  }
  // What a later step draws all the same was only read early.
  return [...pairs].filter(([b]) => !drawn.has(b)).map(([b, a]) => [a, b])
}
export { inverse, times }
