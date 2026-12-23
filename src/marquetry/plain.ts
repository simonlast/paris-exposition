import { fieldsIn, type Field, type Numbered } from './fields.ts'

// Draws that are made one by one, in the order in which they come, but without working out
// anew what they need. Glass must lie before glass, so these cannot go into the lists of
// again.ts. Each keeps its numbers as they were when it was last drawn the usual way.
//
// Three kinds of numbers change. What the camera or a clock says changes for all draws alike.
// The first draw of a picture that has such a number is made the usual way and tells it to
// the others. Where an object stands before the camera is handed in with each draw. All else
// belongs to one draw: whoever makes them looks at what it is drawn from, and does it the
// usual way if anything is different. Each also has its turn every so often, so whatever
// nobody noticed is put right by itself.

/** What a name does: nobody saw it change, it changes for all alike, for one alone, or it
    is handed in. */
const still = 0,
  shared = 1,
  single = 2,
  given = 3
/** One in so many is drawn the usual way in each picture. */
const parts = 64
const rest = 600

export type Plain<D> = {
  drawn: D
  fields: Field[]
  data: Int32Array[]
  /** How often it was drawn the usual way. */
  times: number
  /** In which picture its numbers were last brought up to date. */
  last: number
  /** Until which picture it is drawn the usual way, as its numbers go their own way. */
  own: number
}
type Told = { value: Int32Array; seen: number; changed: number }

