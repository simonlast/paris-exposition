// What of a picture has to be drawn again for the next one. The page also looks ahead in it, reads back
// what the card has found, and mends a square of the sun's shadows or of what windows mirror. None of
// that is seen from the entrance: what came of it stands in the record.

const write =
  /@group\((\d+)\)\s*@binding\((\d+)\)\s*var(?:<storage,\s*read_write>\s*(\w+)|\s*(\w+)\s*:\s*texture_storage_\w+)/g
/** What only tells the page which shapes to fetch. */
const asks = new Set(['marks', 'needs'])
/** What one step hands to the next, written whole each time. */
const handed = new Set(['list', 'work'])
const any = /@group\((\d+)\)\s*@binding\((\d+)\)\s*var/g

/**
 * The commands of a picture without what leads neither to the canvas nor to the next picture, and all
 * things that they name. `keeps` are pictures that the player itself reads, `sizes` those of the window
 * and the scene.
 */
export function neededOf({ objects, frame, keeps = [], sizes = [] }) {
  const at = (view) => (objects[view].kind === 'view' ? objects[view].by : view)
  const codes = new Map()
  const bindings = (module, all) => {
    const key = `${module} ${all}`
    if (!codes.has(key))
      codes.set(
        key,
        [...objects[module].args[0].code.matchAll(all ? any : write)].map((m) => [
          +m[1],
          +m[2],
          m[3] ?? m[4],
        ]),
      )
    return codes.get(key)
  }
  /** What a command reads and writes. */
  function told([name, args, inner]) {
    const reads = new Set()
    const writes = new Set()
    const whole = new Set()
    if (!inner) {
      if (name === 'clearBuffer') writes.add(args[0].$)
      else if (name === 'copyBufferToBuffer') {
        reads.add(args[0].$)
        writes.add((args.length > 3 ? args[2] : args[1]).$)
      } else if (name === 'copyTextureToTexture') {
        reads.add(args[0].texture.$)
        writes.add(args[1].texture.$)
      } else return
      return { reads, writes }
    }
    const [pass = {}] = args
    let mends = name === 'beginRenderPass'
    for (const a of [...(pass.colorAttachments ?? []), pass.depthStencilAttachment]) {
      if (!a) continue
      const id = at(a.view.$)
      writes.add(id)
      if (a.resolveTarget) writes.add(at(a.resolveTarget.$))
      if ((a.loadOp ?? a.depthLoadOp) === 'load') reads.add(id)
      else mends = false
    }
    const groups = []
    const see = (commands, state) => {
      for (const [name, args] of commands) {
        if (name === 'executeBundles') for (const { $ } of args[0]) see(objects[$].cmds, {})
        else if (name === 'setPipeline') state.pipeline = objects[args[0].$].args[0]
        else if (name === 'setBindGroup') groups[args[0]] = args[1]?.$
        else if (/^set(Vertex|Index)Buffer$/.test(name)) reads.add(args[1]?.$ ?? args[0].$)
        else if (/^(draw|dispatch|multiDraw)/.test(name)) {
          for (const { $ } of args.filter((a) => a?.$)) reads.add($)
          for (const stage of [state.pipeline.vertex, state.pipeline.fragment, state.pipeline.compute]) {
            if (!stage) continue
            const own = new Map(
              bindings(stage.module.$, false).map(([g, b, name]) => [`${g},${b}`, name]),
            )
            for (const [group, binding] of bindings(stage.module.$, true)) {
              const entry =
                groups[group] &&
                objects[groups[group]].args[0].entries.find((e) => e.binding === binding)
              const id =
                entry && (entry.resource.buffer?.$ ?? (entry.resource.$ && at(entry.resource.$)))
              if (id === undefined || objects[id].kind === 'Sampler') continue
              const name = own.get(`${group},${binding}`)
              if (asks.has(name)) continue
              if (handed.has(name)) whole.add(id)
              else reads.add(id)
              if (name) writes.add(id)
            }
          }
        }
      }
    }
    see(inner, {})
    return { reads, writes, whole, mends }
  }
  const window = Object.keys(objects).find((id) => objects[id].kind === 'canvas')
  const passes = frame.flatMap(([name, args]) =>
    name === 'submit'
      ? args.flatMap((id) => objects[id].cmds.map((command) => ({ command, ...told(command) })))
      : [],
  )
  /** Made whole in this very picture, such as the depth that a later step goes on with. */
  const fresh = new Set(
    passes.filter((p) => p.command[2] && p.writes && !p.mends).flatMap((p) => [...p.writes]),
  )
  const drawnInto = (p) =>
    [...p.writes].every((id) => !fresh.has(id) && !(objects[id].args?.[0].sampleCount > 1))
  const large = (p) =>
    [...p.writes].some(
      (id) =>
        objects[id].kind === 'texture' && !sizes.includes(String(objects[id].args[0].size.slice(0, 2))),
    )
  const scratch = new Set(passes.flatMap((p) => [...(p.whole ?? [])]))
  /** What a later step waits for that takes it from an earlier one. */
  const waits = new Set()
  const needs = new Set([+window, ...keeps])
  const kept = new Set()
  // What a picture leaves for the next one counts too, so go round until nothing more is needed.
  for (let many = -1; many < kept.size + needs.size;) {
    many = kept.size + needs.size
    for (let i = passes.length - 1; i >= 0; i--) {
      const p = passes[i]
      if (!p.writes || (p.mends && drawnInto(p) && large(p))) continue
      // Emptying what others count in is part of their work.
      const empties = p.command[0] === 'clearBuffer' && scratch.has([...p.writes][0])
      if (!empties && ![...p.writes].some((id) => needs.has(id) || waits.has(id))) continue
      kept.add(p.command)
      for (const id of [...p.reads, ...p.writes]) if (!scratch.has(id)) needs.add(id)
      for (const id of p.whole ?? []) waits.delete(id)
      for (const id of p.reads) if (scratch.has(id)) waits.add(id)
    }
  }
  const changed = {}
  const left = frame.flatMap(([name, args]) => {
    if (name === 'writeBuffer')
      return needs.has(args[0].$) || scratch.has(args[0].$) ? [[name, args]] : []
    if (name === 'writeTexture') return needs.has(args[0].texture.$) ? [[name, args]] : []
    if (name !== 'submit') return [[name, args]]
    for (const id of args) {
      const cmds = objects[id].cmds.filter((command) => kept.has(command))
      changed[id] = { ...objects[id], cmds }
    }
    const some = args.filter((id) => changed[id].cmds.length)
    return some.length ? [[name, some]] : []
  })
  const all = { ...objects, ...changed }
  const named = new Set()
  const name = (value) => {
    if (!value || typeof value !== 'object') return
    if (typeof value.$ === 'number') return void reach(value.$)
    for (const one of Object.values(value)) name(one)
  }
  const reach = (id) => {
    if (named.has(id)) return
    named.add(id)
    const { by, args, cmds } = all[id]
    if (typeof by === 'number') reach(by)
    name(args)
    name(cmds)
  }
  for (const [what, args] of left) what === 'submit' ? args.forEach(reach) : name(args)
  for (const id of keeps) reach(id)
  return {
    frame: left,
    objects: Object.fromEntries(Object.entries(all).filter(([id]) => named.has(+id))),
    dropped: passes.filter((p) => !kept.has(p.command)).map((p) => p.command),
  }
}
