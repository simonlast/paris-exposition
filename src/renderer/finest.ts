import * as T from 'three'

// Drawn in pieces, a shape gets simpler by itself, a little at a time and never by more than
// a dot. The simpler versions that some things bring along come all at once instead, have
// another outline and another tone, and everybody sees them come. So keep the finest alone.
//
// What vanishes in the distance, such as cups in a window and nails in a fence, was still a few
// dots large where it went. In pieces it costs little, so it stays until it is a dot or less.
// A statue keeps its light version until the full one has come.
const longer = 3
export function keepFinest(scene: T.Object3D) {
  const drawn = (o: T.Object3D) => {
    let any = false
    o.traverse((part) => void (any ||= part instanceof T.Mesh))
    return any
  }
  const sets: T.LOD[] = []
  // Plants choose their versions in classes of their own.
  scene.traverse((o) => {
    if (o.constructor !== T.LOD) return
    const lod = o as T.LOD
    if (lod.levels.length < 2 || lod.children.some((c) => c.userData.late)) return
    const [first, ...others] = lod.levels.map(({ object }) => drawn(object))
    if (first && !others.some(Boolean)) lod.levels[1].distance *= longer
    else if (first && others.every(Boolean)) sets.push(lod)
  })
  for (const lod of sets) {
    for (const { object } of lod.levels.splice(1)) lod.remove(object)
    lod.levels[0].object.visible = true
  }
  return sets.length
}