export function plainOn({ idOf, fieldsOf } = fieldsIn()) {
  /** One list, for one camera. `likely` are names that change for all, `handed` those that
      come with each draw. */
  return function plain<D extends { program: Numbered }>(likely: string[], handed: string[]) {
    const kept = new Map<number, Plain<D>>()
    const ways: number[] = []
    for (const name of likely) ways[idOf(name)] = shared
    for (const name of handed) ways[idOf(name)] = given
    const order = handed.map(idOf)
    /** What is shared: its value in this picture. */
    const told: (Told | undefined)[] = []
    /** A name that has just changed for one draw. The next one that has it settles whether it
        does so for all. */
    const suspects = new Map<number, { by: number; at: number; seen: boolean; value: Int32Array }>()
    // Which programs have all that is shared told in this picture.
    const ready = new Map<Numbered, number>()
    let frame = 0
    const count = { plain: 0, usual: 0, own: 0 }

    const alone = (id: number) => {
      const was = ways[id]
      ways[id] = single
      told[id] = undefined
      const suspect = suspects.get(id)
      suspects.delete(id)
      const k = suspect && kept.get(suspect.by)
      if (k && !suspect.seen) k.own = frame + rest
      // What the others held together may be of an earlier picture.
      if (was === shared)
        for (const k of kept.values()) if (k.fields.some((f) => f.id === id)) k.times = 0
    }
    const same = (words: Uint32Array, now: Int32Array, value: Int32Array) => {
      if (value.length !== words.length) return false
      for (let i = 0; i < words.length; i++) if (now[words[i]] !== value[i]) return false
      return true
    }
    const pick = (words: Uint32Array, now: Int32Array) => {
      const value = new Int32Array(words.length)
      for (let i = 0; i < words.length; i++) value[i] = now[words[i]]
      return value
    }
    // What is shared, as a draw has it that was just made. Only one that had what all had
    // before may tell the others what comes next.
    function tell(
      id: number,
      words: Uint32Array,
      now: Int32Array,
      old: Plain<D> | undefined,
      stage: number,
    ) {
      const known = told[id]
      if (known?.seen === frame) {
        if (!same(words, now, known.value)) alone(id)
        return
      }
      if (!old) return
      if (!known) {
        told[id] = { value: pick(words, now), seen: frame, changed: frame }
        return
      }
      if (old.last < known.changed) return
      // Unless nobody told anything when it was last drawn, it differs from the others.
      if (known.seen >= old.last && !same(words, old.data[stage], known.value)) return alone(id)
      known.seen = frame
      if (same(words, now, known.value)) return
      known.value = pick(words, now)
      known.changed = frame
    }
    // Two draws changed alike. If all others had the same before, it changes for all.
    function share(id: number, was: Int32Array, is: Int32Array) {
      for (const { fields, data } of kept.values())
        for (const { id: one, stage, words } of fields)
          if (one === id && !same(words, data[stage], was) && !same(words, data[stage], is))
            return alone(id)
      suspects.delete(id)
      ways[id] = shared
      told[id] = { value: is, seen: frame, changed: frame }
    }
    // Whether all that such a program shares was told in this picture.
    function hasAll(program: Numbered) {
      if (ready.get(program) === frame) return true
      for (const { id, words } of fieldsOf(program)) {
        if (suspects.has(id)) return false
        if (ways[id] !== shared) continue
        const known = told[id]
        if (known?.seen !== frame) return false
        if (known.value.length !== words.length) {
          alone(id)
          return false
        }
      }
      ready.set(program, frame)
      return true
    }
    return {
      count,
      /** A picture begins. */
      next() {
        frame++
        count.plain = count.usual = count.own = 0
        if (frame % 1024) return
        for (const [n, k] of kept) if (k.last < frame - 4096) kept.delete(n)
      },
      /** Whether this name changes for all alike. */
      shares: (name: string) => ways[idOf(name)] === shared,
      /** The draw, if it can be made from what is known. */
      known(n: number): Plain<D> | undefined {
        const k = kept.get(n)
        if (!k || k.times < 3 || (n + frame) % parts === 0) return
        if (k.own > frame) {
          count.own++
          return
        }
        return hasAll(k.drawn.program) ? k : undefined
      },
      /** Bring its numbers up to date. */
      fill(k: Plain<D>, values: ArrayLike<number>[]) {
        count.plain++
        const { data, fields, last } = k
        for (const { id, places } of fields) {
          const way = ways[id]
          if (way === shared) {
            const { value, changed } = told[id]!
            if (changed < last) continue
            for (const { stage, words } of places)
              for (let i = 0; i < words.length; i++) data[stage][words[i]] = value[i]
          } else if (way === given) {
            const value = values[order.indexOf(id)]
            for (const { stage, words } of places) {
              const to = floats(data[stage])
              for (let i = 0; i < words.length; i++) to[words[i]] = value[i]
            }
          }
        }
        k.last = frame
        return data
      },
      /** This one was drawn the usual way. `seen` if whoever makes it saw that it is not what
          it was, and will see it again. */
      note(n: number, drawn: D, seen = false) {
        count.usual++
        const { program } = drawn
        const { data } = program
        const old = kept.get(n)
        const again = old?.drawn.program === program
        const fields = again ? old.fields : fieldsOf(program)
        let own = again ? old.own : 0
        for (const { id, stage, words } of fields) {
          const now = data[stage].i
          const way = (ways[id] ??= still)
          if (way === given) continue
          if (way === shared) {
            tell(id, words, now, again ? old : undefined, stage)
            continue
          }
          if (!again) continue
          let changed = false
          const before = old.data[stage]
          for (let i = 0; !changed && i < words.length; i++) changed = now[words[i]] !== before[words[i]]
          if (way === single) {
            if (changed) own = seen ? own : frame + rest
            continue
          }
          const suspect = suspects.get(id)
          if (suspect && suspect.by !== n && (suspect.at === frame || !changed)) {
            if (changed && same(words, now, suspect.value)) {
              share(id, pick(words, before), suspect.value)
            } else {
              alone(id)
              if (changed) own = seen ? own : frame + rest
            }
          } else if (changed) {
            // Nobody else has it, or not in this picture.
            if (suspect?.by === n) {
              alone(id)
              own = seen ? own : frame + rest
            } else suspects.set(id, { by: n, at: frame, seen, value: pick(words, now) })
          } else if (suspect) alone(id)
        }
        if (again) {
          data.forEach(({ i }, stage) => old.data[stage].set(i))
          Object.assign(old, { drawn, own, last: frame, times: old.times + 1 })
        } else
          kept.set(n, {
            drawn,
            fields,
            data: data.map(({ i }) => i.slice()),
            times: 1,
            last: frame,
            own,
          })
      },
      forget: (n: number) => void kept.delete(n),
      clear() {
        kept.clear()
        suspects.clear()
      },
    }
  }
}
const views = new WeakMap<Int32Array, Float32Array>()
function floats(of: Int32Array) {
  let view = views.get(of)
  if (!view) views.set(of, (view = new Float32Array(of.buffer, of.byteOffset, of.length)))
  return view
}
