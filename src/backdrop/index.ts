import * as T from 'three'
import type { FoliageTextures } from '../foliage.ts'
import { closeCity } from '../kit.ts'
import { city } from './city.ts'
import { greenery } from './greenery.ts'
import { grandPalais, grandPalaisCarving } from './grandPalais.ts'
import { invalides } from './invalides.ts'
import { eiffel } from './eiffel.ts'
import { trocadero } from './trocadero.ts'
import { concordeSquare } from './concordeSquare.ts'
import { horizon, leftBank, rightBank, rueRoyale, westBridges } from './landmarks.ts'
import { Mass, massMaterial } from './mass.ts'
import { plainRoofs } from './plainRoofs.ts'
import { station } from './station.ts'
import { columnPlaces, columnShape } from './palaisColumns.ts'
import { petitPalais } from './petitPalais.ts'

// Distant water seen from the middle of the bridge mirrors only this layer.
export const skyline = 22

// Each monument as one finished shape. The workshop may build them ahead of time.
export const monuments = {
  Invalides: [invalides],
  'Grand Palais': [grandPalais],
  'Grand Palais carving': [grandPalaisCarving],
  'Petit Palais': [petitPalais],
  'Invalides station': [station],
  'Pavilion roofs': [plainRoofs],
  'Left bank monuments': [leftBank],
  'Right bank monuments': [rueRoyale, rightBank],
  'Place de la Concorde': [concordeSquare],
  'West bridges': [westBridges],
  'Eiffel Tower': [eiffel],
  Horizon: [horizon],
  Trocadéro: [trocadero],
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

// The columns of the Grand Palais, and its small carving, which only shows
// within a couple of hundred metres.
const carved = 'Grand Palais carving' satisfies Monument
function palaisFront(material: T.Material) {
  const lod = new T.LOD()
  lod.name = 'Grand Palais front'
  lod.position.set(-45, 10, -270.3)
  const places = columnPlaces()
  for (const close of [true, false]) {
    const level = new T.Group(),
      shape = columnShape(close)
    for (const at of places) {
      const column = new T.Mesh(shape, material)
      column.name = 'Grand Palais column'
      column.applyMatrix4(at)
      column.castShadow = column.receiveShadow = true
      level.add(column)
    }
    if (close) {
      const mesh = new T.Mesh(raised.get(carved) ?? raiseMonument(carved), material)
      mesh.name = carved
      mesh.receiveShadow = true
      level.add(mesh)
    }
    level.position.copy(lod.position).negate()
    lod.addLevel(level, close ? 0 : 180)
  }
  return lod
}

// Everything beyond the exhibition that a visitor sees but cannot reach.
// Views in one direction submit only the monuments that stand there.
export function backdrop(scene: T.Scene, foliage: FoliageTextures) {
  const first = scene.children.length
  city(scene)
  greenery(scene, foliage)
  const near = massMaterial(),
    far = massMaterial('horizon', 0.00042, true)
  scene.add(palaisFront(near))
  for (const name of Object.keys(monuments) as Monument[]) {
    if (name === carved) continue
    const distant = ['Eiffel Tower', 'Horizon', 'Trocadéro'].includes(name)
    const mesh = new T.Mesh(raised.get(name) ?? raiseMonument(name), distant ? far : near)
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = casting.has(name)
    scene.add(mesh)
  }
  for (const mesh of scene.children.slice(first))
    if (mesh.layers.mask !== 1 << closeCity) mesh.traverse((o) => o.layers.enable(skyline))
}
