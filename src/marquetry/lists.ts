import * as T from 'three'
import { cut } from './cut.ts'
import type { Shape, Store } from './store.ts'

// Pieces that stay on the card. Handing a piece over costs a Mac as much as
// drawing it, so whatever is in view goes in lists that are drawn with one call
// each, however many pieces they hold (tools/poolCost.mjs). A corner in such a
// list names a slot and a vertex of the piece in it, and a small table says which
// piece the slot holds and where it stands. A frame then only sends what is new.
// The card goes through a whole list when any of it changes, so new pieces get a
// list of their own, and one that is not wanted loses its place in the table.

/** How many bits of a corner say which vertex of its piece it is. */
export const own = 11
const width = 1024
// How long a list may become. A longer one takes too much of a frame to write.
const longest = 1.5e6
// Looks at every copy once in so many frames, and lets go of what was not in view
// for as long.
const round = 90
// A step is chosen anew when the eye has moved by this share of its distance. The
// choice is finer by as much, so that it holds until then.
const slack = 0.04

/**
 * The table of slots, for all lists. `unit` is a place for a texture that three does
 * not use, as the table may change between two draws.
 */
export function slotTable(renderer: T.WebGLRenderer, unit: number) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  let data = new Float32Array(4 * width * 64)
  let texture: WebGLTexture | undefined
  const free: number[] = []
  const changed = new Set<number>()
  let top = 0
  // Whether a slot holds a piece, or only waits for its list to be made anew.
  const taken: boolean[] = []
  const write = (slot: number, base: number, place: number) => {
    data[4 * slot] = base
    data[4 * slot + 1] = place
    taken[slot] = base !== 0
    changed.add(Math.floor(slot / width))
  }
  const table = {
    unit,
    take(base: number, place: number) {
      const slot = free.pop() ?? top++
      if (4 * slot >= data.length) {
        const wider = new Float32Array(2 * data.length)
        wider.set(data)
        data = wider
        if (texture) gl.deleteTexture(texture)
        texture = undefined
      }
      write(slot, base, place)
      return slot
    },
    // The card still has corners that name the slot. They draw nothing.
    empty: (slot: number) => write(slot, 0, 0),
    holds: (slot: number) => taken[slot],
    release: (slot: number) => void free.push(slot),
    bind() {
      if (!texture) return
      // Three only goes to the unit if something else is bound there.
      renderer.state.activeTexture(gl.TEXTURE0 + unit)
      renderer.state.bindTexture(gl.TEXTURE_2D, texture, gl.TEXTURE0 + unit)
    },
    /** Put what changed on the card. */
    send() {
      if (!changed.size) return
      const { state } = renderer
      const rows = data.length / 4 / width
      if (!texture) {
        texture = gl.createTexture()!
        table.bind()
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, rows)
        for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
        for (let row = 0; row < rows; row++) changed.add(row)
      } else table.bind()
      state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
      const line = 4 * width
      const order = [...changed].sort((a, b) => a - b)
      for (let i = 0; i < order.length;) {
        const from = order[i]
        let to = from + 1
        while (order[++i] === to) to++
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          from,
          width,
          to - from,
          gl.RGBA,
          gl.FLOAT,
          data,
          line * from,
        )
      }
      changed.clear()
    },
  }
  return table
}
export type Slots = ReturnType<typeof slotTable>
/** A shape set somewhere in the scene. */
export type Copy = {
  /** Where its place begins in the table of places, below nought if it has a fifth row. */
  base: number
  shape: Shape
}
/** What one view shows of a copy. */
export type Seen = {
  copy: Copy
  /** The pieces that suit its distance, for an eye at `eye`, and the slot of each or -1. */
  cut: number[]
  slot: number[]
  eye: T.Vector3
  slope: number
  /** How many of these are in the lists, and how many triangles they have. */
  held: number
  triangles: number
  turn: number
  /** The state of the store when it had to do with less than it wanted. */
  short: number
}
type List = { buffer: WebGLBuffer; seen: Seen[]; pieces: number[]; slots: number[]; corners: number }

let slotOf = new Int32Array(1024),
  marks = new Uint32Array(1024),
  mark = 0
