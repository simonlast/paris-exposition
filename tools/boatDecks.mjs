// Bake the three deck tops in their own metric rows. The inclined ramps
// are part of the assembly. The independently moving leaf cards are not
// solid occluders and never enter the depth field.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { planarSky } from './planarSky.mjs'
import { places } from '../src/world/model.ts'
import { flush } from '../src/kit/kit.ts'
import { deckMap, lightMap, bowMap, quayBoat } from '../src/places/quays/quayBoat.ts'

const { width, height } = deckMap
const reach = 1.05
const support = new T.Box3(
  new T.Vector3(-width / 2, -height / 2, 0),
  new T.Vector3(width / 2, height / 2, 0),
)
const parts = []
const patches = []
for (const boat of places.filter((p) => p.kind === 'boat')) {
  const scene = new T.Scene()
  quayBoat(boat)
  flush(scene, null)
  const slab = scene.children.find((o) => o.geometry?.name === 'Poiret deck')
  const m = new T.Matrix4()
  slab.getMatrixAt(0, m)
  const s = new T.Vector3().setFromMatrixScale(m)
  const row = slab.geometry.userData.row
  // Inverse instance restores the unit box. Put its +Y face at z=0,
  // preserving physical metres and the UV orientation of deckSlab().
  const toMap = new T.Matrix4()
    .set(s.x, 0, 0, 0, 0, 0, -s.z, row, 0, s.y, 0, -0.5 * s.y, 0, 0, 0, 1)
    .multiply(m.invert())
  const extent = new T.Vector3(s.x / 2 + reach, s.z / 2 + reach, reach)
  const region = new T.Box3(
    new T.Vector3(-extent.x, row - extent.y, 0.00015),
    new T.Vector3(extent.x, row + extent.y, extent.z),
  )
  collect(scene, slab, toMap, region, parts)
  const lights = scene.children.find((o) => o.geometry?.name === 'Poiret bow')
  if (lights) {
    lights.getMatrixAt(0, m)
    m.invert()
    // Independent region between y = -5.44 and -2.56. Avoid
    // borrowing occlusion from the adjacent promenade rails.
    const strip = new T.Box2(new T.Vector2(2.2, -5.41), new T.Vector2(6.9, -2.59))
    const section = new T.Box3(new T.Vector3(1, -6.5, 0.00015), new T.Vector3(8, -1.5, reach))
    const deck = []
    collect(scene, lights, bowMap().multiply(m), section, deck)
    patches.push({ bounds: strip, occluders: mergeGeometries(deck) })
    for (const side of [-1, 1]) {
      const x = 13.5 * side
      const bounds = new T.Box2(new T.Vector2(x - 1.5, -10.75), new T.Vector2(x + 1.5, -5.5))
      const field = new T.Box3(
        new T.Vector3(bounds.min.x - reach, bounds.min.y - reach, 0.00015),
        new T.Vector3(bounds.max.x + reach, bounds.max.y + reach, reach),
      )
      const pieces = []
      collect(scene, lights, lightMap(side).multiply(m), field, pieces)
      patches.push({ bounds, occluders: mergeGeometries(pieces) })
    }
  }
}
function collect(scene, slab, toMap, region, parts) {
  const m = new T.Matrix4()
  for (const mesh of scene.children) {
    const g = mesh.geometry
    // The flags are groups. They move, so they leave no shade.
    if (!g || mesh === slab || g.hasAttribute('bend')) continue
    if (!g.boundingBox) g.computeBoundingBox()
    const flat = g.index ? g.toNonIndexed() : g
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.premultiply(toMap)
      if (!region.intersectsBox(g.boundingBox.clone().applyMatrix4(m))) continue
      const part = new T.BufferGeometry()
      part.setAttribute('position', flat.attributes.position.clone().applyMatrix4(m))
      parts.push(part)
    }
  }
}
planarSky({
  file: 'src/baked/deck-sky.png',
  width: width * 32,
  height: height * 32,
  samples: 48,
  patches,
  reach,
  support,
  occluders: mergeGeometries(parts),
})
