import * as T from 'three'
import type { FoliageTextures } from '../../plants/foliage.ts'
import { closeCity } from '../../kit/kit.ts'
import { city } from './city.ts'
import { greenery } from './greenery.ts'
import { grandPalais, antinCarving, grandPalaisCarving } from './grandPalais.ts'
import { invalides } from './invalides.ts'
import { forecourt } from './invalidesCourt.ts'
import { eiffel } from './eiffel.ts'
import { trocadero } from './trocadero.ts'
import { concordeSquare } from './concordeSquare.ts'
import { horizon, leftBank, rightBank, westBridges } from './landmarks.ts'
import { Mass, massMaterial } from './mass.ts'
import { plainRoofs } from './plainRoofs.ts'
import { bourbon } from './bourbon.ts'
import { gabriel } from './gabriel.ts'
import { balustersOfAlma } from './pontAlma.ts'
import { repeated } from './pontInvalides.ts'
import { quaiDorsay } from './quaiDorsay.ts'
import { baths } from '../river/baths.ts'
import { passerelle } from '../river/passerelle.ts'
import { station } from './station.ts'
import { antinColumns } from './antin.ts'
import { columnPlaces, columnShape } from './palaisColumns.ts'
import { petitPalais } from './petitPalais.ts'

// Distant water seen from the middle of the bridge mirrors only this layer.
export const skyline = 22

// Each monument as one finished shape. The workshop may build them ahead of time.
export const monuments = {
  Invalides: [invalides],
  'Forecourt of the Invalides': [forecourt],
  'Grand Palais': [grandPalais],
  'Grand Palais carving': [grandPalaisCarving],
  "Palais d'Antin carving": [antinCarving],
  'Petit Palais': [petitPalais],
  'Invalides station': [station],
  'Pavilion roofs': [plainRoofs],
  'Left bank monuments': [leftBank],
  'Ministry on the quai d’Orsay': [quaiDorsay],
  'Palais Bourbon': [bourbon, passerelle, baths],
  'Right bank monuments': [gabriel, rightBank],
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
  'Forecourt of the Invalides',
  'Ministry on the quai d’Orsay',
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
const carvings: Monument[] = ['Grand Palais carving', "Palais d'Antin carving"]
function palaisFront(
  material: T.Material,
  name: string,
  at: T.Vector3,
  places: T.Matrix4[],
  reach: number,
  carved: Monument,
) {
  const lod = new T.LOD()
  lod.name = name
  lod.position.copy(at)
  for (const close of [true, false]) {
    const level = new T.Group(),
      shape = columnShape(close, carved === carvings[0])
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
    lod.addLevel(level, close ? 0 : reach)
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
  scene.add(
    palaisFront(
      near,
      'Grand Palais front',
      new T.Vector3(-45, 10, -270.3),
      columnPlaces(),
      180,
      carvings[0],
    ),
    palaisFront(
      near,
      "Palais d'Antin columns",
      new T.Vector3(-200, 10, -198),
      columnPlaces(antinColumns()),
      120,
      carvings[1],
    ),
  )
  for (const name of Object.keys(monuments) as Monument[]) {
    if (carvings.includes(name)) continue
    const distant = ['Eiffel Tower', 'Horizon', 'Trocadéro'].includes(name)
    const mesh = new T.Mesh(raised.get(name) ?? raiseMonument(name), distant ? far : near)
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = casting.has(name)
    scene.add(mesh)
  }
  scene.add(...repeated(near), balustersOfAlma(near))
  for (const mesh of scene.children.slice(first))
    if (mesh.layers.mask !== 1 << closeCity) mesh.traverse((o) => o.layers.enable(skyline))
}
