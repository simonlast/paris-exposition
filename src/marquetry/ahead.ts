// A card finishes a program for each way of drawing with it, and takes long over each. Asked
// for one when something is first drawn, it makes one after another while everything waits.
// So the ways that were used when the site was built are kept beside the shaders, and the
// card is asked for all of them when the page opens. It makes them side by side while the
// files of the scene are still on their way. What is not among them is made when it is drawn.
/** The text of a shader. What the card makes of it is only held while it is needed. */
export type Code = { code: string }
type Texts = GPUBindGroupLayoutDescriptor[]
export type WayToDraw = Omit<GPURenderPipelineDescriptor, 'layout' | 'vertex' | 'fragment'> & {
  layout: GPUPipelineLayout
  vertex: Omit<GPUVertexState, 'module'> & { module: Code }
  fragment?: Omit<GPUFragmentState, 'module'> & { module: Code }
}
/** The same in plain words: layouts and texts by number or, in a file, by name. */
type Told<M> = Omit<GPURenderPipelineDescriptor, 'layout' | 'vertex' | 'fragment'> & {
  layout: number[]
  vertex: Omit<GPUVertexState, 'module'> & { module: M }
  fragment?: Omit<GPUFragmentState, 'module'> & { module: M }
}
export type Ways = {
  layouts: Texts
  ways: Told<string>[]
  /** How many of them, from the first on, a page can't be shown without. All, if it doesn't say. */
  door?: number
  /** While stand-ins draw all they can (stands.ts): a way that a program needs, and which of `ways` drew. */
  pairs?: [way: Told<string>, instead: number][]
}
/** Stands for a way that the card has yet to make. Whoever draws with it is left out meanwhile. */
export type Coming = {
  over: boolean
  /** A picture lacks it. */
  missed?: boolean
  /** A stand-in draws for it. */
  stood?: boolean
}
export const isComing = (way: GPURenderPipeline | Coming): way is Coming => 'over' in way

function named<A, B>({ vertex, fragment, ...way }: Told<A>, name: (m: A) => B): Told<B> {
  const told: Told<B> = { ...way, vertex: { ...vertex, module: name(vertex.module) } }
  if (fragment) told.fragment = { ...fragment, module: name(fragment.module) }
  return told
}

// GLSL lets a finish ask for the slope of a number anywhere.
const loosely = 'diagnostic(off,derivative_uniformity);\n'

// Milliseconds that the card's reading of a shader is held after its last use, at least.
const held = 5000

