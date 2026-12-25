import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forecourt, clearGround, walkable } from '../src/world/model.ts'
import { forecourtTrees } from '../src/ground/forecourt.ts'
import { roadway } from '../src/ground/layout.ts'

test('Forecourt · groves stand off the roads and clear of the buildings', () => {
  const trees = forecourtTrees()
  assert(trees.length > 0)
  for (const [i, { x, z, height, cedar }] of trees.entries()) {
    assert(roadway(x, z) > 0.6, `trunk in the road at ${x}, ${z}`)
    // A cedar is an obstacle in its own right.
    assert(cedar || clearGround(x, z), `trunk in a wall at ${x}, ${z}`)
    assert(cedar || (height > 12 && height < 21))
    for (const t of trees.slice(i + 1)) assert(Math.hypot(t.x - x, t.z - z) > 4.5)
  }
})

test('Forecourt · masts, lamps and entrance piers stop a visitor, with a way round each', () => {
  for (const { x, z, r } of [
    ...forecourt.masts,
    ...forecourt.lamps,
    ...forecourt.cedars,
    ...forecourt.piers,
  ]) {
    assert(!walkable(x, z))
    const free = Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).filter((a) =>
      walkable(x + (r + 0.6) * Math.cos(a), z + (r + 0.6) * Math.sin(a)),
    )
    assert(free.length >= 6, `boxed in at ${x}, ${z}`)
  }
  // The two shut leaves on either side leave the middle of the drive open.
  const { z } = forecourt.piers[0]
  for (const x of [-5.3, 4.3]) assert(!walkable(x, z))
  for (const x of [-2.3, -0.2, 1.9]) assert(walkable(x, z))
})