/** The lists of one view of some copies that are drawn with one finish. */
export function listsOf(gl: WebGL2RenderingContext, slots: Slots, store: Store) {
  const all = new Map<Copy, Seen>()
  const fresh: { seen: Seen[]; at: number[] } = { seen: [], at: [] }
  let turn = 0
  let lists: List[] = []
  const live = new Map<List, number>(),
    home = new Map<number, List>()

  const size = (seen: Seen, piece: number) => seen.copy.shape.count[piece]
  function empty(seen: Seen, piece: number, slot: number) {
    if (slot < 0) return
    slots.empty(slot)
    const list = home.get(slot)!
    live.set(list, live.get(list)! - size(seen, piece))
    seen.held--
    seen.triangles -= size(seen, piece) / 3
  }
  function write(seen: Seen[], pieces: number[], places: number[], corners: number) {
    const data = new Uint32Array(corners)
    let to = 0
    pieces.forEach((piece, i) => {
      const name = places[i] << own
      for (const corner of seen[i].copy.shape.corner[piece]!) data[to++] = name | corner
    })
    const buffer = gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const list = { buffer, seen, pieces, slots: places, corners }
    for (const slot of places) home.set(slot, list)
    live.set(list, corners)
    return list
  }
  // One list for some, without what is not wanted any more.
  function together(some: List[]) {
    const seen: Seen[] = [],
      pieces: number[] = [],
      places: number[] = []
    let corners = 0
    for (const list of some) {
      list.slots.forEach((slot, i) => {
        if (!slots.holds(slot)) {
          home.delete(slot)
          return slots.release(slot)
        }
        seen.push(list.seen[i])
        pieces.push(list.pieces[i])
        places.push(slot)
        corners += size(list.seen[i], list.pieces[i])
      })
      gl.deleteBuffer(list.buffer)
      live.delete(list)
    }
    return corners ? write(seen, pieces, places, corners) : undefined
  }
  function forget(seen: Seen) {
    seen.cut.forEach((piece, i) => {
      empty(seen, piece, seen.slot[i])
      store.leave(seen.copy.shape, piece)
    })
    all.delete(seen.copy)
  }
  return {
    /** What is known of a copy that was in view a short while ago. */
    of: (copy: Copy) => all.get(copy),
    /** Start to look at the copies. What was to be shown and is not settled is let go. */
    begin() {
      fresh.seen = []
      fresh.at = []
    },
    /**
     * Which pieces of a copy suit the eye, which is given in the space of the shape
     * together with its distance there. Those in the lists that are not among them
     * are let go. What is not in the lists yet has the slot -1.
     */
    aim(copy: Copy, eye: T.Vector3, away: number, slope: number): Seen {
      let seen = all.get(copy)
      if (!seen) {
        seen = {
          copy,
          cut: [],
          slot: [],
          eye: new T.Vector3(),
          slope: 0,
          held: 0,
          triangles: 0,
          turn,
          short: -1,
        }
        all.set(copy, seen)
      }
      seen.turn = turn
      const moved = seen.eye.distanceTo(eye)
      if (
        seen.slope &&
        moved <= slack * Math.max(0, away - moved) &&
        slope >= 0.98 * seen.slope &&
        slope <= 1.04 * seen.slope &&
        (seen.short < 0 || seen.short === store.version)
      )
        return seen
      const { shape } = copy
      const { cut: before, slot: slotsBefore } = seen
      if (slotOf.length < shape.count.length) {
        slotOf = new Int32Array(2 * shape.count.length)
        marks = new Uint32Array(2 * shape.count.length)
      }
      const old = ++mark
      before.forEach((piece, i) => {
        slotOf[piece] = slotsBefore[i]
        marks[piece] = old
      })
      const now = ++mark
      const pieces: number[] = [],
        places: number[] = []
      seen.eye.copy(eye)
      seen.slope = slope
      seen.short = -1
      cut(
        shape,
        eye.x,
        eye.y,
        eye.z,
        slope * (1 - slack),
        (piece) => {
          const kept = marks[piece] === old
          pieces.push(piece)
          places.push(kept ? slotOf[piece] : -1)
          if (!kept) store.use(shape, piece)
          marks[piece] = now
        },
        (step, by) => {
          seen.short = store.version
          store.ask(shape, step, by)
        },
      )
      before.forEach((piece, i) => {
        if (marks[piece] === now) return
        empty(seen, piece, slotsBefore[i])
        store.leave(shape, piece)
      })
      seen.cut = pieces
      seen.slot = places
      return seen
    },
    /** Have the piece at `at` in a cut drawn from this frame on. */
    show(seen: Seen, at: number) {
      fresh.seen.push(seen)
      fresh.at.push(at)
    },
    /** Once a frame, after all copies. `visible` tells whether a piece is in view. */
    settle(visible: (copy: Copy, piece: number) => boolean) {
      if (fresh.at.length) {
        let corners = 0
        const pieces = fresh.at.map((at, i) => fresh.seen[i].cut[at])
        const places = fresh.at.map((at, i) => {
          const seen = fresh.seen[i]
          const n = size(seen, pieces[i])
          const slot = slots.take(seen.copy.base, seen.copy.shape.place[pieces[i]])
          seen.slot[at] = slot
          seen.held++
          seen.triangles += n / 3
          corners += n
          return slot
        })
        lists.push(write(fresh.seen, pieces, places, corners))
        fresh.seen = []
        fresh.at = []
      }
      turn++
      let i = 0
      // Others wait for the room of what is out of view.
      const late = store.full() ? 2 : round
      for (const seen of all.values()) {
        if (i++ % late !== turn % late) continue
        if (turn - seen.turn > late) forget(seen)
        else if (seen.cut.length > 8)
          seen.cut.forEach((piece, i) => {
            if (seen.slot[i] < 0 || visible(seen.copy, piece)) return
            empty(seen, piece, seen.slot[i])
            seen.slot[i] = -1
          })
      }
      // Lists that are half empty, and short ones, are put together again.
      // One of them in a frame, so that no frame has to do it all.
      const old = lists.findIndex((list) => live.get(list)! < list.corners / 2)
      if (old >= 0) {
        const one = together([lists[old]])
        lists.splice(old, 1, ...(one ? [one] : []))
      }
      while (lists.length > 1) {
        const [a, b] = lists.slice(-2)
        const [n, m] = [live.get(a)!, live.get(b)!]
        if (n > 2 * m || n + m > longest) break
        const one = together([a, b])
        lists.splice(-2, 2, ...(one ? [one] : []))
      }
    },
    draw() {
      for (const { buffer, corners } of lists) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
        gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_INT, 0)
      }
      return lists.length
    },
    /** Nothing of it is drawn any more. */
    end() {
      for (const seen of [...all.values()]) forget(seen)
      for (const list of lists) together([list])
      lists = []
    },
  }
}
export type Lists = ReturnType<typeof listsOf>
