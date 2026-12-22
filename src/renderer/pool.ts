import * as T from 'three'
import { cut, type Clusters } from './clusters.ts'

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
// Corners that are put in lists in one frame, at 4 bytes each. More would show as
// a slow frame. What is left over is drawn piece by piece until its turn comes.
const most = 400_000
// Looks at every copy once in so many frames, and lets go of what was not in view
// for as long.
const round = 90
// A step is chosen anew when the eye has moved by this share of its distance. The
// choice is finer by as much, so that it holds until then.
const slack = 0.04

/** A shape in pieces as it lies on the card. */
export type Laid = Clusters & {
  /** For each piece, where its vertices begin in the sheet. */
  vertex: Uint32Array
  /** The corners of all pieces, by the vertices of their own piece. */
  corner: Uint16Array
  /** Where the first piece begins in the lists of the card. */
  shift: number
}
export type Copy = {
  /** Where its place begins in the table, below nought if it has a fifth row. */
  base: number
  shape: Laid
  /** The number of its first piece among those of the group. */
  key: number
  /** The pieces that suit its distance, for an eye at `eye`. */
  cut: number[]
  eye: T.Vector3
  slope: number
  /** How many of these are in the lists, and how many triangles they have. */
  held: number
  triangles: number
  seen: number
}
type List = {
  buffer: WebGLBuffer
  copies: Copy[]
  pieces: number[]
  slots: number[]
  corners: number
  live: number
}

/** The table of slots, for all groups. */
export function slotTable(renderer: T.WebGLRenderer) {
  const make = (rows: number, old?: T.DataTexture) => {
    const data = new Float32Array(4 * width * rows)
    if (old) data.set(old.image.data as Float32Array)
    const texture = new T.DataTexture(data, width, rows, T.RGBAFormat, T.FloatType)
    texture.needsUpdate = true
    old?.dispose()
    return texture
  }
  const table = { value: make(64) }
  const free: number[] = []
  const changed = new Set<number>()
  let top = 0,
    fresh = true
  const write = (slot: number, base: number, vertex: number) => {
    const data = table.value.image.data as Float32Array
    data[4 * slot] = base
    data[4 * slot + 1] = vertex
    changed.add(Math.floor(slot / width))
  }
  return {
    table,
    take(base: number, vertex: number) {
      const slot = free.pop() ?? top++
      if (slot >= width * table.value.image.height) {
        table.value = make(2 * table.value.image.height, table.value)
        fresh = true
      }
      write(slot, base, vertex)
      return slot
    },
    // The card still has corners that name the slot. They draw nothing.
    empty: (slot: number) => write(slot, 0, 0),
    release: (slot: number) => void free.push(slot),
    send() {
      if (!changed.size) return
      const texture = table.value
      if (!fresh) for (const row of changed) texture.addUpdateRange(4 * width * row, 4 * width)
      fresh = false
      changed.clear()
      texture.needsUpdate = true
      renderer.initTexture(texture)
    },
  }
}
export type Slots = ReturnType<typeof slotTable>
/** What may still be put in lists in this frame. */
export type Budget = { corners: number }
export const budget = (): Budget => ({ corners: most })

