// A card finishes a program for each way of drawing with it, and takes long over each. Asked
// for one when something is first drawn, it makes one after another while everything waits.
// So the ways that were used when the site was built are kept beside the shaders, and the
// card is asked for all of them when the page opens. It makes them side by side while the
// files of the scene are still on their way. What is not among them is made when it is drawn.
/** The text of a shader. What the card makes of it is only held while it is needed. */
export type Code = { code: string }
type Texts = GPUBindGroupLayoutDescriptor[]
type Way = Omit<GPURenderPipelineDescriptor, 'layout' | 'vertex' | 'fragment'> & {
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
export type Ways = { layouts: Texts; ways: Told<string>[] }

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
  const told = { asked: 0, taken: 0, late: 0, unknown: 0 }
  const asked = new Set<string>()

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
  const real = ({ vertex, fragment, ...way }: Way): GPURenderPipelineDescriptor => ({
    ...way,
    vertex: { ...vertex, module: moduleOf(vertex.module) },
    ...(fragment ? { fragment: { ...fragment, module: moduleOf(fragment.module) } } : {}),
  })
  // Always in the same order, as the text of it is what tells two ways apart.
  function tell({ layout, vertex, fragment, ...way }: Way): Told<number> {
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
    pipeline(way: Way) {
      const plain = tell(way),
        key = JSON.stringify(plain)
      let made = used.get(key)?.made
      if (made) return made
      const found = early.get(key)
      early.delete(key)
      if (found) told.taken++
      else if (asked.has(key)) told.late++
      else told.unknown++
      made = found ?? device.createRenderPipeline(real(way))
      used.set(key, { plain, made })
      return made
    },
    /**
     * Asks for what a file knows, and ends when the card has made it all. `text` gives a
     * shader by its name there. A few at a time, as the page stands still while more is
     * sent to the card than it can take.
     */
    async ahead({ layouts, ways }: Ways, text: (name: string) => string | undefined, most = 16) {
      const known = layouts.map(group)
      const next = ways.values()
      async function some() {
        for (const way of next) {
          const code = [way.vertex, way.fragment].map((s) => s && text(s.module))
          if (code[0] === undefined || (way.fragment && code[1] === undefined)) continue
          const whole = {
            ...way,
            layout: layout(way.layout.map((n) => known[n])),
            vertex: { ...way.vertex, module: shader(code[0]) },
            ...(way.fragment ? { fragment: { ...way.fragment, module: shader(code[1]!) } } : {}),
          } as Way
          const key = JSON.stringify(tell(whole))
          if (asked.has(key) || used.has(key)) continue
          asked.add(key)
          told.asked++
          // This card may lack what the other one had. Then nothing asks for it either.
          const made = await device.createRenderPipelineAsync(real(whole)).catch(() => {})
          if (made && !used.has(key)) early.set(key, made)
        }
      }
      await Promise.all(Array.from({ length: most }, some))
    },
    /** Every way that was drawn with so far, in that order. `name` keeps a shader by a name. */
    ways: (name: (code: string) => string): Ways => ({
      layouts: texts,
      ways: [...used.values()].map(({ plain }) => named(plain, (n) => name(codes[n]))),
    }),
  }
}
export type Bench = ReturnType<typeof bench>
