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
}
/**
 * Stands for a way that the card has yet to make. Whoever draws with it is left out meanwhile. `shows` is how many
 * triangles the picture lacked for it at most, and when that was told.
 */
export type Coming = { over: boolean; shows?: { many: number; at: number } }
export const isComing = (way: GPURenderPipeline | Coming): way is Coming => 'over' in way

function named<A, B>({ vertex, fragment, ...way }: Told<A>, name: (m: A) => B): Told<B> {
  const told: Told<B> = { ...way, vertex: { ...vertex, module: name(vertex.module) } }
  if (fragment) told.fragment = { ...fragment, module: name(fragment.module) }
  return told
}

// GLSL lets a finish ask for the slope of a number anywhere.
const loosely = 'diagnostic(off,derivative_uniformity);\n'

// For so many milliseconds it counts that something was lacking in a picture.
const lately = 200

// How many are made at once behind the door, unless somebody says otherwise.
const few = 4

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
  // And how many draws were left out as their way was still being made, and how many were made that
  // only save time.
  const told = { asked: 0, taken: 0, late: 0, unknown: 0, left: 0, extra: 0 }
  const asked = new Set<string>()
  const coming = new Map<string, Coming>()
  // What the card has under way, and what it did not take side by side with other work.
  const under = new Map<string, Promise<void>>(),
    refused = new Set<string>()
  // Whether the door is open, how many are lacking since, and who hears once they are there.
  let open = false,
    lacking = 0,
    came = () => {}
  /** Has the card make one without holding anything up. Asked twice it is made once. */
  function make({ key, whole }: { key: string; whole: WayToDraw }) {
    let going = under.get(key)
    if (going) return going
    if (used.has(key) || early.has(key)) return Promise.resolve()
    // This card may lack what the other one had. Then nothing asks for it either.
    going = device
      .createRenderPipelineAsync(real(whole))
      .then(
        (made) => void (used.has(key) || early.set(key, made)),
        () => void refused.add(key),
      )
      .finally(() => under.delete(key))
    under.set(key, going)
    return going
  }
  // What only saves time, one after another. Nothing is made of it while anybody waits for the rest.
  const extras: { way: () => WayToDraw | undefined; then: (made: GPURenderPipeline) => void }[] = []
  // In plain words, for a file that has them made before anybody moves.
  const saved = new Map<string, Told<number>>()
  let awaited = 0,
    busy = false
  async function makeExtras() {
    if (busy) return
    busy = true
    while (!awaited && extras.length) {
      const { way, then } = extras.shift()!
      const whole = way()
      if (!whole) continue
      const plain = tell(whole),
        key = JSON.stringify(plain)
      saved.set(key, plain)
      // A file may have had it made already. This card may not take it. Then all goes on without.
      await make({ key, whole })
      const made = early.get(key)
      early.delete(key)
      if (made) (told.extra++, then(made))
    }
    busy = false
  }
  let makeRest = async (_pace: () => number) => {},
    behind: Promise<void> | undefined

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
    /**
     * `waits` says that the draw may be left out while the card is still making it. Behind the door that goes
     * for one that nobody asked for as well: made in the middle of a picture it holds that up for as long as
     * it takes, which is half a second on a machine that never saw it.
     */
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
      if (!found && waits && open && !refused.has(key)) {
        const one = { over: false }
        coming.set(key, one)
        lacking++
        void make({ key, whole: way }).then(() => {
          coming.delete(key)
          one.over = true
          if (!--lacking) came()
        })
        return one
      }
      made = found ?? device.createRenderPipeline(real(way))
      used.set(key, { plain, made })
      return made
    },
    /** Has it that a draw is left out for now, of which so many triangles would show. */
    leave(way: Coming, many = 0) {
      told.left++
      const at = performance.now()
      if (!way.shows || many >= way.shows.many || at - way.shows.at > lately) way.shows = { many, at }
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
      awaited++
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
      const rest: { key: string; whole: WayToDraw; waits: Coming }[] = []
      let since = performance.now()
      for (const way of ways.slice(door)) {
        const one = wanted(way)
        if (!one) continue
        const waits = { over: false }
        coming.set(one.key, waits)
        rest.push({ ...one, waits })
        if (performance.now() - since < 8) continue
        await new Promise((done) => setTimeout(done))
        since = performance.now()
      }
      await first
      const done = () => {
        awaited--
        void makeExtras()
      }
      if (!rest.length) return done()
      /** What a picture lacks most just now, as after a leap, or else the next in the order of the file. */
      const next = () => {
        const from = performance.now() - lately
        const many = ({ waits: { shows } }: (typeof rest)[number]) =>
          shows && shows.at >= from ? shows.many : 0
        let best = 0
        for (let i = 1; i < rest.length; i++) if (many(rest[i]) > many(rest[best])) best = i
        return rest.splice(best, 1)[0]
      }
      const lacked = () => {
        const from = performance.now() - lately
        return rest.some(({ waits: { shows } }) => shows && shows.many && shows.at >= from)
      }
      const several = async (i: number, from: number, pace: () => number) => {
        for (;;) {
          // One at first, then one more at a time, or the page would stand still for all their texts
          // in the very picture in which one begins to walk.
          const early = () => performance.now() < from + i * 150
          while (rest.length && (early() || i >= Math.max(pace(), lacked() ? few : 0)))
            await new Promise((done) => setTimeout(done, 50))
          const one = next()
          if (!one) return
          // It may have been drawn since with something that could not wait.
          if (!used.has(one.key)) await make(one)
          coming.delete(one.key)
          one.waits.over = true
        }
      }
      makeRest = async (pace) => {
        const from = performance.now()
        await Promise.all(Array.from({ length: most }, (_, i) => several(i, from, pace)))
        done()
      }
    },
    /**
     * Has those made that the door didn't wait for, and ends when they are. Nobody else does, so
     * call it once `ahead` has ended and the first view stands. Earlier they would only hold
     * that up. `then` hears when all have come that pictures go without from now on. `pace` says at any time
     * how many may be made at once. While a picture goes without one of them it is at least `few`.
     */
    behind(then = () => {}, pace = () => few) {
      came = then
      open = asked.size > 0
      return (behind ??= makeRest(pace))
    },
    /** Whether a picture goes without something that nobody had asked for. */
    lacks: () => lacking > 0,
    /**
     * Has one made that only saves time, once all others are. Whoever asks goes on without it until
     * `then` brings it. No first picture needs it, so it is only in a file that is read later.
     */
    extra(way: () => WayToDraw | undefined, then: (made: GPURenderPipeline) => void) {
      extras.push({ way, then })
      void makeExtras()
    },
    /** Whether some of those are still to be made. */
    owes: () => busy || extras.length > 0,
    /**
     * Every way that was drawn with so far, in that order, and then those that only save time if they are `all`
     * asked for. `name` keeps a shader by a name.
     */
    ways: (name: (code: string) => string, all = false): Ways => ({
      layouts: texts,
      ways: [...[...used.values()].map(({ plain }) => plain), ...(all ? saved.values() : [])].map(
        (plain) => named(plain, (n) => name(codes[n])),
      ),
      // Nobody has to wait for those that only save time.
      ...(all && { door: used.size }),
    }),
  }
}
export type Bench = ReturnType<typeof bench>