/** The pieces of one group that are on the card. */
export function poolOf(gl: WebGL2RenderingContext, slots: Slots, copies: Copy[]) {
  const last = copies[copies.length - 1]
  const keys = last ? last.key + last.shape.first.length : 0
  // The slot of each piece, plus one.
  const slotOf = new Int32Array(keys)
  const homes = new Map<number, List>()
  const marks = new Uint32Array(keys)
  let mark = 0,
    turn = 0
  let lists: List[] = []

  function drop(copy: Copy, piece: number) {
    const slot = slotOf[copy.key + piece] - 1
    if (slot < 0) return
    slotOf[copy.key + piece] = 0
    slots.empty(slot)
    homes.get(slot)!.live -= copy.shape.count[piece]
    copy.held--
    copy.triangles -= copy.shape.count[piece] / 3
  }
  function write(copies: Copy[], pieces: number[], places: number[], corners: number): List {
    const data = new Uint32Array(corners)
    let to = 0
    pieces.forEach((piece, i) => {
      const { corner, first, count, shift } = copies[i].shape
      const name = places[i] << own
      for (let k = first[piece] - shift, end = k + count[piece]; k < end; k++)
        data[to++] = name | corner[k]
    })
    const buffer = gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const list = { buffer, copies, pieces, slots: places, corners, live: corners }
    for (const slot of places) homes.set(slot, list)
    return list
  }
  // One list for some, without what is not wanted any more.
  function together(some: List[]) {
    const copies: Copy[] = [],
      pieces: number[] = [],
      places: number[] = []
    let corners = 0
    for (const list of some) {
      list.slots.forEach((slot, i) => {
        const copy = list.copies[i],
          piece = list.pieces[i]
        if (slotOf[copy.key + piece] !== slot + 1) {
          homes.delete(slot)
          return slots.release(slot)
        }
        copies.push(copy)
        pieces.push(piece)
        places.push(slot)
        corners += copy.shape.count[piece]
      })
      gl.deleteBuffer(list.buffer)
    }
    return corners ? write(copies, pieces, places, corners) : undefined
  }
  return {
    /**
     * Tell which pieces of a copy suit the eye, which is given in the space of the
     * shape together with its distance there. Those in the lists are let go if
     * they are not among them.
     */
    aim(copy: Copy, eye: T.Vector3, away: number, slope: number) {
      copy.seen = turn
      const moved = copy.eye.distanceTo(eye)
      if (
        copy.slope &&
        moved <= slack * Math.max(0, away - moved) &&
        slope >= 0.98 * copy.slope &&
        slope <= 1.04 * copy.slope
      )
        return
      const before = copy.cut
      copy.cut = []
      copy.eye.copy(eye)
      copy.slope = slope
      mark++
      cut(copy.shape, eye.x, eye.y, eye.z, slope * (1 - slack), (piece) => {
        copy.cut.push(piece)
        marks[copy.key + piece] = mark
      })
      for (const piece of before) if (marks[copy.key + piece] !== mark) drop(copy, piece)
    },
    has: (copy: Copy, piece: number) => slotOf[copy.key + piece] > 0,
    /** Put pieces in a list of their own. */
    add(some: Copy[], pieces: number[], left: Budget) {
      if (!pieces.length) return
      let corners = 0
      const places = pieces.map((piece, i) => {
        const copy = some[i]
        const n = copy.shape.count[piece]
        const slot = slots.take(copy.base, copy.shape.vertex[piece])
        slotOf[copy.key + piece] = slot + 1
        copy.held++
        copy.triangles += n / 3
        corners += n
        return slot
      })
      left.corners -= corners
      lists.push(write(some, pieces, places, corners))
    },
    /** Once a frame, with a test for whether a piece is in view. */
    tidy(visible: (copy: Copy, piece: number) => boolean, left: Budget) {
      turn++
      for (let i = turn % round; i < copies.length; i += round) {
        const copy = copies[i]
        if (!copy.held) continue
        const gone = turn - copy.seen > round
        if (gone || copy.cut.length > 8)
          for (const piece of copy.cut) if (gone || !visible(copy, piece)) drop(copy, piece)
      }
      // Lists that are half empty, and short ones, are put together again.
      for (const [i, list] of lists.entries())
        if (list.live < list.corners / 2 && left.corners > 0) {
          left.corners -= list.live
          lists[i] = together([list])!
        }
      lists = lists.filter(Boolean)
      while (lists.length > 1 && left.corners > 0) {
        const [a, b] = lists.slice(-2)
        if (a.live > 2 * b.live) break
        left.corners -= a.live + b.live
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
  }
}
export type Pool = ReturnType<typeof poolOf>
