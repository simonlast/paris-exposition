import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readPieces } from '../src/marquetry/file.ts'
import { chosen } from '../src/marquetry/measure.ts'
import { cutShape, jobOf } from '../src/marquetry/shape.ts'
import { sheetOf } from '../src/marquetry/sheet.ts'
import { raiseNear } from '../src/plants/bedding.ts'

test('a small plant gets simpler by degrees, and is more than a triangle or two while one can see its shape', async () => {
  // Eight dots wide, as an error is half a dot.
  const least = 20
  for (const kind of ['lowRose', 'feather']) {
    const plant = raiseNear(kind, 0)
    plant.userData.massed = { by: 'data', at: 2, mixes: { data: 1, tone: 3, normal: 3 } }
    const { head } = await cutShape(jobOf(plant, 0, plant.index.count, 1, sheetOf(plant).layout))
    const shape = readPieces(head)
    const { x, y, z } = new T.Box3()
      .setFromBufferAttribute(plant.attributes.position)
      .getSize(new T.Vector3())
    const wide = Math.max(x, y, z)
    // With what may be off by a dot.
    const triangles = (dots) =>
      chosen(shape, wide / dots).reduce((sum, i) => sum + shape.count[i] / 3, 0)
    const list = [4, 6, 9, 16, 24, 48, 96, 400].map(triangles)
    assert.ok(list[3] > least, `${kind}: ${list}`)
    assert.ok(list[0] < 200, `${kind} is cheap where it is a few dots wide: ${list}`)
    for (let i = 1; i < list.length; i++) assert.ok(list[i] >= list[i - 1])
  }
})
