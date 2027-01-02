// Draws that are written down once and repeated. Most draws of a frame differ from those of
// the last one only in what the camera says: where it stands, and which way the light comes
// from there. So every draw is kept as the card takes it, with a copy of its numbers, and
// the lot is played back in a few calls.
//
// Nobody has to say which numbers change. For each name two draws are watched: they are made
// the usual way in every frame. Where both changed alike, all that held the same before get
// the new value. A name that most draws have with one and the same value is watched too, though it
// never changed yet: the place of a shadow map may move for the first time after minutes, and then
// all of its numbers have to come in one picture. Where they differ, the number belongs to each draw alone, and a draw in
// which such a number moves is not repeated for a while. Each draw also has its turn every so
// often, so whatever nobody noticed is put right by itself.
//
// While the eye turns, a dozen names change for hundreds of draws in every frame. So a value
// that many draws hold is kept once, and the card itself writes it to each of them.
//
// All of it is there twice. The card can't write into numbers that dots are still finished with,
// and whatever comes after waits as well, so the next picture could not begin before the last
// one was through. Each picture with other numbers takes the side that the last one left alone.

import { programsOn } from './programs.ts'
import type { Shows } from './shows.ts'
import { probe } from './switches.ts'

/** One draw, as the card takes it. */
export interface Drawn {
  /** Draws only where it stands and which triangle it is (shows.ts). */
  bare?: GPURenderPipeline
  /** The same finish at the corners, for its small triangles. Until it is made they keep their dots. */
  small?: { made?: GPURenderPipeline }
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
  /** The same draw for another list, which goes its own way from now on. None if something it takes is gone. */
  with(own: Own): Drawn | undefined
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

type Kept = {
  drawn: Drawn
  fields: Field[]
  /** Where its numbers are among all, in words, one place for each stage. */
  at: number[]
  /** Drawn the usual way in a picture before this one, so it can be repeated. */
  ripe: boolean
  /** The part that it is in. */
  part: number
  /** The last frame in which it got other pictures. */
  stirred: number
  /** And the one before that. */
  before: number
  /** For how many frames it is not repeated, as its numbers go their own way. */
  own: number
  /** For how many it was not, the last time. */
  waited: number
  /** It begins to with the next frame. In this one it is still counted on. */
  leaves: boolean
  watched: boolean
  /** It is drawn the usual way in this frame, or in the next, to find out what a name of it holds. */
  asked: boolean
  asks: boolean
  /** In which frame it was last drawn the usual way. */
  noted: number
  /**
   * What was found changed in this frame: which field, and where in `log` the value stands
   * that it had, followed by the one it has.
   */
  changed: number[]
  /** Whether it is written down with its finish at the corners too, for its small triangles. */
  small: boolean
  /** The values it holds together with others, by field, while it is repeated. */
  holds?: (Held | undefined)[]
}
/** A value that some draws hold for a name. */
type Held = { value: Int32Array; many: number; at: number }
/** One name in a program: its number, and where its value is, in each stage that has it. */
type Field = { id: number; stage: number; words: Uint32Array; places: Place[] }
type Place = { stage: number; words: Uint32Array }
/** What a camera has for itself: the corners it draws, how many, and a picture in place of another. */
export type Own = { index: GPUBuffer; args: GPUBuffer; pictures: Map<object, object>; shows?: Shows }
/** What one list knows, for another to begin with. */
type Known = {
  kept: [number, Kept][]
  ways: number[]
  numbers: Int32Array<ArrayBuffer>
  used: number
  frame: number
  empty: [Drawn['program'], number[][]][]
  /** Which draws are watched for each name, or nothing if that has to be found out anew. */
  watched?: (Kept[] | undefined)[]
  few: boolean
  apart: Apart[]
}
/** Of a name whose values came apart: how often, when last, and when they are held together again. */
type Apart = { times: number; last: number; until: number } | undefined
/** What a name does: nobody saw it change, it changes for all alike, or for one alone. */
const still = 0,
  shared = 1,
  single = 2

// A few draws are in each, so that few have their turn in a frame.
const quiet = 64
/** A part may hold so many draws more than the mean for the sake of those drawn in the same way. */
const together = 4
// What gets other pictures is written down again each time, with all that is in its part. A
// picture that sharpens does so in every frame for a while, so whatever shows it moves to these.
// What gets another one only now and then stays, or these few parts would soon hold half of all.
const restless = 8
/** So many parts at most are written down again in one picture for finishes that only save time. */
const refined = 2
const parts = quiet + restless
/**
 * So many parts are written down in each picture for the side that has its turn when something moves. Without
 * that the first picture after a rest wrote all of them at once, which took it some 40 ms in a large scene.
 */
const early = 2
/** And only for a view that has had so many pictures. */
const lasting = 8
/** Within how many frames it has to change twice. */
const often = 3
/** For how many frames nothing of it may have changed before it goes back. */
const settled = 20
const block = 64
const rest = 600
/** Values may come apart so often, each time within `rest` frames of the last, before draws keep a name for themselves. */
const patience = 3

/** Where a value is among the numbers of its stage, in words. */
function* wordsOf({ offset, stride, count, rows, columns }: Span) {
  for (let n = 0; n < count; n++)
    for (let c = 0; c < columns; c++)
      for (let r = 0; r < rows; r++) yield (offset + n * stride) / 4 + 4 * c + r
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
export const spreading = { code: spread }

type Bundles = { full: GPURenderBundle; bare?: GPURenderBundle; second?: GPURenderBundle }
/** The numbers on the card, what draws with them, and what they still lack. */
type Side = {
  buffer?: GPUBuffer
  /** Programs may share a layout, but each has blocks of its own size. */
  groups: Map<Drawn['program'], GPUBindGroup>
  /** Without `full` where only the finishes have to be written down again. */
  bundles: ((Omit<Bundles, 'full'> & Partial<Bundles>) | undefined)[]
  /** What the card takes to write what many hold together. */
  writes?: GPUBindGroup
  /** Whether all numbers are others, those of which draws, and what is held together. */
  moved: boolean
  touched: Set<Kept>
  turned: boolean
}

export function againOn(
  device: GPUDevice,
  /** Destroys something once all is handed over that may still be drawn from it. */
  drop: (thing?: { destroy(): void }) => void,
) {
  let pipeline: GPUComputePipeline | undefined
  // Names get numbers, as there are a hundred in each program and a few draws are compared
  // whole in every frame.
  const ids = new Map<string, number>()
  const idOf = (name: string) => {
    let id = ids.get(name)
    if (id === undefined) ids.set(name, (id = ids.size))
    return id
  }
  const known = new WeakMap<Drawn['program'], Field[]>()
  function fieldsOf(program: Drawn['program']) {
    let fields = known.get(program)
    if (!fields) {
      known.set(program, (fields = []))
      const seen = new Set<object>()
      for (const [name, at] of program.locations) {
        if (seen.has(at) || !at.places.length) continue
        seen.add(at)
        const places = at.places.map((place) => ({
          stage: place.stage,
          words: Uint32Array.from(wordsOf(place)),
        }))
        fields.push({ id: idOf(name), ...places[0], places })
      }
    }
    return fields
  }
  /**
   * One list, for one camera. `likely` are names of numbers that will change. With `shows`
   * whatever can be drawn bare draws only the triangles that show.
   */
  return function repeats(likely: string[] = [], shows?: Shows, from?: Known) {
    const kept = new Map<number, Kept>(from?.kept)
    /** What each name does. One that is not in it yet is still. */
    const ways: number[] = [...(from?.ways ?? [])]
    for (const name of likely) ways[idOf(name)] = shared
    /** The draws that are watched for a name. */
    let watched: (Kept[] | undefined)[] = from?.watched ?? []
    const apart: Apart[] = [...(from?.apart ?? [])]
    /** When all were last asked for a name that nobody watches, and how long that is not done again. */
    let asked = -rest,
      pause = settled
    let numbers = from?.numbers ?? new Int32Array(1 << 16),
      used = from?.used ?? 0,
      turn = 0,
      frame = from?.frame ?? 0,
      watching = !!from?.watched,
      /** Whether a name is watched by fewer than two, so that whoever comes may be needed. */
      few = from?.few ?? true,
      /** Everything is drawn the usual way: in this frame, and in the next one. */
      whole = false,
      wholeNext = false,
      /** With the next frame one is tried again that went its own way, so others may be watched. */
      returns = false
    // The values that changed in this frame, and in which draws.
    let log = new Int32Array(1 << 12),
      logged = 0
    const found: Kept[] = []
    // What draws hold together, by name, and where the card writes it. All values lie in one
    // list, so that they go to the card as they are.
    let held: (Held[] | undefined)[] = []
    let pool = new Int32Array(1 << 12),
      pooled = 0,
      // How much of it belongs to values that nobody holds any more.
      wasted = 0
    // What the card is told: where a value goes among the numbers, and where it is in the list.
    let aims = new Uint32Array(1 << 14)
    /** Room for a value in the list. */
    function placeFor(length: number): Held {
      if (pooled + length > pool.length) {
        // Make room for twice as much as is in use, and leave out what is not.
        const old = held
        pool = new Int32Array(2 * (pooled - wasted + length) + 1024)
        pooled = wasted = 0
        for (const all of old)
          for (const one of all ?? []) {
            pool.set(one.value, pooled)
            one.at = pooled
            one.value = pool.subarray(pooled, (pooled += one.value.length))
          }
      }
      const at = pooled
      pooled += length
      return { value: pool.subarray(at, pooled), many: 0, at }
    }
    function heldAnew() {
      // Whoever still holds a value of the old list keeps it.
      held = []
      pool = new Int32Array(pool.length)
      pooled = wasted = 0
    }
    let joined = false,
      listed = false
    let values: GPUBuffer | undefined, places: GPUBuffer | undefined
    let targets = 0
    let uses: Set<object> | undefined
    const sides = [0, 1].map((): Side => ({
      groups: new Map(),
      bundles: [],
      moved: true,
      touched: new Set(),
      turned: false,
    }))
    let side = sides[0]
    let played = 0
    const touch = (k: Kept) => sides.forEach(({ touched }) => touched.add(k))
    const turnAll = () => sides.forEach((one) => (one.turned = true))
    const moveAll = () => sides.forEach((one) => (one.moved = true))
    /** This part has to be written down again. */
    const anewWith = (part: number) => sides.forEach(({ bundles }) => (bundles[part] = undefined))
    const anewAll = () => sides.forEach((one) => (one.bundles = []))
    /** Places among the numbers that nobody has any more. */
    const empty = new Map<Drawn['program'], number[][]>(from?.empty)
    /** `searched` is how often it was found out whom to watch, which goes through every number of all. */
    const told = { repeated: 0, usual: 0, own: 0, watched: 0, made: 0, searched: 0 }
    const repeated = (k: Kept) => k.ripe && !k.own && !k.watched && !k.asked
    function join(k: Kept) {
      k.holds = k.fields.map(({ id, stage, words }) => {
        if (ways[id] !== shared) return
        const at = k.at[stage]
        const all = (held[id] ??= [])
        let one = all.find(({ value }) => {
          if (value.length !== words.length) return false
          for (let i = 0; i < words.length; i++) if (value[i] !== numbers[at + words[i]]) return false
          return true
        })
        if (!one) {
          one = placeFor(words.length)
          for (let i = 0; i < words.length; i++) one.value[i] = numbers[at + words[i]]
          all.push(one)
        }
        one.many++
        return one
      })
      listed = false
      touch(k)
    }
    /** Puts a value where a draw has it, in each stage. */
    function lie(k: Kept, f: number, value: Int32Array, into = numbers) {
      for (const { stage, words } of k.fields[f].places)
        for (let i = 0; i < words.length; i++) into[k.at[stage] + words[i]] = value[i]
    }
    // It takes back what it held together with others.
    function part(k: Kept) {
      k.holds!.forEach((one, f) => {
        if (!one) return
        lie(k, f, one.value)
        const all = held[k.fields[f].id]
        if (--one.many || !all?.includes(one)) return
        all.splice(all.indexOf(one), 1)
        wasted += one.value.length
      })
      k.holds = undefined
      listed = false
    }
    function joinAll() {
      for (const k of kept.values()) if (k.holds) part(k)
      heldAnew()
      for (const k of kept.values()) if (repeated(k)) join(k)
      joined = true
    }
    // Where the card writes what is held together.
    function lay() {
      // This runs in nearly every picture while somebody walks, so it makes no lists of its own.
      let n = 0
      for (const k of kept.values()) {
        if (!k.holds) continue
        for (let f = 0; f < k.holds.length; f++) {
          const one = k.holds[f]
          if (!one) continue
          for (const { stage, words } of k.fields[f].places) {
            const to = k.at[stage],
              { length } = words
            if (n + 2 * length > aims.length) {
              const more = new Uint32Array(2 * aims.length + 2 * length)
              more.set(aims)
              aims = more
            }
            for (let i = 0; i < length; i++) {
              aims[n++] = to + words[i]
              aims[n++] = one.at + i
            }
          }
        }
      }
      targets = n / 2
      const room = (old: GPUBuffer | undefined, bytes: number) => {
        if (old && old.size >= bytes && old.size < 4 * bytes) return old
        drop(old)
        return device.createBuffer({
          size: Math.max(256, 8 * Math.ceil((1.5 * bytes) / 8)),
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        })
      }
      places = room(places, 4 * n)
      values = room(values, 4 * pooled)
      if (n) device.queue.writeBuffer(places, 0, aims, 0, n)
      for (const one of sides) one.writes = undefined
      listed = true
      turnAll()
    }
    function write() {
      if (!targets) return
      device.queue.writeBuffer(values!, 0, pool, 0, pooled)
      pipeline ??= programsOn(device).of(spreading)
      side.writes ??= device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: places!, size: 8 * targets } },
          { binding: 1, resource: { buffer: values! } },
          { binding: 2, resource: { buffer: side.buffer! } },
        ],
      })
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, side.writes)
      const groups = Math.ceil(targets / 64),
        wide = Math.min(groups, 65535)
      pass.dispatchWorkgroups(wide, Math.ceil(groups / wide))
      pass.end()
      device.queue.submit([encoder.finish()])
    }

    /** Where the numbers of a side lie. With a larger place all that draws from it is written down anew. */
    function roomFor(side: Side) {
      if (side.buffer && side.buffer.size >= numbers.byteLength) return side.buffer
      drop(side.buffer)
      side.writes = undefined
      side.groups.clear()
      side.bundles = []
      side.moved = true
      return (side.buffer = device.createBuffer({
        size: numbers.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      }))
    }
    /** Give the card all numbers that it lacks. */
    function send() {
      const lacks = ({ buffer, moved, touched, turned }: Side) =>
        !buffer || buffer.size < numbers.byteLength || moved || !!touched.size || turned
      if (!lacks(side)) return
      if (side.buffer && !probe?.waits) side = sides[1 - sides.indexOf(side)]
      const { touched } = side
      const buffer = roomFor(side)
      // Each call costs as much as sixteen kilobytes and more.
      if (side.moved || 4 * touched.size > kept.size)
        device.queue.writeBuffer(buffer, 0, numbers, 0, used)
      else if (touched.size) {
        const ranges = [...touched]
          .flatMap(({ at, drawn }) => drawn.program.data.map(({ i }, k) => [at[k], at[k] + i.length]))
          .sort((a, b) => a[0] - b[0])
        let [from, to] = ranges[0]
        for (const [a, z] of [...ranges, [Infinity, 0]]) {
          // What lies between may go along: `write` puts right what many draws hold in common.
          if (a - to < 4096) to = Math.max(to, z)
          else {
            device.queue.writeBuffer(buffer, 4 * from, numbers, from, to - from)
            ;[from, to] = [a, z]
          }
        }
      }
      write()
      side.moved = side.turned = false
      touched.clear()
    }

    /** The names that never changed and that a quarter of all draws have, with the same value. */
    function common() {
      const all: ({ in: Kept; f: number; many: number } | undefined)[] = []
      for (const k of kept.values())
        for (let f = 0; f < k.fields.length; f++) {
          const { id } = k.fields[f]
          if (ways[id]) continue
          const one = all[id]
          if (!one) all[id] = { in: k, f, many: 1 }
          else if (one.many && same(k, f, one.in, one.f)) one.many++
          else one.many = 0
        }
      return all.flatMap((one, id) => (one && one.many > 2 && 4 * one.many >= kept.size ? [id] : []))
    }
    /** Whether two draws have the same value for a name. */
    function same(k: Kept, f: number, l: Kept, g: number) {
      const a = k.fields[f],
        b = l.fields[g]
      if (a.words.length !== b.words.length) return false
      const mine = k.holds?.[f]?.value,
        other = l.holds?.[g]?.value
      if (mine && mine === other) return true
      const at = k.at[a.stage],
        to = l.at[b.stage]
      for (let i = 0; i < a.words.length; i++)
        if (
          (mine ? mine[i] : numbers[at + a.words[i]]) !== (other ? other[i] : numbers[to + b.words[i]])
        )
          return false
      return true
    }
    /** A number that is the same for equal values, and seldom for others. */
    function markOf(k: Kept, f: number) {
      const { stage, words } = k.fields[f]
      const mine = k.holds?.[f]?.value,
        at = k.at[stage]
      let mark = words.length
      for (let i = 0; i < words.length; i++)
        mark = Math.imul(mark ^ (mine ? mine[i] : numbers[at + words[i]]), 0x01000193) ^ (mark >>> 15)
      return mark
    }
    // Two for each value that several draws have for a name, and few in all. A camera's matrix is
    // one value for all that stands as it was built, and another for all that is mirrored.
    function watch() {
      watching = true
      told.searched++
      const before = new Set([...kept.values()].filter((k) => k.watched))
      for (const k of before) k.watched = false
      watched = []
      ways.forEach((way, id) => {
        if (way === shared) watched[id] = []
      })
      for (const id of common()) watched[id] = []
      type Group = { id: number; in: Kept; f: number; many: number; by: number; asks: boolean }
      const groups: Group[][] = []
      /** By name: those whose values have the same mark. */
      const marked: Map<number, Group[]>[] = []
      // Those that hold a value together are alike, so only the first of them is looked at.
      const holding = new Map<Held, Group>()
      const members: { k: Kept; groups: Group[]; most: number }[] = []
      for (const k of kept.values()) {
        if (k.own) continue
        const mine: Group[] = []
        for (let f = 0; f < k.fields.length; f++) {
          const { id } = k.fields[f]
          if (!watched[id]) continue
          const value = k.holds?.[f]
          const known = value && holding.get(value)
          if (known) {
            known.many++
            mine.push(known)
            continue
          }
          const all = (groups[id] ??= [])
          const marks = (marked[id] ??= new Map())
          const mark = markOf(k, f)
          const alike = marks.get(mark)
          let one = alike?.find((group) => same(k, f, group.in, group.f))
          if (!one) {
            if (all.length > 63) continue
            all.push((one = { id, in: k, f, many: 0, by: 0, asks: false }))
            if (alike) alike.push(one)
            else marks.set(mark, [one])
          }
          if (value) holding.set(value, one)
          one.many++
          mine.push(one)
        }
        members.push({ k, groups: mine, most: mine.length })
      }
      groups.forEach((all, id) => {
        all.sort((a, b) => b.many - a.many)
        all.forEach((one, i) => {
          if (!i || (ways[id] === shared && i < 6 && one.many > 3)) one.asks = true
        })
      })
      for (;;) {
        let best: (typeof members)[number] | undefined,
          most = 0
        for (const member of members) {
          // Fewer and fewer are left to ask for, so nobody has more than when last counted.
          if (member.most <= most || member.k.watched) continue
          let has = 0
          for (const one of member.groups) if (one.by < 2 && one.asks) has++
          member.most = has
          if (has > most) [best, most] = [member, has]
        }
        if (!best) break
        best.k.watched = true
        for (const one of best.groups)
          if (one.by < 2 && one.asks) {
            one.by++
            watched[one.id]!.push(best.k)
          }
      }
      for (const k of kept.values()) if (k.watched !== before.has(k)) anewWith(k.part)
      few = watched.some((some) => some && some.length < 2)
    }
    // Whether two values in the log are the same.
    function agree(a: number, b: number, length: number) {
      for (let i = 0; i < length; i++) if (log[a + i] !== log[b + i]) return false
      return true
    }
    /** What changed for a name in a draw: where in the log, and how long a value is. */
    function changeOf(k: Kept, id: number) {
      for (let c = 0; c < k.changed.length; c += 2) {
        const { id: one, words } = k.fields[k.changed[c]]
        if (one === id) return { at: k.changed[c + 1], length: words.length }
      }
    }
    /** Whether a draw has the value for a name that stands at a place in the log, or in a list. */
    function stands(k: Kept, id: number, at: number, from: Int32Array = log) {
      const field = k.fields.find((one) => one.id === id)
      if (!field) return false
      const { stage, words } = field
      for (let i = 0; i < words.length; i++)
        if (numbers[k.at[stage] + words[i]] !== from[at + i]) return false
      return true
    }
    /**
     * Has every draw with one of these names drawn the usual way in the next frame. Most names
     * belong to a few draws, such as those of one plant or one pool. To draw all for them would
     * hold up a picture whenever something of a kind first moves.
     */
    function ask(names: boolean[]) {
      const programs = new Map<Drawn['program'], boolean>()
      let many = 0
      for (const k of kept.values()) {
        const { program } = k.drawn
        let has = programs.get(program)
        if (has === undefined) programs.set(program, (has = k.fields.some(({ id }) => names[id])))
        k.asks = has
        if (has) many++
      }
      if (2 * many < kept.size) return
      wholeNext = true
      for (const k of kept.values()) k.asks = false
    }
    /**
     * Draws that held one value for a name have several from now on. It may have been for a single picture, as when
     * something came between two draws, or one of them moves by itself. So whoever told of it goes its own way
     * for a while, and all others are asked. Only a name that comes apart again and again is left to each draw, and
     * not for good: what nobody watches stays as it was until a draw has its turn, a second or two after a leap.
     */
    function tear(id: number, by: Kept[]) {
      const had = apart[id]
      const times = had && frame - had.last < rest ? had.times + 1 : 1
      const alone = times > patience
      apart[id] = { times, last: frame, until: alone ? frame + rest : 0 }
      if (alone) ways[id] = single
      else for (const k of by) k.leaves = true
      watching = joined = false
    }
    // Carry over what changed.
    function carry() {
      /** By name: each value that changed, as it was and as it is. */
      const news: NonNullable<ReturnType<typeof changeOf>>[][] = []
      /** Names that nobody could say anything about in this frame. */
      const unsaid: boolean[] = []
      watched.forEach((some, id) => {
        if (!some) return
        const here = some.filter((k) => k.noted === frame)
        // One that never changed is only carried over if two say so.
        if (here.length < some.length) {
          if (!ways[id]) return
          unsaid[id] = true
        }
        const all: (typeof news)[number] = []
        /** Whether two that had the same value now have different ones. */
        let torn = false
        for (const k of here) {
          const change = changeOf(k, id)
          if (!change) continue
          const { at, length } = change
          const one = all.find((one) => one.length === length && agree(one.at, at, length))
          if (!one) all.push(change)
          else if (!agree(one.at + length, at + length, length)) torn = true
        }
        if (!all.length) return
        for (const k of here)
          if (!changeOf(k, id) && all.some(({ at }) => stands(k, id, at))) torn = true
        if (torn) {
          tear(id, here)
          unsaid[id] = true
        } else news[id] = all
      })
      for (const k of found) {
        for (let c = 0; c < k.changed.length; c += 2) {
          if (k.watched) break
          const { id, words } = k.fields[k.changed[c]],
            { length } = words
          const all = news[id],
            was = k.changed[c + 1],
            now = was + length
          if (all?.some((one) => one.length === length && agree(one.at, was, 2 * length))) continue
          // Whoever found out has the new value a frame before those that were asked.
          if (
            k.asked &&
            all?.some((one) => one.length === length && agree(one.at + length, now, length))
          )
            continue
          // Those that are watched did not come, so this may be a change for all.
          if (unsaid[id] && !all) continue
          // Nobody watches such a name, so the others may have changed as well.
          if (ways[id] === single && !k.own && !k.asked && frame - asked >= pause) {
            // Where they really move one by one, asking tells little, so it is done ever more seldom.
            pause = frame - asked < rest ? Math.min(rest, 2 * pause) : settled
            asked = frame
            unsaid[id] = true
          }
          if (ways[id]) k.leaves = true
          else {
            ways[id] = shared
            watching = joined = false
            unsaid[id] = true
          }
        }
        k.changed.length = 0
      }
      found.length = 0
      if (unsaid.length) ask(unsaid)
      news.forEach((all, id) => {
        // Changed for the first time, so nothing is held together yet: each takes it by itself.
        if (!ways[id]) {
          ways[id] = shared
          watching = joined = false
          for (const k of kept.values()) {
            if (k.noted === frame) continue
            const field = k.fields.find((one) => one.id === id)
            if (!field) continue
            const change = all.find(
              ({ at, length }) => field.words.length === length && stands(k, id, at),
            )
            if (!change) {
              k.leaves = true
              continue
            }
            const { at, length } = change
            for (const { stage, words } of field.places)
              for (let i = 0; i < length; i++) numbers[k.at[stage] + words[i]] = log[at + length + i]
            touch(k)
          }
          return
        }
        const has = ({ value }: Held, at: number, length: number) => {
          if (value.length !== length) return false
          for (let i = 0; i < length; i++) if (value[i] !== log[at + i]) return false
          return true
        }
        // Some values stay while others change: who walks straight on turns nothing.
        const some = (watched[id] ?? []).filter((k) => k.noted === frame)
        for (const one of held[id] ?? []) {
          const change = all.find(({ at, length }) => has(one, at, length))
          if (change) {
            const { at, length } = change
            one.value.set(log.subarray(at + length, at + 2 * length))
            turnAll()
          } else if (!some.some((k) => stands(k, id, 0, one.value)))
            for (const k of kept.values()) if (k.holds?.includes(one)) k.leaves = true
        }
      })
    }
    function leave(n: number) {
      const k = kept.get(n)
      if (!k) return
      if (k.holds) part(k)
      for (const { touched } of sides) touched.delete(k)
      if (k.changed.length) found.splice(found.indexOf(k), 1)
      kept.delete(n)
      crowd = undefined
      const { program } = k.drawn
      const places = empty.get(program)
      if (places) places.push(k.at)
      else empty.set(program, [k.at])
      anewWith(k.part)
      uses = undefined
      if (k.watched) watching = false
    }
    function move(k: Kept, to: number) {
      anewWith(k.part)
      anewWith(to)
      k.part = to
      crowd = undefined
    }
    // How many draws each part has, and where the next one goes that is drawn in this way.
    let crowd: number[] | undefined
    const homes = new WeakMap<GPURenderPipeline, number>()
    /**
     * Draws of one way stand in one part, as far as that stays small. To change the way costs the browser more
     * than a draw, and between two parts nothing stays as it was.
     */
    function partFor({ pipeline }: Drawn) {
      if (!crowd) {
        crowd = Array(parts).fill(0) as number[]
        for (const { part } of kept.values()) crowd[part]++
      }
      let at = homes.get(pipeline)
      if (at === undefined || crowd[at] >= kept.size / quiet + together) {
        at = 0
        for (let i = 1; i < quiet; i++) if (crowd[i] < crowd[at]) at = i
        homes.set(pipeline, at)
      }
      return at
    }
    /**
     * Has those written down again whose finish for small triangles has come since. One finish serves
     * many draws, and to write them all in one picture took it up to 0.14 s. So only a few parts have their
     * turn in each picture, and the other draws keep their dots until then.
     */
    function refine() {
      const open = new Set<number>()
      for (const k of kept.values()) {
        const { drawn, part } = k
        const small = !!drawn.bare && !!drawn.small?.made
        if (small === k.small) continue
        // Those that are written in this picture anyway, or lost their finish, don't wait.
        const now = !small || open.has(part) || sides.every(({ bundles }) => !bundles[part])
        if (!now && open.size === refined) continue
        k.small = small
        if (!now) open.add(part)
        // What finds out which triangles show knows no finish, so that stays as it is.
        for (const { bundles } of sides) if (bundles[part]) bundles[part].full = undefined
      }
    }
    /** It got other pictures. If that happens again soon, few others are written down with it. */
    function stir(k: Kept) {
      if (k.stirred !== frame) k.before = k.stirred
      k.stirred = frame
      anewWith(k.part)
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
        told.usual = logged = 0
        whole = wholeNext
        wholeNext = returns = false
        kept.forEach((k, n) => {
          // Only between frames, or it would be drawn twice in one or not at all.
          if (k.part < quiet) {
            if (k.stirred === frame - 1 && k.stirred - k.before <= often) move(k, quiet + (n % restless))
          } else if ((k.part === turn || !side.bundles[k.part]) && frame - k.stirred > settled)
            // Its part is written down again anyway.
            move(k, partFor(k.drawn))
          const before = repeated(k)
          // It is tried again soon, as others may have the same value by then, and later each time.
          if (k.own && !--k.own) watching = false
          if (k.leaves) k.own = k.waited = Math.min(rest, 8 * k.waited || 8)
          if (k.own === 1) returns = true
          k.leaves = false
          k.asked = k.asks
          k.asks = false
          k.ripe = true
          if (before !== repeated(k)) anewWith(k.part)
        })
        apart.forEach((one, id) => {
          if (ways[id] !== single || frame < one!.until) return
          ways[id] = shared
          watching = joined = false
        })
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
      /** Between frames: whether this one may have to be drawn the usual way in the next. */
      due(n: number) {
        const k = kept.get(n)
        return (
          !k ||
          !watching ||
          wholeNext ||
          returns ||
          !repeated(k) ||
          k.leaves ||
          k.asks ||
          // Those that often get other pictures change their part, and with it their turn.
          k.part >= quiet ||
          k.stirred === frame ||
          k.part === (frame + 1) % parts
        )
      },
      /** Whether this one has to be drawn the usual way in this frame. */
      needs(n: number) {
        const k = kept.get(n)
        return !k || whole || k.part === turn || !repeated(k)
      },
      /** This one was drawn the usual way. */
      note(n: number, drawn: Drawn) {
        if (kept.get(n)?.drawn.pictures !== drawn.pictures) uses = undefined
        told.usual++
        const { program } = drawn
        const old = kept.get(n)
        if (old?.drawn.program === program) {
          // While everything is drawn anyway there is nothing to find out.
          if (!whole)
            for (let f = 0; f < old.fields.length; f++) {
              const { stage, words } = old.fields[f]
              const now = program.data[stage].i,
                at = old.at[stage],
                before = old.holds?.[f]?.value,
                { length } = words
              let same = true
              for (let i = 0; same && i < length; i++)
                same = now[words[i]] === (before ? before[i] : numbers[at + words[i]])
              if (same) continue
              if (!before) touch(old)
              if (!old.changed.length) found.push(old)
              old.changed.push(f, logged)
              if (logged + 2 * length > log.length) {
                const more = new Int32Array(2 * (logged + 2 * length))
                more.set(log)
                log = more
              }
              for (let i = 0; i < length; i++) {
                log[logged + i] = before ? before[i] : numbers[at + words[i]]
                log[logged + length + i] = now[words[i]]
              }
              logged += 2 * length
            }
          program.data.forEach(({ i }, stage) => numbers.set(i, old.at[stage]))
          if (whole) {
            // What it held is of the last frame.
            old.holds = undefined
            held = []
            joined = false
            moveAll()
          }
          old.noted = frame
          const { drawn: before } = old
          const same =
            before.pipeline === drawn.pipeline &&
            before.bare === drawn.bare &&
            before.small === drawn.small &&
            before.index === drawn.index &&
            before.args === drawn.args &&
            before.vertices.length === drawn.vertices.length &&
            before.vertices.every(
              ({ gpu, offset }, i) =>
                gpu === drawn.vertices[i].gpu && offset === drawn.vertices[i].offset,
            )
          if (before.pictures !== drawn.pictures) stir(old)
          else if (!same) anewWith(old.part)
          old.drawn = drawn
          return
        }
        if (old) leave(n)
        // The place of one that left, if it was as large.
        const at =
          empty.get(program)?.pop() ??
          program.data.map(({ i }) => {
            const at = used
            used += block * Math.ceil(i.length / block)
            return at
          })
        if (used > numbers.length) {
          const more = new Int32Array(Math.max(used, 2 * numbers.length))
          more.set(numbers)
          numbers = more
        }
        program.data.forEach(({ i }, stage) => numbers.set(i, at[stage]))
        const one: Kept = {
          drawn,
          part: partFor(drawn),
          stirred: -1,
          before: -rest,
          fields: fieldsOf(program),
          at,
          ripe: false,
          leaves: false,
          asked: false,
          asks: false,
          own: 0,
          waited: 0,
          watched: false,
          noted: frame,
          changed: [],
          small: false,
        }
        kept.set(n, one)
        if (crowd) crowd[one.part]++
        // Only its own numbers are new. All of them are some megabytes in a large scene.
        touch(one)
        anewWith(one.part)
        if (few) watching = false
      },
      /** Where the draws stand that are kept with a second one for their small triangles. */
      *smalls() {
        for (const { drawn, small } of kept.values()) if (small) yield drawn.offset
      },
      /** What repeats all that was not drawn the usual way. */
      play(): Bundles[] {
        carry()
        if (!whole) {
          if (!listed) lay()
          send()
        }
        if (shows) refine()
        const { bundles } = side
        // How many are in each part, and which, where it has to be written down again.
        const many = new Int32Array(parts)
        const anew = new Map<number, Kept[]>()
        told.repeated = told.own = told.watched = 0
        for (const k of kept.values()) {
          if (k.own) told.own++
          if (k.watched) told.watched++
          const { part } = k
          if (!repeated(k)) continue
          if (!whole && part !== turn) told.repeated++
          many[part]++
          if (bundles[part]?.full || part === turn) continue
          const some = anew.get(part)
          if (some) some.push(k)
          else anew.set(part, [k])
        }
        const play: Bundles[] = []
        if (whole) return play
        for (let part = 0; part < parts; part++) {
          if (part === turn || !many[part]) continue
          if (!bundles[part]?.full) writeDown(side, part, anew.get(part)!)
          play.push(bundles[part] as Bundles)
        }
        // A mirror on the way may have no more than a few pictures, and would never draw from that.
        if (!probe?.waits && ++played > lasting) writeEarly(many)
        return play
      },
      /** Leave out what can no longer be drawn. It is drawn the usual way and kept anew. */
      check() {
        for (const [n, k] of kept) {
          const { pictures } = k.drawn
          if (!k.drawn.holds()) leave(n)
          else if (pictures !== k.drawn.pictures) stir(k)
        }
      },
      /**
       * A list for another camera that knows all that this one does. What belongs to a camera is
       * found out as if this one had leapt, by the same draws. `own` is what the other draws from.
       */
      copy(own: Own) {
        const theirs = numbers.slice()
        const all: [number, Kept][] = []
        const twins = new Map<Kept, Kept>()
        for (const [n, k] of kept) {
          const drawn = k.drawn.with(own)
          if (!drawn) continue
          k.holds?.forEach((one, f) => one && lie(k, f, one.value, theirs))
          const twin: Kept = { ...k, drawn, holds: undefined, changed: [] }
          twins.set(k, twin)
          all.push([n, twin])
        }
        const whole = watching && watched.every((some) => !some || some.every((k) => twins.has(k)))
        if (!whole) for (const [, k] of all) k.watched = false
        const same = whole ? watched.map((some) => some?.map((k) => twins.get(k)!)) : undefined
        const places = Array.from(empty, ([program, some]): [Drawn['program'], number[][]] => [
          program,
          [...some],
        ])
        return repeats([], own.shows, {
          kept: all,
          ways,
          numbers: theirs,
          used,
          frame,
          empty: places,
          watched: same,
          few,
          apart,
        })
      },
      /** Drop one, as it will be drawn in another way. The others go on. */
      leave,
      /**
       * The lists that it draws from are others now, with more room. So all is written down again
       * with those, but nothing has to be drawn the usual way. `now` takes the place of `was`.
       */
      renew(was?: GPUBuffer, now?: GPUBuffer) {
        if (was && now) for (const { drawn } of kept.values()) if (drawn.index === was) drawn.index = now
        anewAll()
      },
      clear() {
        kept.clear()
        held = []
        found.length = 0
        for (const { touched } of sides) touched.clear()
        joined = listed = false
        uses = undefined
        used = 0
        empty.clear()
        anewAll()
        watching = false
      },
      end() {
        for (const one of [...sides.map(({ buffer }) => buffer), places, values]) drop(one)
      },
    }
    /** Writes down one part for one side, or only its finishes if the rest still holds. */
    function writeDown(side: Side, part: number, some: Kept[]) {
      const able = shows ? some.filter(({ drawn }) => drawn.bare) : []
      side.bundles[part] = {
        ...(side.bundles[part] ?? {
          bare: able.length ? bundleOf(side, able, true) : undefined,
          second: able.length ? bundleOf(side, able, true, true) : undefined,
        }),
        full: bundleOf(side, some),
      }
    }
    /** Writes down a few parts for the side that comes next. The restless ones would not last until then. */
    function writeEarly(many: Int32Array) {
      const other = sides[1 - sides.indexOf(side)]
      roomFor(other)
      const soon = new Map<number, Kept[]>()
      for (let part = 0; part < quiet && soon.size < early; part++)
        if (many[part] && !other.bundles[part]?.full) soon.set(part, [])
      if (!soon.size) return
      for (const k of kept.values()) if (repeated(k)) soon.get(k.part)?.push(k)
      for (const [part, some] of soon) writeDown(other, part, some)
    }
    function bundleOf(side: Side, some: Kept[], bare = false, second = false) {
      told.made++
      const to = device.createRenderBundleEncoder(
        bare ? shows!.into(some[0].drawn.into.sampleCount) : some[0].drawn.into,
      )
      // What draws alike comes together, and of that what reads the same pictures.
      const by = (wayOf: (one: Kept) => GPURenderPipeline) => (a: Kept, b: Kept) =>
        turnOf(wayOf(a)) - turnOf(wayOf(b)) || turnOf(a.drawn.pictures) - turnOf(b.drawn.pictures)
      some.sort(by(({ drawn }) => (bare ? drawn.bare! : drawn.pipeline)))
      let [pipeline, pictures, index]: [Drawn['pipeline']?, GPUBindGroup?, GPUBuffer?] = []
      to.setBindGroup(2, some[0].drawn.list, [0])
      // Readies all that a draw needs, as far as the last one has it otherwise.
      const ready = ({ drawn, at }: Kept, how: GPURenderPipeline) => {
        const { program } = drawn
        let group = side.groups.get(program)
        if (!group)
          side.groups.set(
            program,
            (group = device.createBindGroup({
              layout: program.numbers!,
              entries: program.data.map(({ i }, binding) => ({
                binding,
                resource: { buffer: side.buffer!, size: i.byteLength },
              })),
            })),
          )
        if (pipeline !== how) to.setPipeline((pipeline = how))
        to.setBindGroup(
          0,
          group,
          at.map((x) => 4 * x),
        )
        if (pictures !== drawn.pictures) to.setBindGroup(1, (pictures = drawn.pictures))
        drawn.vertices.forEach(({ gpu, offset }, i) => to.setVertexBuffer(i, gpu, offset))
      }
      for (const one of some) {
        const { drawn } = one
        ready(one, bare ? drawn.bare! : drawn.pipeline)
        if (bare) {
          shows!.draw(to, drawn.offset, second)
          continue
        }
        const from = shows && drawn.bare ? shows.to : { index: drawn.index, draws: drawn.args }
        if (index !== from.index) to.setIndexBuffer((index = from.index), 'uint32')
        to.drawIndexedIndirect(from.draws, drawn.offset)
      }
      if (bare || !shows) return to.finish()
      // Small triangles have another finish. Each right behind the rest of its draw, the way of drawing would
      // change twice for every one of them. What shows is known by now, so their order is free.
      const small = some.filter((one) => one.small)
      const wayOf = ({ drawn }: Kept) => drawn.small!.made!
      small.sort(by(wayOf))
      for (const one of small) {
        ready(one, wayOf(one))
        if (index !== shows.to.index) to.setIndexBuffer((index = shows.to.index), 'uint32')
        to.drawIndexedIndirect(shows.to.draws, shows.small(one.drawn.offset))
      }
      return to.finish()
    }
    return list
  }
}
/** A number for each thing that draws can have in common, so that they can be put in order by it. */
const turns = new WeakMap<object, number>()
let seen = 0
function turnOf(thing: object) {
  let turn = turns.get(thing)
  if (turn === undefined) turns.set(thing, (turn = ++seen))
  return turn
}
export type Repeats = ReturnType<ReturnType<typeof againOn>>
