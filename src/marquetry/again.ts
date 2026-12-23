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
}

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

export function againOn(device: GPUDevice) {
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
      moved = true
    let uses: Set<object> | undefined
    let groups = new Map<GPUBindGroupLayout, GPUBindGroup>()
    let bundles: (GPURenderBundle | undefined)[] = []
    const told = { repeated: 0, usual: 0, own: 0, watched: 0, made: 0 }
    const repeated = (k: Kept) => k.ripe && !k.own && !k.watched
    const valueOf = (k: Kept, name: string) => {
      const [{ stage, words }] = wordsIn(k.drawn.program).get(name)!
      return Int32Array.from(words, (w) => numbers[k.at[stage] + w])
    }
    const put = (k: Kept, name: string, value: Int32Array) => {
      for (const { stage, words } of wordsIn(k.drawn.program).get(name)!)
        for (let i = 0; i < words.length; i++) numbers[k.at[stage] + words[i]] = value[i]
      moved = true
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
          watching = false
        } else news.set(name, (a ?? b)!)
      }
      for (const k of kept.values()) {
        const words = wordsIn(k.drawn.program)
        if (k.changed) {
          for (const [name, { was, is }] of k.changed) {
            const change = news.get(name)
            if (k.watched || (change && alike(change.is, is) && alike(change.was, was))) continue
            if (shared.has(name) || single.has(name)) k.leaves = true
            else {
              shared.add(name)
              watching = false
              wholeNext = true
            }
          }
          k.changed = undefined
        } else if (repeated(k))
          for (const [name, { was, is }] of news) {
            if (!words.has(name)) continue
            const now = valueOf(k, name)
            if (alike(now, was)) put(k, name, is)
            else if (!alike(now, is)) k.leaves = true
          }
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
                at = old.at[stage]
              let same = true
              for (let i = 0; same && i < words.length; i++)
                same = now[words[i]] === numbers[at + words[i]]
              if (same) continue
              old.changed ??= new Map()
              old.changed.set(name, {
                was: valueOf(old, name),
                is: Int32Array.from(words, (w) => now[w]),
              })
            }
          program.data.forEach(({ i }, stage) => numbers.set(i, old.at[stage]))
          moved = true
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
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
          })
          groups = new Map()
          bundles = []
          moved = true
        }
        if (moved) device.queue.writeBuffer(buffer, 0, numbers, 0, used)
        moved = false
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
            kept.delete(n)
            uses = undefined
            watching = false
          }
        }
      },
      clear() {
        kept.clear()
        uses = undefined
        used = 0
        bundles = []
        watching = false
      },
      end: () => buffer?.destroy(),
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
