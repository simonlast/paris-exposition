import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  boards,
  chests,
  crates,
  hitsLife,
  kiosks,
  seats,
  signposts,
  standards,
} from '../src/kit/furniture/sites.ts'
import { matches } from '../src/archive/matches.ts'
import { survey } from '../src/archive/surveys/survey.ts'
import { banks, inside, places, stops, walkable } from '../src/world/model.ts'
import { foldedChair, ironChair, slatChair } from '../src/kit/furniture/chairs.ts'
import { cafeTable, parkBench } from '../src/kit/furniture/seating.ts'
import { crate, kiosk, trough, tub } from '../src/kit/furniture/stands.ts'
import { noticeBoard, signpost } from '../src/kit/furniture/signs.ts'
import { bicycle, chest, fountain } from '../src/kit/furniture/street.ts'

test('Furniture stands clear of buildings and of the camera stations', () => {
  const things = [...seats.map(([x, z]) => ({ x, z })), ...crates, ...signposts, ...kiosks, ...chests]
  // Six tables stand in the shade under the back of the Halte-relais, whose
  // upper floor covers them.
  const under = (p, x, z) => {
    const u = (x + 158.83) * 0.6997 - (z + 171) * 0.7145,
      v = (x + 158.83) * 0.7145 + (z + 171) * 0.6997
    return p.name === 'Halte-relais' && v < -7.5 && v > -11.1 && u > 3 && u < 15
  }
  for (const { x, z } of things) {
    for (const p of places)
      if (!under(p, x, z)) assert.ok(!inside(p, x, z, 0.05), `${p.name} covers ${x}, ${z}`)
    assert.ok(hitsLife(x, z))
  }
  // These tubs stand on the Italian steps and ledge, checked in italy.test.mjs.
  for (const { x, z } of standards) assert.ok(hitsLife(x, z))
  // Boards stand in the planting, where nobody walks.
  for (const { x, z } of boards) assert.ok(hitsLife(x, z))
  for (const v of [...matches, ...survey, ...stops])
    assert.ok(!hitsLife(v.x, v.z), 'furniture on ' + (v.id ?? v.name))
})

test('No chair stands where the avenue trees are planted', () => {
  // landscape.ts plants a tree only on walkable ground, so furniture on one of
  // these stations would remove it and shift the seeded growth of the rest.
  const stations = []
  for (const s of [1, -1]) {
    for (let j = -36; j < 27; j++) stations.push([j * 15, banks(j * 15) + s * 62])
    for (const x of [-67, -52, -42, 42, 52, 67]) stations.push([x, banks(x) + s * 66])
    for (let x = -217; x < 306; x += 9) stations.push([x, banks(x) - 135 + s * 8])
    for (let i = -640; i < 332; i += 14) {
      const x = i === -38 ? -42.5 : i
      stations.push([x, banks(x) - 168 + s * 6])
    }
  }
  for (const [x, z] of stations) assert.ok(!hitsLife(x, z), `tree at ${x}, ${z}`)
})

test('Nobody is fenced in by the chairs', () => {
  // Flood the walk from the avenue. Every station beside the furniture and
  // some open ground next to each piece must be reachable.
  const step = 0.25
  const key = (i, j) => i * 100000 + j
  const seen = new Set()
  const queue = [[0, 440]]
  seen.add(key(0, 440))
  const reach = (x, z) => x > -40 && x < 62 && z > -160 && z < 400
  while (queue.length) {
    const [i, j] = queue.pop()
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      const k = key(a, b)
      if (seen.has(k) || !reach(a * step, b * step) || !walkable(a * step, b * step)) continue
      seen.add(k)
      queue.push([a, b])
    }
  }
  const open = (x, z, r) => {
    for (let i = Math.floor((x - r) / step); i <= (x + r) / step; i++)
      for (let j = Math.floor((z - r) / step); j <= (z + r) / step; j++)
        if (seen.has(key(i, j))) return true
    return false
  }
  for (const [x, z] of seats) if (reach(x, z)) assert.ok(open(x, z, 1.4), `cut off ${x}, ${z}`)
  for (const v of survey)
    if (reach(v.x, v.z) && walkable(v.x, v.z)) assert.ok(open(v.x, v.z, 0.3), 'cut off ' + v.id)
})

test('Forms are light, the right size and stand on the ground', () => {
  for (const [g, h, limit] of [
    // Drawn whole within about 35 m, and as a plain copy beyond.
    [slatChair(), 0.872, 5000],
    [foldedChair(), 0.871, 5000],
    [ironChair(false), 0.865, 18000],
    [ironChair(true), 0.92, 20000],
    [signpost(), 4.32, 6000],
    [crate(), 1.01, 200],
    [tub(), 0.36, 200],
    [trough(), 1, 120],
    [parkBench(), 0.86, 700],
    [cafeTable(), 0.733, 400],
    [noticeBoard(), 1.9, 700],
    [chest(), 1.15, 200],
    [fountain(), 1.12, 900],
    [bicycle(), 1, 2200],
    [kiosk(2.3, 1.5, 2.5, false), 2.54, 1200],
  ]) {
    assert.ok(g.index.count / 3 <= limit, `${g.index.count / 3} triangles`)
    const box = new T.Box3().setFromBufferAttribute(g.attributes.position)
    assert.ok(Math.abs(box.min.y) < 0.03, 'foot ' + box.min.y)
    assert.ok(Math.abs(box.max.y - h) < 0.06, 'top ' + box.max.y)
    for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v))
    // Pooled drawing needs painted, indexed forms without a chart.
    assert.ok(g.hasAttribute('color') && !g.hasAttribute('uv'))
  }
})

test('No iron of a chair comes up through its seat', () => {
  // Above the slats, irons stand only outside their ends or behind the last.
  for (const g of [slatChair(1), slatChair(2), slatChair(3)]) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      if (y > 0.455) assert.ok(z < -0.18, `something at ${x}, ${y}, ${z}`)
    }
  }
})
