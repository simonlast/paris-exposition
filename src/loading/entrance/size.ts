import type { Command, Entrance, Thing } from './entrance.ts'

// The entrance was written down in a window of one size. Pictures and numbers that go with it are
// made for any other here, so that it is as sharp there. The scene itself has fewer dots than the
// window while one moves, and all of them at rest (src/renderer/dots.ts).

export type Size = readonly [wide: number, high: number]
/** Of the window, and of what is drawn of the scene. */
export type Sizes = readonly [window: Size, scene: Size]
/** A side in how many parts, whether rounded up, whether a number is one over it, and of which of both. */
export type Part = [side: 0 | 1, parts: number, up: 0 | 1, over: 0 | 1, of: 0 | 1]

const part = (n: number, parts: number, up: number) =>
  Math.max(1, up ? Math.ceil(n / parts) : Math.floor(n / parts))
const ways = [1, 2, 4, 8, 16].flatMap((parts) =>
  [0, 1].flatMap((up) => ([1, 0] as const).map((of) => [parts, up as 0 | 1, of] as const)),
)
/** Which part of the window or the scene a number tells of, if it is `by` times that, or `by` over it. */
export function partOf(value: number, sizes: Sizes, side: 0 | 1, by = 1): Part | undefined {
  const is = (x: number) => Math.abs(value - x) <= 1e-6 * Math.abs(x)
  for (const [parts, up, of] of ways)
    for (const over of [0, 1] as const) {
      const n = part(sizes[of][side], parts, up)
      if (is(over ? by / n : by * n)) return [side, parts, up, over, of]
    }
}
export function resized(value: number, way: Part | null, from: Sizes, to: Sizes) {
  if (!way) return value
  const [side, parts, up, over, of] = way
  const share = part(to[of][side], parts, up) / part(from[of][side], parts, up)
  return over ? value / share : value * share
}

type Things = Record<string, Thing>
/** What has to be asked for otherwise where the sizes are others, and which pictures are among it. */
function changed(objects: Things, from: Sizes, to: Sizes) {
  const both = (w: number, h: number) => {
    const way = ways.find(
      ([parts, up, of]) => part(from[of][0], parts, up) === w && part(from[of][1], parts, up) === h,
    )
    if (!way) return
    const [parts, up, of] = way
    const other = [part(to[of][0], parts, up), part(to[of][1], parts, up)] as const
    return other[0] === w && other[1] === h ? undefined : other
  }
  const things: Things = {}
  const steps = new Map<number, number>()
  for (const [id, thing] of Object.entries(objects)) {
    const { kind, args } = thing
    if (kind !== 'texture' || !(args![0].usage & 16)) continue
    const { size, mipLevelCount: many = 1 } = args![0]
    const other = both(size[0], size[1])
    if (!other) continue
    const most = Math.min(many, 1 + Math.floor(Math.log2(Math.max(...other))))
    const told = { ...args![0], size: [...other, ...size.slice(2)], mipLevelCount: most }
    things[id] = { ...thing, args: [told] }
    steps.set(+id, most)
  }
  // Steps smaller than a dot, which a small window has none of.
  const none = new Set<number>()
  for (const [id, thing] of Object.entries(objects)) {
    const { kind, by, args } = thing
    const most = kind === 'view' ? steps.get(by!) : undefined
    if (!most || !args?.[0]) continue
    const told = { ...args[0] }
    const { baseMipLevel: first = 0, mipLevelCount: many } = told
    if (many) told.mipLevelCount = Math.max(1, Math.min(many, most - first))
    if (first >= most) {
      told.baseMipLevel = most - 1
      none.add(+id)
    }
    things[id] = { ...thing, args: [told] }
  }
  /** How large the step of a picture is that a pass draws into, before and now. */
  const drawnInto = (pass: any) => {
    const [first = pass.depthStencilAttachment] = pass.colorAttachments.filter(Boolean)
    const { by, args } = objects[first.view.$]
    if (!steps.has(by!)) return
    const step = args?.[0]?.baseMipLevel ?? 0
    return [objects[by!], things[by!]].map((o) =>
      o.args![0].size.slice(0, 2).map((n: number) => Math.max(1, n >> step)),
    )
  }
  let other = false
  const see = (commands: Command[], sizes?: number[][]): Command[] =>
    commands.flatMap((command): Command[] => {
      const [name, args, inner] = command
      if (
        name === 'beginRenderPass' &&
        args[0].colorAttachments.some((a: { view: { $: number } } | null) => a && none.has(a.view.$))
      ) {
        other = true
        return []
      }
      if (inner)
        return [[name, args, see(inner, name === 'beginRenderPass' ? drawnInto(args[0]) : undefined)]]
      if (!sizes || !/^set(Viewport|ScissorRect)$/.test(name)) return [command]
      // Only where it is all of the picture.
      if (String(args.slice(0, 4)) !== String([0, 0, ...sizes[0]])) return [command]
      other = true
      return [[name, [0, 0, ...sizes[1], ...args.slice(4)]]]
    })
  for (const [id, thing] of Object.entries(objects)) {
    if (!thing.cmds) continue
    other = false
    const cmds = see(thing.cmds)
    if (other) things[id] = { ...thing, cmds }
  }
  return { things, steps }
}

