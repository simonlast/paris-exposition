import { InstancedMesh, LOD, Matrix4, Object3D, type Material } from 'three'
import type { Casting, CoursForm } from '../cours/index.ts'
import { every } from './parkDeck.ts'
import { bays, deck, deckLevel, highUntil, isTower, landings, origin, pitch, posts } from './parkPlan.ts'

// Where every copy of the parts of the amusement park stands, in the frame of parkPlan.ts.
export type ParkForm =
  | 'Park bay'
  | 'Park bay 2'
  | 'Park bay 3'
  | 'Park carving'
  | 'Park high niche'
  | 'Park niche'
  | 'Park niche 2'
  | 'Park tower'
  | 'Park tower carving'
  | 'Park post'
  | 'Park lace'
  | 'Park strut'
  | 'Park far strut'
  | 'Park shops'
  | 'Park deck'
  | 'Park gate'
  | 'Coaster'
export function parkRow(put: (name: ParkForm, at: Matrix4) => void) {
  const to = (x: number, z = 0) => new Matrix4().makeTranslation(x, 0, z)
  // Rain has left other marks on every bay. Three of them take turns, in no order.
  const three = ['Park bay', 'Park bay 2', 'Park bay 3'] as const
  for (const k of bays) {
    const wide = isTower(k)
    const turn = (k * 7 + ((k * k) % 5) + 60) % 3
    put(wide ? 'Park tower' : three[turn], to(k * pitch))
    put(wide ? 'Park tower carving' : 'Park carving', to(k * pitch))
    if (k < bays[bays.length - 1])
      put(
        k <= highUntil ? 'Park high niche' : turn ? 'Park niche' : 'Park niche 2',
        to((k + 0.5) * pitch),
      )
  }
  put('Park high niche', to((bays[0] - 0.5) * pitch))
  for (const k of posts) put('Park post', to((k + 0.5) * pitch))
  // The pierced board hangs from the edge of the deck in equal lengths, and round its corner.
  const strip = (l: number, r: number, z: number) => {
    const n = Math.round((r - l) / deck.panel)
    const s = (r - l) / n / deck.panel
    for (let i = 0; i < n; i++)
      put('Park lace', to(l + i * s * deck.panel, z).multiply(new Matrix4().makeScale(s, 1, 1)))
  }
  strip(deck.start, deck.step, deck.near)
  let from: number = deck.step
  for (const { l, r } of landings) {
    strip(from, l, deck.far)
    from = r
  }
  strip(from, deck.end, deck.far)
  const out = deck.far - deck.near
  put(
    'Park lace',
    to(deck.step, deck.near)
      .multiply(new Matrix4().makeRotationY(-Math.PI / 2))
      .multiply(new Matrix4().makeScale(out / deck.panel, 1, 1)),
  )
  for (let x: number = deck.start + 1; x < deck.end; x += every)
    put(x < deck.step ? 'Park strut' : 'Park far strut', to(x))
  for (const name of ['Park shops', 'Park deck', 'Park gate', 'Coaster'] as const)
    put(name, new Matrix4())
}

// Copies that stand together are drawn together, a stretch of the front at a time. Further off the
// carving is drawn from fewer pieces.
const stretch = 4 * pitch
const reach = 62
const light: Partial<Record<ParkForm, CoursForm>> = {
  'Park bay': 'Park bay far',
  'Park bay 2': 'Park bay 2 far',
  'Park bay 3': 'Park bay 3 far',
  'Park niche': 'Park niche far',
  'Park niche 2': 'Park niche 2 far',
  'Park tower': 'Park tower far',
  'Park carving': 'Park carving far',
  'Park tower carving': 'Park tower carving far',
  'Park lace': 'Park lace far',
  'Park strut': 'Park strut far',
  'Park far strut': 'Park far strut far',
}
export function amusementPark(
  scene: Object3D,
  castings: (name: CoursForm) => Casting[],
  materials: Record<string, Material>,
) {
  const frame = new Matrix4()
    .makeRotationY((-origin.bearing * Math.PI) / 180)
    .setPosition(origin.x, deckLevel, origin.z)
  const sets = new Map<string, { name: ParkForm; at: Matrix4[] }>()
  parkRow((name, at) => {
    const key = `${name} ${Math.floor(at.elements[12] / stretch)}`
    const set = sets.get(key) ?? { name, at: [] }
    set.at.push(at)
    sets.set(key, set)
  })
  for (const { name, at } of sets.values()) {
    const middle = at.reduce((sum, m) => sum + m.elements[12], 0) / at.length
    const home = new Matrix4().makeTranslation(middle, 0, 0)
    const inverse = home.clone().invert()
    const raise = (form: CoursForm) => {
      const group = new Object3D()
      for (const { finish, geometry, matrix } of castings(form)) {
        const mesh = new InstancedMesh(geometry, materials[finish], at.length)
        at.forEach((m, i) => mesh.setMatrixAt(i, inverse.clone().multiply(m).multiply(matrix)))
        mesh.name = `${form} · ${finish}`
        mesh.castShadow = mesh.receiveShadow = true
        mesh.userData.customFinish = true
        mesh.computeBoundingSphere()
        group.add(mesh)
      }
      return group
    }
    const far = light[name]
    let part: Object3D = raise(name)
    if (far) {
      const lod = new LOD()
      lod.addLevel(part, 0).addLevel(raise(far), reach, 0.05)
      part = lod
    }
    part.applyMatrix4(frame.clone().multiply(home))
    scene.add(part)
  }
}
