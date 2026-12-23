// Draws that are written down once and repeated. Most draws of a frame differ from those of
// the last one only in what the camera says: where it stands, and which way the light comes
// from there. So every draw is kept as the card takes it, with a copy of its numbers, and
// the lot is played back in a few calls.
//
// Nobody has to say which numbers change. For each name two draws are watched: they are made
// the usual way in every frame. Where both changed alike, all that held the same before get
// the new value. Where they differ, the number belongs to each draw alone, and a draw in
// which such a number moves is not repeated for a while. Each draw also has its turn every so
// often, so whatever nobody noticed is put right by itself.
//
// While the eye turns, a dozen names change for hundreds of draws in every frame. So a value
// that many draws hold is kept once, and the card itself writes it to each of them.

/** One draw, as the card takes it. */
export interface Drawn {
  program: {
    data: { i: Int32Array }[]
    numbers?: GPUBindGroupLayout
    locations: Map<string, { places: Span[] }>
  }
  pipeline: GPURenderPipeline
  pictures: GPUBindGroup
  list: GPUBindGroup
  vertices: { gpu: GPUBuffer; offset: number }[]
  index: GPUBuffer
  args: GPUBuffer
  offset: number
  /** What it can be drawn into. */
  into: GPURenderBundleEncoderDescriptor
  /** The pictures it takes. */
  uses: object[]
  /** Whether all it takes is still there. A picture that was only made anew is taken up. */
  holds: () => boolean
}
type Span = {
  stage: number
  offset: number
  stride: number
  count: number
  rows: number
  columns: number
}

type Change = { was: Int32Array; is: Int32Array }
type Kept = {
  drawn: Drawn
  /** Where its numbers are among all, in words, one place for each stage. */
  at: number[]
  /** How often it was drawn the usual way. */
  times: number
  /** Known well enough to be repeated. */
  ripe: boolean
  /** For how many frames it is not repeated, as its numbers go their own way. */
  own: number
  /** It begins to with the next frame. In this one it is still counted on. */
  leaves: boolean
  watched: boolean
  /** In which frame it was last drawn the usual way. */
  noted: number
  /** What was found changed in this frame. */
  changed?: Map<string, Change>
  /** The values it holds together with others, while it is repeated. */
  holds?: Map<string, Held>
}
/** A value that some draws hold for a name. */
type Held = { value: Int32Array; many: number; at: number }

const parts = 32
const block = 64
const rest = 600

/** Where a value is among the numbers of its stage, in words. */
function* wordsOf({ offset, stride, count, rows, columns }: Span) {
  for (let n = 0; n < count; n++)
    for (let c = 0; c < columns; c++)
      for (let r = 0; r < rows; r++) yield (offset + n * stride) / 4 + 4 * c + r
}
type Words = Map<string, { stage: number; words: Uint32Array }[]>
const known = new WeakMap<Drawn['program'], Words>()
function wordsIn(program: Drawn['program']) {
  let words = known.get(program)
  if (!words) {
    known.set(program, (words = new Map()))
    const seen = new Set<object>()
    for (const [name, at] of program.locations) {
      if (seen.has(at) || !at.places.length) continue
      seen.add(at)
      words.set(
        name,
        at.places.map((place) => ({ stage: place.stage, words: Uint32Array.from(wordsOf(place)) })),
      )
    }
  }
  return words
}
const alike = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

const spread = /* wgsl */ `
@group(0) @binding(0) var<storage,read> to:array<vec2u>;
@group(0) @binding(1) var<storage,read> values:array<u32>;
@group(0) @binding(2) var<storage,read_write> numbers:array<u32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) at:vec3u,@builtin(num_workgroups) many:vec3u){
  let i=at.x+at.y*many.x*64u;
  if(i<arrayLength(&to)){numbers[to[i].x]=values[to[i].y];}
}`

