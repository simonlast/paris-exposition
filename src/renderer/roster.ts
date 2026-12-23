import type * as T from 'three'

// Which things may show at all, before anybody asks where they stand. A thing shows if it
// and all it hangs from are visible and it is on a layer of the camera. That is a property
// of thousands of objects that hardly ever changes and tells nobody when it does. So they
// are gone through once for each picture, but only to see whether anything is different,
// and the answer is kept for each set of layers.
type Thing = {
  mesh: T.Mesh
  /** The mesh and all it hangs from. */
  chain: T.Object3D[]
  box: T.Box3
  tell?: (camera: T.Camera) => void
}
export type Roll = {
  version: number
  /** One bit for each thing. */
  bits: Uint32Array<ArrayBuffer>
  /** The numbers of those that show. */
  list: number[]
  /** How many there are in each lot. */
  many: Int32Array
}
export function roster() {
  const things: Thing[] = []
  /** The lot of each thing, by number. */
  const lots: number[] = []
  const watched: Thing[] = []
  const objects: T.Object3D[] = []
  const known = new Set<T.Object3D>()
  const states: number[] = []
  let boxes = new Float32Array(6 * 1024)
  let rolls = new Map<number, Roll>()
  let version = 0,
    lot = 0

  function changes() {
    let changed = false
    for (let i = 0; i < objects.length; i++) {
      const { visible, layers } = objects[i]
      const state = visible ? layers.mask + 2 ** 33 : layers.mask
      if (state !== states[i]) {
        states[i] = state
        changed = true
      }
    }
    if (changed) version++
  }
  return {
    things,
    /** The lot of each thing. */
    lots,
    /** The ends of their boxes, six numbers each. They stand still. */
    boxes: () => boxes,
    /** How many times something was found different. */
    version: () => version,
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
        boxes.set([min.x, min.y, min.z, max.x, max.y, max.z], 6 * things.length)
        things.push(thing)
        lots.push(lot)
        if (thing.tell) watched.push(thing)
        for (const o of thing.chain)
          if (!known.has(o)) {
            known.add(o)
            objects.push(o)
            states.push(-1)
          }
      }
      lot++
      return first
    },
    /** Those that show to a camera with these layers. Whoever watches hears of the camera. */
    showing(layers: T.Layers, camera?: T.Camera): Roll {
      if (camera) for (const { mesh, tell } of watched) if (mesh.layers.test(layers)) tell!(camera)
      changes()
      let roll = rolls.get(layers.mask)
      if (roll?.version === version && roll.many.length === lot) return roll
      if (rolls.size > 32) rolls = new Map()
      const bits = new Uint32Array(Math.ceil(things.length / 32))
      const many = new Int32Array(lot)
      const list: number[] = []
      things.forEach(({ mesh, chain }, n) => {
        if (!mesh.layers.test(layers) || !chain.every((o) => o.visible)) return
        bits[n >> 5] |= 1 << (n & 31)
        many[lots[n]]++
        list.push(n)
      })
      rolls.set(layers.mask, (roll = { version, bits, list, many }))
      return roll
    },
  }
}
