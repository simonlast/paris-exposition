import * as T from 'three'
import type { Finishes } from '../streetMaterials.ts'
import { places, type Place } from '../model.ts'
import { czechSite, forecourt, japanSite } from './plan.ts'
import { stillWater, poolLayer } from './pool.ts'
import { coursMaterials } from './materials.ts'
import { czechPavilion } from './czech.ts'
import { concordeGate } from './concorde.ts'
import { japanPavilion } from './japan.ts'
import { monaco, monacoPavilion } from './monaco.ts'
import { polandPavilion } from './poland.ts'
import { sweden, swedenPavilion } from './sweden.ts'
import { Form } from './form.ts'

const rad = Math.PI / 180
const find = (ref: string) => places.find((p) => p.ref === ref)!
// Plan position of a point in a pavilion's own frame.
export function site(p: Place, x: number, z: number, bearing: number) {
  const m = new T.Matrix4().makeRotationY(-p.rot * rad).setPosition(p.x, 0, p.z)
  return m.multiply(new T.Matrix4().makeRotationY(-bearing * rad).setPosition(x, 0, z))
}
export function coursFrames() {
  const pl = find('66')
  const poland = site(pl, -pl.w / 2, 0, 90)
  // One basin lies between the two façades, so both share a single axis. The
  // 27.2 m between them comes from the urn, tubs and basin seen from each end.
  const swedish = poland
    .clone()
    .multiply(
      new T.Matrix4().makeRotationY(Math.PI).setPosition(forecourt.shift, sweden.landing, forecourt.gap),
    )
  // Monaco turns its three doors to the avenue. A45403 is lit from behind,
  // as a north front is in the middle of the day.
  const mo = find('64')
  const cz = find('68')
  // The Belgian tower closes the view in A46150S. Sliding the fitted house
  // along that sight line until the tower lines up puts it here.
  const house = new T.Matrix4().makeRotationY(5.71 * rad).setPosition(japanSite.x, 0, japanSite.z)
  const gate = places.find((p) => p.kind === 'gate')!
  return {
    gate: site(gate, 0, 0, -90),
    czech: site(cz, czechSite.prow, 0, -90),
    japan: house,
    poland,
    sweden: swedish,
    monaco: site(mo, 0, -monaco.depth / 2, 180),
  }
}
// Leaves shrink below a pixel with distance. Draw a falling share of them
// over their dark cores. Raise `near` for denser planting further away.
export const planting = { near: 45, least: 0.12 }
function thin(mesh: T.Mesh) {
  const total = mesh.geometry.attributes.position.count / 3
  const centre = new T.Vector3()
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    centre.copy(mesh.geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld)
    const share = Math.min(
      1,
      Math.max(planting.least, planting.near / Math.max(1, centre.distanceTo(camera.position))),
    )
    mesh.geometry.setDrawRange(0, 3 * Math.ceil(total * share))
  }
}
export function coursLaReine(scene: T.Scene, finishes: Finishes) {
  const materials = coursMaterials(finishes)
  const frames = coursFrames()
  const add = (name: string, form: Form, frame: T.Matrix4, mirrored = false) => {
    for (const finish of form.parts.keys()) {
      const { geometry, matrix } = form.geometry(finish)
      const mesh = new T.Mesh(geometry, materials[finish])
      mesh.name = name + ' · ' + finish
      mesh.applyMatrix4(matrix.premultiply(frame))
      mesh.castShadow = finish !== 'lattice' && finish !== 'glass' && finish !== 'lawn'
      mesh.receiveShadow = true
      if (finish === 'leaf') thin(mesh)
      if (mirrored) mesh.layers.enable(poolLayer)
      scene.add(mesh)
    }
  }
  add('Poland', polandPavilion(), frames.poland, true)
  add('Sweden', swedenPavilion(new Form(65)), frames.sweden, true)
  add('Concorde gate', concordeGate(), frames.gate)
  add('Czechoslovakia', czechPavilion(), frames.czech)
  add('Japan', japanPavilion(), frames.japan)
  add('Monaco', monacoPavilion(), frames.monaco)
  const { pool, landing } = sweden
  const water = stillWater(pool.right - pool.left, pool.far - pool.near)
  water.applyMatrix4(
    new T.Matrix4()
      .makeTranslation((pool.left + pool.right) / 2, 0.07 - landing, (pool.near + pool.far) / 2)
      .premultiply(frames.sweden),
  )
  scene.add(water)
}
