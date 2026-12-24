import type * as T from 'three'

// Which things may show at all, before anybody asks where they stand. A thing shows if it
// and all it hangs from are visible and it is on a layer of the camera. That hangs on
// thousands of objects that hardly ever change, and going through them takes longer than
// all else that is done for a picture. So they tell of it themselves: `visible` and the
// mask of the layers are watched, and only what a change concerns is looked at again.
type Thing = {
  mesh: T.Mesh
  /** The mesh and all it hangs from. */
  chain: T.Object3D[]
  box: T.Box3
  tell?: (camera: T.Camera) => void
  /** Taken out for good. */
  gone?: boolean
}
export type Roll = {
  /** One bit for each thing. */
  bits: Uint32Array<ArrayBuffer>
  /** How many there are in each lot. */
  many: Int32Array
}

// Have a property tell when it is given another value.
export function watch<K extends string>(
  of: Record<K, unknown>,
  name: K,
  tell: (before: unknown) => void,
) {
  const before = Object.getOwnPropertyDescriptor(of, name)
  let value = of[name]
  Object.defineProperty(of, name, {
    configurable: true,
    enumerable: true,
    get: () => value,
    set(next) {
      const was = value
      value = next
      // Two may watch one object.
      before?.set?.call(of, next)
      if (next !== was) tell(was)
    },
  })
}

export function roster() {
  const things: Thing[] = []
  /** The lot of each thing, by number. */
  const lots: number[] = []
  const watched: Thing[] = []
  /** The things that hang on an object. */
  const under = new Map<T.Object3D, number[]>()
  const changed = new Set<number>()
  let boxes = new Float32Array(6 * 1024)
  const rolls = new Map<number, Roll>()
  let lot = 0

  const shows = (n: number, mask: number) => {
    const { mesh, chain, gone } = things[n]
    return !gone && (mesh.layers.mask & mask) !== 0 && chain.every((o) => o.visible)
  }
  // Bring one thing up to date.
  function set({ bits, many }: Roll, n: number, on: boolean) {
    const bit = 1 << (n & 31)
    if (!!(bits[n >> 5] & bit) === on) return
    bits[n >> 5] ^= bit
    many[lots[n]] += on ? 1 : -1
  }
  return {
    things,
    /** The lot of each thing. */
    lots,
    /** The ends of their boxes, six numbers each. */
    boxes: () => boxes,
    /** Its box is elsewhere now. */
    moved(n: number) {
      const { min, max } = things[n].box
      boxes.set([min.x, min.y, min.z, max.x, max.y, max.z], 6 * n)
    },
    /** A lot that comes to stand with the others. Gives the number of its first thing. */
    add(some: Thing[]) {
      const first = things.length
      if (boxes.length < 6 * (first + some.length)) {
        const more = new Float32Array(2 * 6 * (first + some.length))
        more.set(boxes)
        boxes = more
      }
      for (const thing of some) {
        const { min, max } = thing.box
        const n = things.length
        boxes.set([min.x, min.y, min.z, max.x, max.y, max.z], 6 * n)
        things.push(thing)
        lots.push(lot)
        if (thing.tell) watched.push(thing)
        for (const o of thing.chain) {
          const known = under.get(o)
          if (known) {
            known.push(n)
            continue
          }
          const all = [n]
          under.set(o, all)
          const tell = () => {
            for (const n of all) changed.add(n)
          }
          watch(o as unknown as Record<'visible', unknown>, 'visible', tell)
          watch(o.layers as unknown as Record<'mask', unknown>, 'mask', tell)
        }
      }
      lot++
      rolls.clear()
      return first
    },
    /** Some are gone. */
    update() {
      things.forEach(({ gone }, n) => gone && changed.add(n))
    },
    /** Those that show to a camera with these layers. Whoever watches hears of the camera. */
    showing({ mask }: T.Layers, camera?: T.Camera): Roll {
      if (camera)
        for (const { mesh, tell, gone } of watched) if (!gone && mesh.layers.mask & mask) tell!(camera)
      if (changed.size) {
        for (const [mask, roll] of rolls) for (const n of changed) set(roll, n, shows(n, mask))
        changed.clear()
      }
      let roll = rolls.get(mask)
      if (roll) return roll
      if (rolls.size > 32) rolls.clear()
      roll = { bits: new Uint32Array(Math.ceil(things.length / 32)), many: new Int32Array(lot) }
      for (let n = 0; n < things.length; n++) if (shows(n, mask)) set(roll, n, true)
      rolls.set(mask, roll)
      return roll
    },
  }
}
