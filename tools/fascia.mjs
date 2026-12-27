import { linaStock } from './storefront/stock.mjs'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { planarSky } from './planarSky.mjs'
import { workshop } from '../src/places/bridge/shops/boutiques.ts'
import { jamb } from '../src/places/bridge/shops/jamb.ts'

const file = 'src/baked/lina-sky.png'
const width = 1024,
  height = 214,
  samples = 64
const stone = new T.MeshStandardMaterial()
const parts = []
let support
function put(geometry, mat, color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  for (const name of Object.keys(shape.attributes)) if (name !== 'position') shape.deleteAttribute(name)
  shape
    .scale(w, h, d)
    .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)))
    .translate(x, y, z)
  shape.computeBoundingBox()
  if (geometry.name === 'Lina fascia') support = shape.boundingBox
  else parts.push(shape)
}
workshop(put, {
  linaStock,
  opal: stone,
  bronze: stone,
  ceramic: stone,
  stucco: stone,
  stone,
  secondaryGlass: stone,
}).endShop(false)
for (const side of [-1, 1]) put(jamb(side), stone, 0, 0, 0, 0.075, 1, 1, 1)
const reach = 0.28
const region = support.clone().expandByScalar(reach)
region.min.z = support.max.z
const occluders = mergeGeometries(parts.filter((part) => region.intersectsBox(part.boundingBox)))
planarSky({ file, width, height, samples, reach, support, occluders })