export function againOn(device: GPUDevice) {
  let pipeline: GPUComputePipeline | undefined
  /** One list, for one camera. `likely` are names of numbers that will change. */
  return function repeats(likely: string[] = []) {
    const kept = new Map<number, Kept>()
    /** Names of numbers that change for all, and of those that change for one draw alone. */
    const shared = new Set(likely),
      single = new Set<string>()
    let watched = new Map<string, Kept[]>()
    let numbers = new Int32Array(1 << 16),
      used = 0,
      buffer: GPUBuffer | undefined,
      turn = 0,
      frame = 0,
      watching = false,
      /** Everything is drawn the usual way: in this frame, and in the next one. */
      whole = false,
      wholeNext = false,
      /** All numbers have to go to the card. */
      moved = true
    // What draws hold together, by name, and where the card writes it.
    let held = new Map<string, Held[]>()
    let joined = false,
      listed = false,
      turned = false
    let values: GPUBuffer | undefined, places: GPUBuffer | undefined, writes: GPUBindGroup | undefined
    let targets = 0
    const touched = new Set<Kept>()
    let uses: Set<object> | undefined
    let groups = new Map<GPUBindGroupLayout, GPUBindGroup>()
    let bundles: (GPURenderBundle | undefined)[] = []
    const told = { repeated: 0, usual: 0, own: 0, watched: 0, made: 0 }
    const repeated = (k: Kept) => k.ripe && !k.own && !k.watched
    const valueOf = (k: Kept, name: string) => {
      const [{ stage, words }] = wordsIn(k.drawn.program).get(name)!
      return k.holds?.get(name)?.value ?? Int32Array.from(words, (w) => numbers[k.at[stage] + w])
    }
    function join(k: Kept) {
      const holds = new Map<string, Held>()
      for (const name of wordsIn(k.drawn.program).keys()) {
        if (!shared.has(name)) continue
        const value = valueOf(k, name)
        let all = held.get(name)
        if (!all) held.set(name, (all = []))
        let one = all.find((h) => alike(h.value, value))
        if (!one) all.push((one = { value, many: 0, at: 0 }))
        one.many++
        holds.set(name, one)
      }
      k.holds = holds
      listed = false
      touched.add(k)
    }
    // It takes back what it held together with others.
    function part(k: Kept) {
      for (const [name, one] of k.holds!) {
        for (const { stage, words } of wordsIn(k.drawn.program).get(name)!)
          for (let i = 0; i < words.length; i++) numbers[k.at[stage] + words[i]] = one.value[i]
        const all = held.get(name)
        if (!--one.many && all?.includes(one)) all.splice(all.indexOf(one), 1)
      }
      k.holds = undefined
      listed = false
    }
    function joinAll() {
      for (const k of kept.values()) if (k.holds) part(k)
      held = new Map()
      for (const k of kept.values()) if (repeated(k)) join(k)
      joined = true
    }
    // Where the card writes what is held together.
    function lay() {
      const to: number[] = []
      let size = 0
      for (const all of held.values())
        for (const one of all) {
          one.at = size
          size += one.value.length
        }
      for (const k of kept.values())
        for (const [name, { at }] of k.holds ?? [])
          for (const { stage, words } of wordsIn(k.drawn.program).get(name)!)
            words.forEach((w, i) => to.push(k.at[stage] + w, at + i))
      targets = to.length / 2
      const room = (old: GPUBuffer | undefined, bytes: number) => {
        if (old && old.size >= bytes && old.size < 4 * bytes) return old
        old?.destroy()
        return device.createBuffer({
          size: Math.max(256, 8 * Math.ceil((1.5 * bytes) / 8)),
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        })
      }
      places = room(places, 4 * to.length)
      values = room(values, 4 * size)
      if (to.length) device.queue.writeBuffer(places, 0, new Uint32Array(to))
      writes = undefined
      listed = turned = true
    }
    function write() {
      if (!targets) return
      const all = [...held.values()].flat()
      const now = new Int32Array(all.reduce((n, { value }) => n + value.length, 0))
      for (const { value, at } of all) now.set(value, at)
      device.queue.writeBuffer(values!, 0, now)
      pipeline ??= device.createComputePipeline({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code: spread }) },
      })
      writes ??= device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: places!, size: 8 * targets } },
          { binding: 1, resource: { buffer: values! } },
          { binding: 2, resource: { buffer: buffer! } },
        ],
      })
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, writes)
      const groups = Math.ceil(targets / 64),
        wide = Math.min(groups, 65535)
      pass.dispatchWorkgroups(wide, Math.ceil(groups / wide))
      pass.end()
      device.queue.submit([encoder.finish()])
    }

    // Two for each name, and few in all.
    function watch() {
      watching = true
      const before = new Set([...kept.values()].filter((k) => k.watched))
      for (const k of before) k.watched = false
      watched = new Map([...shared].map((name) => [name, []]))
      for (;;) {
        let best: Kept | undefined,
          most = 0
        for (const k of kept.values()) {
          if (k.own || k.watched) continue
          const words = wordsIn(k.drawn.program)
          let has = 0
          for (const [name, some] of watched) if (some.length < 2 && words.has(name)) has++
          if (has > most) [best, most] = [k, has]
        }
        if (!best) break
        best.watched = true
        const words = wordsIn(best.drawn.program)
        for (const [name, some] of watched) if (some.length < 2 && words.has(name)) some.push(best)
      }
      for (const [n, k] of kept) if (k.watched !== before.has(k)) bundles[n % parts] = undefined
    }
    // Carry over what changed.
    function carry() {
      const news = new Map<string, Change>()
      for (const [name, some] of watched) {
        const here = some.filter((k) => k.noted === frame)
        if (here.length < some.length) wholeNext = true
        const [a, b] = here.map((k) => k.changed?.get(name))
        if (!a && !b) continue
        if (here.length > 1 && !(a && b && alike(a.is, b.is) && alike(a.was, b.was))) {
          shared.delete(name)
          single.add(name)
          watching = joined = false
        } else news.set(name, (a ?? b)!)
      }
      for (const k of kept.values()) {
        if (k.changed) {
          for (const [name, { was, is }] of k.changed) {
            const change = news.get(name)
            if (k.watched || (change && alike(change.is, is) && alike(change.was, was))) continue
            if (shared.has(name) || single.has(name)) k.leaves = true
            else {
              shared.add(name)
              watching = joined = false
              wholeNext = true
            }
          }
          k.changed = undefined
        }
      }
      for (const [name, { was, is }] of news)
        for (const one of held.get(name) ?? []) {
          if (alike(one.value, was)) {
            one.value = is
            turned = true
          } else if (!alike(one.value, is))
            for (const k of kept.values()) if (k.holds?.get(name) === one) k.leaves = true
        }
    }
    const list = {
      told,
      /** For who plays it: what it was last checked against, and when it was last played. */
      renewed: -1,
      epoch: -1,
      get into(): GPURenderBundleEncoderDescriptor | undefined {
        for (const { drawn } of kept.values()) return drawn.into
      },
      pictures() {
        if (!uses) {
          uses = new Set()
          for (const { drawn } of kept.values()) for (const picture of drawn.uses) uses.add(picture)
        }
        return uses
      },
      /** Begin a frame: the next few have their turn. */
      next() {
        turn = ++frame % parts
        told.usual = 0
        whole = wholeNext
        wholeNext = false
        for (const [n, k] of kept) {
          const before = repeated(k)
          if (k.own) k.own--
          if (k.leaves) k.own = rest
          k.leaves = false
          k.ripe = k.times > 1
          if (before !== repeated(k)) bundles[n % parts] = undefined
        }
        if (!watching) watch()
        if (whole) joined = false
        else if (!joined) joinAll()
        else
          for (const k of kept.values())
            if (repeated(k) !== !!k.holds) {
              if (k.holds) part(k)
              else join(k)
            }
      },
      /** Whether this one has to be drawn the usual way in this frame. */
      needs(n: number) {
        const k = kept.get(n)
        return !k || whole || n % parts === turn || !repeated(k)
      },
      /** This one was drawn the usual way. */
      note(n: number, drawn: Drawn) {
        if (kept.get(n)?.drawn.pictures !== drawn.pictures) uses = undefined
        told.usual++
        const { program } = drawn
        const old = kept.get(n)
        if (old?.drawn.program === program) {
          // While everything is drawn anyway there is nothing to find out.
          if (!whole && old.times > 1)
            for (const [name, [{ stage, words }]] of wordsIn(program)) {
              const now = program.data[stage].i,
                at = old.at[stage],
                before = old.holds?.get(name)?.value
              let same = true
              for (let i = 0; same && i < words.length; i++)
                same = now[words[i]] === (before ? before[i] : numbers[at + words[i]])
              if (same) continue
              if (!before) touched.add(old)
              old.changed ??= new Map()
              old.changed.set(name, {
                was: valueOf(old, name),
                is: Int32Array.from(words, (w) => now[w]),
              })
            }
          program.data.forEach(({ i }, stage) => numbers.set(i, old.at[stage]))
          if (whole) {
            // What it held is of the last frame.
            old.holds = undefined
            held.clear()
            joined = false
            moved = true
          }
          old.times++
          old.noted = frame
          const { drawn: before } = old
          const same =
            before.pipeline === drawn.pipeline &&
            before.pictures === drawn.pictures &&
            before.index === drawn.index &&
            before.args === drawn.args &&
            before.vertices.length === drawn.vertices.length &&
            before.vertices.every(
              ({ gpu, offset }, i) =>
                gpu === drawn.vertices[i].gpu && offset === drawn.vertices[i].offset,
            )
          if (!same) bundles[n % parts] = undefined
          old.drawn = drawn
          return
        }
        const at = program.data.map(({ i }) => {
          const at = used
          used += block * Math.ceil(i.length / block)
          if (used > numbers.length) {
            const more = new Int32Array(Math.max(used, 2 * numbers.length))
            more.set(numbers)
            numbers = more
          }
          numbers.set(i, at)
          return at
        })
        kept.set(n, {
          drawn,
          at,
          times: 1,
          ripe: false,
          leaves: false,
          own: 0,
          watched: false,
          noted: frame,
        })
        bundles[n % parts] = undefined
        watching = false
        moved = true
      },
      /** What repeats all that was not drawn the usual way. */
      play(): GPURenderBundle[] {
        carry()
        if (!buffer || buffer.size < numbers.byteLength) {
          buffer?.destroy()
          buffer = device.createBuffer({
            size: numbers.byteLength,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
          })
          writes = undefined
          groups = new Map()
          bundles = []
          moved = true
        }
        if (moved) device.queue.writeBuffer(buffer, 0, numbers, 0, used)
        else
          for (const { at, drawn } of touched)
            drawn.program.data.forEach(({ i }, stage) =>
              device.queue.writeBuffer(buffer!, 4 * at[stage], numbers, at[stage], i.length),
            )
        if (moved || touched.size) turned = true
        moved = false
        touched.clear()
        if (!whole) {
          if (!listed) lay()
          if (turned) write()
          turned = false
        }
        const all = Array.from({ length: parts }, (): Kept[] => [])
        told.repeated = told.own = told.watched = 0
        for (const [n, k] of kept) {
          told.own += +!!k.own
          told.watched += +k.watched
          if (!repeated(k)) continue
          if (!whole && n % parts !== turn) told.repeated++
          all[n % parts].push(k)
        }
        const play: GPURenderBundle[] = []
        if (whole) return play
        for (let part = 0; part < parts; part++)
          if (part !== turn && all[part].length) play.push((bundles[part] ??= bundleOf(all[part])))
        return play
      },
      /** Leave out what can no longer be drawn. It is drawn the usual way and kept anew. */
      check() {
        for (const [n, { drawn }] of kept) {
          const { pictures } = drawn
          const holds = drawn.holds()
          if (!holds || pictures !== drawn.pictures) bundles[n % parts] = undefined
          if (!holds) {
            const k = kept.get(n)!
            if (k.holds) part(k)
            touched.delete(k)
            kept.delete(n)
            uses = undefined
            watching = false
          }
        }
      },
      clear() {
        kept.clear()
        held.clear()
        touched.clear()
        joined = listed = false
        uses = undefined
        used = 0
        bundles = []
        watching = false
      },
      end() {
        for (const one of [buffer, places, values]) one?.destroy()
      },
    }
    function bundleOf(some: Kept[]) {
      told.made++
      const to = device.createRenderBundleEncoder(some[0].drawn.into)
      some.sort((a, b) => (a.drawn.pipeline.label < b.drawn.pipeline.label ? -1 : 1))
      let [pipeline, pictures, index]: [Drawn['pipeline']?, GPUBindGroup?, GPUBuffer?] = []
      to.setBindGroup(2, some[0].drawn.list, [0])
      for (const { drawn, at } of some) {
        const { program } = drawn
        let group = groups.get(program.numbers!)
        if (!group)
          groups.set(
            program.numbers!,
            (group = device.createBindGroup({
              layout: program.numbers!,
              entries: program.data.map(({ i }, binding) => ({
                binding,
                resource: { buffer: buffer!, size: i.byteLength },
              })),
            })),
          )
        if (pipeline !== drawn.pipeline) to.setPipeline((pipeline = drawn.pipeline))
        to.setBindGroup(
          0,
          group,
          at.map((x) => 4 * x),
        )
        if (pictures !== drawn.pictures) to.setBindGroup(1, (pictures = drawn.pictures))
        drawn.vertices.forEach(({ gpu, offset }, i) => to.setVertexBuffer(i, gpu, offset))
        if (index !== drawn.index) to.setIndexBuffer((index = drawn.index), 'uint32')
        to.drawIndexedIndirect(drawn.args, drawn.offset)
      }
      return to.finish()
    }
    return list
  }
}
export type Repeats = ReturnType<ReturnType<typeof againOn>>