/** Makes shaders, layouts and pipelines, each only once. */
export function bench(device: GPUDevice, wrong: (text: string) => void = () => {}) {
  const groups = new Map<string, GPUBindGroupLayout>()
  const texts: Texts = []
  const numbers = new WeakMap<object, number>()
  const lists = new WeakMap<object, number[]>()
  const shaders = new Map<string, Code>()
  // Beside the card the browser keeps some 5 MB for each shader it has read, for as long as
  // the page holds on to it, and 1.9 GB for a large scene. A pipeline doesn't need it. So
  // the page only holds what was used in the last seconds, in case more are made of it.
  const modules = new WeakMap<Code, WeakRef<GPUShaderModule>>()
  let fresh = new Set<GPUShaderModule>(),
    older = new Set<GPUShaderModule>(),
    turn: ReturnType<typeof setTimeout> | undefined
  const rest = () => {
    older = fresh
    fresh = new Set()
    turn = older.size ? setTimeout(rest, held) : undefined
  }
  const codes: string[] = []
  const used = new Map<string, { plain: Told<number>; made: GPURenderPipeline }>()
  const early = new Map<string, GPURenderPipeline>()
  // How many the card was asked for ahead, how many of those were ready when they were first
  // needed or not yet, and what nobody had asked for.
  // And how many draws were left out as their way was still being made.
  const told = { asked: 0, taken: 0, late: 0, unknown: 0, left: 0 }
  const asked = new Set<string>()
  const coming = new Map<string, Coming>()
  const pairs = new Map<string, { plain: Told<number>; by: string }>()
  // Those that nobody waited for, in the order in which they are made unless a picture lacks one.
  const queue: { key: string; whole: WayToDraw; waits: Coming }[] = [],
    atWork = new Set<Promise<void>>()
  async function make({ key, whole }: { key: string; whole: WayToDraw }) {
    // This card may lack what the other one had. Then nothing asks for it either.
    const made = await device.createRenderPipelineAsync(real(whole)).catch(() => {})
    if (made && !used.has(key)) early.set(key, made)
  }
  async function makeRest(after: number) {
    await new Promise((done) => setTimeout(done, after))
    while (queue.length) {
      const missed = queue.findIndex(({ waits }) => waits.missed),
        next = missed < 0 ? queue.findIndex(({ waits }) => waits.stood) : missed
      const [one] = queue.splice(Math.max(0, next), 1)
      // It may have been drawn since with something that could not wait.
      if (!used.has(one.key)) await make(one)
      coming.delete(one.key)
      one.waits.over = true
    }
  }

  function group(text: GPUBindGroupLayoutDescriptor) {
    const key = JSON.stringify(text)
    let made = groups.get(key)
    if (!made) {
      groups.set(key, (made = device.createBindGroupLayout(text)))
      numbers.set(made, texts.push(text) - 1)
    }
    return made
  }
  function layout(of: GPUBindGroupLayout[]) {
    const made = device.createPipelineLayout({ bindGroupLayouts: of })
    lists.set(
      made,
      of.map((g) => numbers.get(g)!),
    )
    return made
  }
  function shader(code: string) {
    let made = shaders.get(code)
    if (!made) {
      shaders.set(code, (made = { code }))
      numbers.set(made, codes.push(code) - 1)
    }
    return made
  }
  function moduleOf(shader: Code) {
    const { code } = shader
    const known = modules.get(shader)
    let made = known?.deref()
    if (!made) {
      made = device.createShaderModule({ code: loosely + code })
      modules.set(shader, new WeakRef(made))
    }
    fresh.add(made)
    turn ??= setTimeout(rest, held)
    if (!known)
      made.getCompilationInfo().then(
        (i) => {
          const e = i.messages.find((m) => m.type === 'error')
          if (e) wrong('WGSL: ' + e.message + '\n' + code.split('\n')[e.lineNum - 2])
        },
        // The card was lost, which is told elsewhere.
        () => {},
      )
    return made
  }
  const real = ({ vertex, fragment, ...way }: WayToDraw): GPURenderPipelineDescriptor => ({
    ...way,
    vertex: { ...vertex, module: moduleOf(vertex.module) },
    ...(fragment ? { fragment: { ...fragment, module: moduleOf(fragment.module) } } : {}),
  })
  // Always in the same order, as the text of it is what tells two ways apart.
  function tell({ layout, vertex, fragment, ...way }: WayToDraw): Told<number> {
    const plain = <S extends { module: Code }>({ module, ...rest }: S) => ({
      ...rest,
      module: numbers.get(module)!,
    })
    return {
      ...way,
      layout: lists.get(layout)!,
      vertex: plain(vertex),
      ...(fragment ? { fragment: plain(fragment) } : {}),
    }
  }
  return {
    group,
    layout,
    shader,
    told,
    /** `waits` says that the draw may be left out while the card is still making it. */
    pipeline(way: WayToDraw, waits: boolean): GPURenderPipeline | Coming {
      const plain = tell(way),
        key = JSON.stringify(plain)
      let made = used.get(key)?.made
      if (made) return made
      const still = waits && coming.get(key)
      if (still) return still
      const found = early.get(key)
      early.delete(key)
      if (found) told.taken++
      else if (asked.has(key)) told.late++
      else told.unknown++
      made = found ?? device.createRenderPipeline(real(way))
      used.set(key, { plain, made })
      return made
    },
    /** Whether the card made it already. */
    has(way: WayToDraw) {
      const key = JSON.stringify(tell(way))
      return used.has(key) || early.has(key)
    },
    /** Has it that the draw is left out for now. */
    leave(way?: Coming) {
      if (way) way.missed = true
      told.left++
    },
    /** Notes with which way a stand-in drew what `way` would have. */
    pair(way: WayToDraw, instead: WayToDraw) {
      const plain = tell(way)
      pairs.set(JSON.stringify(plain), { plain, by: JSON.stringify(tell(instead)) })
    },
    /**
     * Asks for what a file knows, and ends when the card has made what the door waits for. `text`
     * gives a shader by its name there. A few at a time, as the page stands still while more is
     * sent to the card than it can take.
     */
    async ahead(
      { layouts, ways, door = ways.length }: Ways,
      text: (name: string) => string | undefined,
      most = 16,
    ) {
      const known = layouts.map(group)
      /** One of the file as this page would ask for it, unless it did. */
      function wanted(way: Told<string>) {
        const code = [way.vertex, way.fragment].map((s) => s && text(s.module))
        if (code[0] === undefined || (way.fragment && code[1] === undefined)) return
        const whole = {
          ...way,
          layout: layout(way.layout.map((n) => known[n])),
          vertex: { ...way.vertex, module: shader(code[0]) },
          ...(way.fragment ? { fragment: { ...way.fragment, module: shader(code[1]!) } } : {}),
        } as WayToDraw
        const key = JSON.stringify(tell(whole))
        if (asked.has(key) || used.has(key)) return
        asked.add(key)
        told.asked++
        return { key, whole }
      }
      const now = ways.slice(0, door).values()
      const first = Promise.all(
        Array.from({ length: most }, async () => {
          for (const way of now) {
            const one = wanted(way)
            if (one) await make(one)
          }
        }),
      )
      // The page must know these before it draws, so that it leaves out what needs them. To put
      // the text of one together takes a millisecond or more, so the page gets its turn in between.
      let since = performance.now()
      for (const way of ways.slice(door)) {
        const one = wanted(way)
        if (!one) continue
        const waits = { over: false }
        coming.set(one.key, waits)
        queue.push({ ...one, waits })
        if (performance.now() - since < 8) continue
        await new Promise((done) => setTimeout(done))
        since = performance.now()
      }
      await first
    },
    /**
     * Has those made that the door didn't wait for, and ends when they are. Nobody else does, so
     * call it once `ahead` has ended and the first view stands. Earlier they would only hold
     * that up. What a picture lacks comes first. One is asked for at first, then one more at a time up
     * to `most`, or the page would stand still for all their texts in the very picture in which one
     * begins to walk. With `atOnce` it needn't, as nothing moves. A second call has more made at a time.
     */
    async behind(most = 4, atOnce = false) {
      const more = Math.min(most - atWork.size, queue.length)
      for (let i = 0; i < more; i++) {
        const work = makeRest(atOnce ? 0 : i * 150).finally(() => atWork.delete(work))
        atWork.add(work)
      }
      while (atWork.size) await Promise.all(atWork)
    },
    /** Every way that was drawn with so far, in that order. `name` keeps a shader by a name. */
    ways: (name: (code: string) => string): Ways => ({
      layouts: texts,
      ways: [...used.values()].map(({ plain }) => named(plain, (n) => name(codes[n]))),
      ...(pairs.size && {
        pairs: [...pairs.values()].map(({ plain, by }) => [
          named(plain, (n) => name(codes[n])),
          [...used.keys()].indexOf(by),
        ]),
      }),
    }),
  }
}
export type Bench = ReturnType<typeof bench>
