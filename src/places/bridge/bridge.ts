import type { Scene, BufferGeometry } from 'three'
import { bridgeKey } from './bridgeKey.ts'
import { attachIron, castIron } from './bridgeIron.ts'
import { drift } from '../../archive/surveys/bridgeSurvey.ts'
import { deck, deckSlope } from '../../world/model.ts'
import { groundBox, box, group, drum, oval, beam, both, dark, gold } from '../../kit/kit.ts'

export function lamp(x: number, z: number, h = 5, base = 0, fancy = false) {
  group(x, base, z, 0, () => {
    drum(0, 0, 0, 0.19, h, dark, 8, 0.46)
    drum(0, 0, 0, 0.32, 1, dark, 8, 0.7)
    for (const y of [0.15, 0.9, h - 0.6, h - 0.22]) drum(0, y, 0, y < 1 ? 0.28 : 0.17, 0.09, gold, 8)
    for (const i of fancy ? [-1, 0, 1] : [0]) {
      const y = h + (i ? -0.45 : 0.3)
      beam(0, h - 0.8, 0, i * 0.6, y, 0, 0.085, 0.09, dark)
      drum(i * 0.6, y, 0, 0.13, 0.18, dark, 8, 2)
      oval(i * 0.6, y + 0.12, 0, 0.53, 0.68, 0.53, 0xfff5d4)
      drum(i * 0.6, y + 0.77, 0, 0.14, 0.26, dark, 8, 0)
    }
  })
}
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