/** Changes what the card is told to a window of another size, with a scene of its own size. */
export function fit(told: Entrance, to: Sizes, from: Sizes) {
  for (const id of new Set(told.last.flat())) told.objects[id].args![0].usage |= 3
  const { things, steps } = changed(told.objects, from, to)
  Object.assign(told.objects, things)
  Object.assign(told.canvas, { width: to[0][0], height: to[0][1] })
  // What they held was drawn for the other size. The first pictures fill them anew.
  told.puts = told.puts.filter(({ id }) => !steps.has(id))
}

/**
 * The same with all dots of the window, as for an eye at rest. Then nothing has to be laid out over more
 * dots, and that step is passed over: whatever read its picture reads the scene itself.
 */
export function atRest({ objects, frame }: Entrance, sizes: Sizes) {
  const [window] = sizes
  const { things, steps } = changed(objects, sizes, [window, window])
  const thing = (id: number) => things[id] ?? objects[id]
  const code = (pipeline: number) => {
    const { fragment } = objects[pipeline].args![0]
    return fragment ? (objects[fragment.module.$].args![0].code as string) : ''
  }
  // It alone reads each of the four samples of a dot of the scene and draws into a picture of the window.
  let laid: number | undefined
  let scene: { $: number } | undefined
  for (const [name, args] of frame)
    if (name === 'submit')
      for (const id of args) {
        const cmds = thing(id).cmds!
        const at = cmds.findIndex(([name, [pass], inner]) => {
          if (name !== 'beginRenderPass' || pass.colorAttachments.length !== 1) return false
          const pipeline = inner!.find(([name]) => name === 'setPipeline')?.[1][0].$
          const names = pipeline && /texture_multisampled_2d<f32>/.test(code(pipeline))
          return names && steps.size && !steps.has(objects[pass.colorAttachments[0].view.$].by!)
        })
        if (at < 0) continue
        const [, [pass], inner] = cmds[at]
        laid = objects[pass.colorAttachments[0].view.$].by
        const group = inner!.find(([name]) => name === 'setBindGroup')![1][1].$
        // The one of its two pictures in which the samples are joined already.
        scene = objects[group]
          .args![0].entries.map((e: { resource: { $: number } }) => e.resource)
          .find(({ $ }: { $: number }) => {
            const from = objects[objects[$]?.by ?? -1]
            return from?.kind === 'texture' && !(from.args![0].sampleCount > 1)
          })
        things[id] = { ...thing(id), cmds: cmds.filter((_, i) => i !== at) }
      }
  // Whatever holds one of those pictures is made twice.
  const own = new Set(steps.keys())
  const hangs = (value: any): boolean =>
    !!value &&
    typeof value === 'object' &&
    ('$' in value ? own.has(value.$) : Object.values(value).some(hangs))
  for (const [id, { kind, by, args }] of Object.entries(objects)) {
    if (kind === 'view' ? own.has(by!) : kind === 'BindGroup' && hangs(args)) own.add(+id)
    if (kind !== 'BindGroup' || laid === undefined) continue
    const [group] = args!
    const reads = (e: any) => e.resource.$ !== undefined && objects[e.resource.$].by === laid
    if (!group.entries.some(reads)) continue
    const entries = group.entries.map((e: any) => (reads(e) ? { ...e, resource: scene } : e))
    things[id] = { ...objects[id], args: [{ ...group, entries }] }
    own.add(+id)
  }
  return { things, own }
}
