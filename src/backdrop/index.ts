import type * as T from 'three'
import type { FoliageTextures } from '../foliage.ts'
import { closeCity } from '../kit.ts'
import { city } from './city.ts'
import { greenery, hills } from './greenery.ts'
import { grandPalais } from './grandPalais.ts'
import { invalides } from './invalides.ts'
import { concordeSquare, eiffel, horizon, leftBank, rightBank, westBridges } from './landmarks.ts'
import { Mass, massMaterial } from './mass.ts'
import { plainRoofs } from './plainRoofs.ts'
import { station } from './station.ts'
import { petitPalais } from './petitPalais.ts'

// Distant water seen from the middle of the bridge mirrors only this layer.
export const skyline = 22

// Everything beyond the exhibition that a visitor sees but cannot reach.
// Views in one direction submit only the monuments that stand there.
export function backdrop(scene: T.Scene, foliage: FoliageTextures) {
  const first = scene.children.length
  city(scene)
  greenery(scene, foliage)
  hills(scene)
  const near = massMaterial(),
    far = massMaterial('horizon', 0.00042)
  const raise = (name: string, material: T.Material, ...draw: ((m: Mass) => void)[]) => {
    const m = new Mass()
    for (const f of draw) f(m)
    return m.finish(scene, material, name)
  }
  raise('Invalides', near, invalides)
  const palais = raise('Grand Palais', near, grandPalais)
  palais.castShadow = true
  raise('Petit Palais', near, petitPalais).castShadow = true
  raise('Invalides station', near, station).castShadow = true
  raise('Pavilion roofs', near, plainRoofs).castShadow = true
  raise('Left bank monuments', near, leftBank)
  raise('Right bank monuments', near, concordeSquare, rightBank)
  raise('West bridges', near, westBridges)
  raise('Eiffel Tower', far, eiffel)
  raise('Horizon', far, horizon)
  for (const mesh of scene.children.slice(first))
    if (mesh.layers.mask !== 1 << closeCity) mesh.layers.enable(skyline)
}
