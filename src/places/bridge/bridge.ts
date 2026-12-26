import type { Scene, BufferGeometry } from 'three'
import { bridgeKey } from './bridgeKey.ts'
import { attachIron, castIron } from './bridgeIron.ts'
import { drift } from '../../archive/surveys/bridgeSurvey.ts'
import { deck, deckSlope } from '../../world/model.ts'
import { groundBox, box, both } from '../../kit/kit.ts'

export function bridge(scene: Scene) {
  assembleBridge(scene, castIron())
}

export function assembleBridge(scene: Scene, iron: BufferGeometry[]) {
  for (let z = -70; z < 70; z += 2) {
    const y = deck(0, z + 1)
    box(drift * (z + 1), y - 0.87, z + 1, 40, 0.87, 2.03, 0xc4afa0, 0, deckSlope(z + 1))
    box(0, y + 0.005, z + 1, 15, 0.016, 2.04, 0xb6a48d, 0, deckSlope(z + 1))
  }
  attachIron(scene, iron)
  const key = bridgeKey(scene)

  for (const s of both) {
    groundBox(0, -0.22, s * 74, 40, 0.25, 9, 0xc4afa0)
  }
  return key
}
