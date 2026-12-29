import type { Command, Entrance } from './entrance.ts'

// The entrance was written down in a window of one size. Pictures and numbers that go with it are
// made for any other here, so that it is as sharp there.

export type Size = readonly [wide: number, high: number]
/** A side of the window in how many parts, whether rounded up, and whether a number is one over it. */
export type Part = [side: 0 | 1, parts: number, up: 0 | 1, over: 0 | 1]

const part = (n: number, parts: number, up: number) =>
  Math.max(1, up ? Math.ceil(n / parts) : Math.floor(n / parts))
const ways = [1, 2, 4, 8, 16].flatMap((parts) => [0, 1].map((up) => [parts, up as 0 | 1] as const))
/** Which part of the window a number tells of, if it is `by` times that, or `by` over it. */
export function partOf(value: number, size: Size, side: 0 | 1, by = 1): Part | undefined {
  const is = (x: number) => Math.abs(value - x) <= 1e-6 * Math.abs(x)
  for (const over of [0, 1] as const)
    for (const [parts, up] of ways) {
      const n = part(size[side], parts, up)
      if (is(over ? by / n : by * n)) return [side, parts, up, over]
    }
}
export function resized(value: number, of: Part | null, from: Size, to: Size) {
  if (!of) return value
  const [side, parts, up, over] = of
  const share = part(to[side], parts, up) / part(from[side], parts, up)
  return over ? value / share : value * share
}

/** Changes what the card is told to a window of another size. */
export function fit(told: Entrance, to: Size) {
  const from: Size = [told.canvas.width, told.canvas.height]
  for (const id of new Set(told.last.flat())) told.objects[id].args![0].usage |= 3
  if (from[0] === to[0] && from[1] === to[1]) return
  const both = (w: number, h: number) => {
    const way = ways.find(
      ([parts, up]) => part(from[0], parts, up) === w && part(from[1], parts, up) === h,
    )
    return way && ([part(to[0], ...way), part(to[1], ...way)] as const)
  }
  Object.assign(told.canvas, { width: to[0], height: to[1] })
  const steps = new Map<number, number>()
  for (const [id, { kind, args }] of Object.entries(told.objects)) {
    if (kind !== 'texture' || !(args![0].usage & 16)) continue
    const { size, mipLevelCount: many = 1 } = args![0]
    const other = both(size[0], size[1])
    if (!other) continue
    args![0].size = [...other, ...size.slice(2)]
    const most = Math.min(many, 1 + Math.floor(Math.log2(Math.max(...other))))
    args![0].mipLevelCount = most
    steps.set(+id, most)
  }
  // Steps smaller than a dot, which a small window has none of.
  const none = new Set<number>()
  for (const [id, { kind, by, args }] of Object.entries(told.objects)) {
    const most = kind === 'view' ? steps.get(by!) : undefined
    if (!most || !args?.[0]) continue
    const { baseMipLevel: first = 0, mipLevelCount: many } = args[0]
    if (many) args[0].mipLevelCount = Math.max(1, Math.min(many, most - first))
    if (first < most) continue
    args[0].baseMipLevel = most - 1
    none.add(+id)
  }
  const see = (commands: Command[]) => {
    const idle = ([name, [pass]]: Command) =>
      name === 'beginRenderPass' &&
      pass.colorAttachments.some((a: { view: { $: number } } | null) => a && none.has(a.view.$))
    for (let i = commands.length - 1; i >= 0; i--) if (idle(commands[i])) commands.splice(i, 1)
    for (const [name, args, inner] of commands) {
      if (inner) see(inner)
      else if ((name === 'setViewport' || name === 'setScissorRect') && !args[0] && !args[1]) {
        const other = both(args[2], args[3])
        if (other) args.splice(2, 2, ...other)
      }
    }
  }
  for (const { cmds } of Object.values(told.objects)) if (cmds) see(cmds)
  // What they held was drawn for the other size. The first pictures fill them anew.
  told.puts = told.puts.filter(({ id }) => !steps.has(id))
}
