import * as T from 'three'
import type { FoliageTextures } from '../foliage.ts'
import { closeCity } from '../kit.ts'
import { city } from './city.ts'
import { greenery } from './greenery.ts'
import { grandPalais } from './grandPalais.ts'
import { invalides } from './invalides.ts'
import { attractions } from './attractions.ts'
import { eiffel } from './eiffel.ts'
import { concordeSquare } from './concordeSquare.ts'
import { horizon, leftBank, rightBank, rueRoyale, westBridges } from './landmarks.ts'
import { Mass, massMaterial } from './mass.ts'
import { plainRoofs } from './plainRoofs.ts'
import { station } from './station.ts'
import { petitPalais } from './petitPalais.ts'

// Distant water seen from the middle of the bridge mirrors only this layer.
export const skyline = 22

// Each monument as one finished shape. The workshop may build them ahead of time.
export const monuments = {
  Invalides: [invalides],
  'Grand Palais': [grandPalais],
  'Petit Palais': [petitPalais],
  'Invalides station': [station],
  'Pavilion roofs': [plainRoofs],
  'Left bank monuments': [leftBank],
  'Right bank monuments': [rueRoyale, rightBank],
  'Place de la Concorde': [concordeSquare],
  'West bridges': [westBridges, attractions],
  'Eiffel Tower': [eiffel],
  Horizon: [horizon],
} satisfies Record<string, ((m: Mass) => void)[]>
export type Monument = keyof typeof monuments
export function raiseMonument(name: Monument) {
  const m = new Mass()
  for (const draw of monuments[name]) draw(m)
  return m.shape()
}
// The buildings close enough for their shadows to be seen.
const casting = new Set<Monument>([
  'Grand Palais',
  'Petit Palais',
  'Invalides station',
  'Pavilion roofs',
  'Place de la Concorde',
])
const raised = new Map<Monument, T.BufferGeometry>()
export const keepMonument = (name: Monument, shape: T.BufferGeometry) => raised.set(name, shape)

// Everything beyond the exhibition that a visitor sees but cannot reach.
// Views in one direction submit only the monuments that stand there.
export function backdrop(scene: T.Scene, foliage: FoliageTextures) {
  const first = scene.children.length
  city(scene)
  greenery(scene, foliage)
  const near = massMaterial(),
    far = massMaterial('horizon', 0.00042, true)
  for (const name of Object.keys(monuments) as Monument[]) {
    const distant = name === 'Eiffel Tower' || name === 'Horizon'
    const mesh = new T.Mesh(raised.get(name) ?? raiseMonument(name), distant ? far : near)
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = casting.has(name)
    scene.add(mesh)
  }
  for (const mesh of scene.children.slice(first))
    if (mesh.layers.mask !== 1 << closeCity) mesh.layers.enable(skyline)
}
