import * as T from 'three'
import { watch } from '../marquetry/roster.ts'

// Three goes through all children of a scene for every picture, a couple of thousand, and
// half of them are on no layer that a mirror sees. This gives a camera only those it may
// see, in their usual order. The lists stay until something changes its layers or comes.
type Lists = {
  all: T.Object3D[]
  many: number
  byMask: Map<number, T.Object3D[]>
  known: Set<T.Object3D>
}
const scenes = new WeakMap<T.Scene, Lists>()

// Joined drawing takes the shapes out of the scene and leaves something empty where each hung, so
// that what decides between near and far forms still can. It lets those decide itself before every
// picture (`swaps` in joined.ts). So a thing without anything to draw beneath it is passed over,
// unless it chooses in a way of its own.
type Any = T.Object3D &
  Partial<Record<'isMesh' | 'isLine' | 'isPoints' | 'isSprite' | 'isLight', boolean>>
const counts = (o: Any): boolean =>
  !!(o.isMesh || o.isLine || o.isPoints || o.isSprite || o.isLight) ||
  (o instanceof T.LOD && o.autoUpdate && o.update !== T.LOD.prototype.update) ||
  o.children.some(counts)
const shows = (o: T.Object3D, mask: number) =>
  o.children.length ? counts(o) : (o.layers.mask & mask) !== 0 && counts(o)

export function onLayers(scene: T.Scene, { mask }: T.Layers) {
  const { children } = scene
  let lists = scenes.get(scene)
  if (!lists) {
    lists = { all: children, many: -1, byMask: new Map(), known: new Set() }
    scenes.set(scene, lists)
    const { byMask } = lists
    const forget = () => byMask.clear()
    scene.addEventListener('childadded', forget)
    scene.addEventListener('childremoved', forget)
  }
  const { byMask, known } = lists
  // Some are put in and taken out without a word.
  if (lists.all !== children || lists.many !== children.length) {
    byMask.clear()
    lists.all = children
    lists.many = children.length
  }
  let list = byMask.get(mask)
  if (list) return list
  if (!byMask.size)
    for (const o of children) {
      if (known.has(o)) continue
      known.add(o)
      // Something to draw may come to hang anywhere beneath.
      const follow = (o: T.Object3D) =>
        o.traverse((part) => {
          if (!part.hasEventListener('childadded', added)) part.addEventListener('childadded', added)
        })
      const added = ({ child }: { child: T.Object3D }) => {
        byMask.clear()
        follow(child)
      }
      follow(o)
      watch(o.layers as unknown as Record<'mask', unknown>, 'mask', (before) => {
        if (o.children.length) return
        for (const mask of byMask.keys())
          if ((((before as number) & mask) !== 0) !== ((o.layers.mask & mask) !== 0)) byMask.delete(mask)
      })
    }
  byMask.set(mask, (list = children.filter((o) => shows(o, mask))))
  return list
}
