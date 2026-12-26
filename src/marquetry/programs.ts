/**
 * The library's own programs for the card: those that choose, count and lay out pieces, unlike the
 * finishes, which a scene brings along (ahead.ts). One that is only made when it is needed holds up
 * the card's process while it is translated, and with it the page, whose next words wait there. On
 * a Mac that had never seen them this took half a second at once. So all that a scene will need are
 * asked for when the card is opened, beside everything else, and lie ready by then.
 */
export type Program = {
  code: string
  entry?: string
  /** What it is given. Without that the card works it out, and others can't share it. */
  takes?: GPUBindGroupLayoutEntry[]
  /** For a program that draws, which has only corners: how. Any other one reckons. */
  draws?: Pick<GPURenderPipelineDescriptor, 'primitive' | 'depthStencil'>
}
type Made<P extends Program> = P extends { draws: object } ? GPURenderPipeline : GPUComputePipeline

function shelfOn(device: GPUDevice) {
  const layouts = new Map<string, GPUBindGroupLayout>()
  const ready = new Map<string, GPURenderPipeline | GPUComputePipeline>()
  const coming = new Set<string>()
  const layoutOf = (entries: GPUBindGroupLayoutEntry[]) => {
    const key = JSON.stringify(entries)
    const made = layouts.get(key) ?? device.createBindGroupLayout({ entries })
    layouts.set(key, made)
    return made
  }
  const ask = ({ code, entry = 'main', takes, draws }: Program) => {
    const layout = takes
      ? device.createPipelineLayout({ bindGroupLayouts: [layoutOf(takes)] })
      : ('auto' as const)
    const does = { module: device.createShaderModule({ code }), entryPoint: entry }
    return draws ? { layout, vertex: does, ...draws } : { layout, compute: does }
  }
  const shelf = {
    /** How many lay ready, and those that had to be made while the page waited. */
    told: { ready: 0, late: [] as string[] },
    layoutOf,
    of<P extends Program>(program: P): Made<P> {
      const key = JSON.stringify(program)
      let made = ready.get(key)
      if (!made) {
        const how = ask(program)
        made = 'vertex' in how ? device.createRenderPipeline(how) : device.createComputePipeline(how)
        ready.set(key, made)
        shelf.told.late.push(program.code.slice(0, 200))
      } else if (coming.delete(key)) shelf.told.ready++
      return made as Made<P>
    },
    /** Has the card make them while everything else goes on. */
    async ahead(programs: Program[]) {
      await Promise.all(
        programs.map(async (program) => {
          const key = JSON.stringify(program)
          if (ready.has(key) || coming.has(key)) return
          coming.add(key)
          const how = ask(program)
          // One that the card refuses is refused again, and told of, when it is needed.
          const made = await (
            'vertex' in how
              ? device.createRenderPipelineAsync(how)
              : device.createComputePipelineAsync(how)
          ).catch(() => {})
          if (made && !ready.has(key)) ready.set(key, made)
        }),
      )
    },
  }
  return shelf
}
const shelves = new WeakMap<GPUDevice, ReturnType<typeof shelfOn>>()
export function programsOn(device: GPUDevice) {
  const shelf = shelves.get(device) ?? shelfOn(device)
  shelves.set(device, shelf)
  return shelf
}
