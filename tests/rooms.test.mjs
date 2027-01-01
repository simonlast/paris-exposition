import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { coursFrames } from '../src/places/cours/index.ts'
import { holland } from '../src/places/cours/netherlandsPlan.ts'
import grid from '../src/baked/bounceGrid.json' with { type: 'json' }

// Its box stood 4.7 m beside the hall, and the wall at the edge flickered between two lights.
test('the light of the Dutch hall lies where the hall is', () => {
  const { hall } = holland
  const { at, turn, size } = grid.rooms.find((r) => r.name === 'Hall of the Netherlands')
  const a = (turn * Math.PI) / 180
  for (const u of [-hall.half, hall.half])
    for (const w of [hall.front, hall.back]) {
      const p = new Vector3(u, 1, w).applyMatrix4(coursFrames().netherlands)
      const [x, z] = [p.x - at[0], p.z - at[2]]
      const [across, along] = [Math.cos(a) * x - Math.sin(a) * z, Math.sin(a) * x + Math.cos(a) * z]
      assert(Math.abs(across) < size[0] / 2 && Math.abs(along) < size[2] / 2, `${across} ${along}`)
      assert(Math.abs(along) > size[2] / 2 - 0.3, 'and ends inside the walls')
    }
})
