import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { flush, group } from '../src/kit/kit.ts'
import { standHeight, walkable } from '../src/world/model.ts'
import { vitrail } from '../src/places/vitrail/gallery.ts'
import {
  arm,
  eyeInVitrail,
  inVitrail,
  levels,
  middle,
  panels,
  site,
  toLocal,
  toSite,
  works,
} from '../src/places/vitrail/plan.ts'
import { survey } from '../src/places/vitrail/survey.ts'

const width = ({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1])

test('Pavillon du Vitrail · every window has a wall of its own and room on it', () => {
  assert.equal(new Set(works.map((w) => w.wall)).size, works.length)
  for (const w of works) {
    const p = panels[w.wall]
    assert.ok(p?.light, w.name + ' hangs on a blind wall')
    assert.ok(w.w < width(p) - 0.8, w.name + ' is wider than its wall')
    assert.ok(w.foot + w.h < levels.ceiling, w.name + ' is too tall')
  }
})

test('Pavillon du Vitrail · in by one bridge, past every window, out by the other', () => {
  const free = (x, z) => walkable(...toSite(x, z))
  // The low quay runs on below, so a step may not change the level either.
  const level = (i, j) => standHeight(...toSite(i / 5, j / 5))
  const seen = new Set(['0,0']),
    queue = [[0, 0]]
  while (queue.length) {
    const [i, j] = queue.pop()
    for (const [u, v] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      const key = u + ',' + v
      if (seen.has(key) || Math.abs(u) > 100 || Math.abs(v) > 130 || !free(u / 5, v / 5)) continue
      if (Math.abs(level(u, v) - level(i, j)) > 0.32) continue
      seen.add(key)
      queue.push([u, v])
    }
  }
  const reached = (x, z) => seen.has(Math.round(x * 5) + ',' + Math.round(z * 5))
  for (const s of [-1, 1])
    for (const z of [2, 8, arm.door, 18, 21.6]) assert.ok(reached(s * middle, z), s + ' ' + z)
  // Nobody walks on the air between the arms, or through the river wall.
  assert.ok(!reached(0, 12) && !reached(5.4, -5.6))
  for (const w of works) {
    const { a, b } = panels[w.wall],
      l = width(panels[w.wall])
    const x = (a[0] + b[0]) / 2 + ((b[1] - a[1]) / l) * 1.2,
      z = (a[1] + b[1]) / 2 - ((b[0] - a[0]) / l) * 1.2
    assert.ok(reached(x, z), 'cannot stand before ' + w.name)
  }
  for (const m of survey) assert.ok(reached(...toLocal(m.x, m.z)), m.id)
})

test('Pavillon du Vitrail · walls and roof keep the day out', () => {
  const scene = new T.Scene()
  group(site.x, 0, site.z + 4.78, site.bearing, () => vitrail())
  flush(scene, new T.MeshStandardMaterial({ side: T.DoubleSide }))
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  for (const [x, z] of [
    [0, 0],
    [-5.5, 2],
    [5.5, -2],
    [middle, 0],
    [-17, 0],
  ])
    for (let i = 0; i < 160; i++) {
      const up = ((i % 5) + 0.3) / 3,
        turn = i * 2.399
      ray.set(
        new T.Vector3(...[toSite(x, z)].flatMap(([a, b]) => [a, 1.6, b])),
        new T.Vector3(Math.cos(turn), up, Math.sin(turn)).normalize(),
      )
      assert.ok(ray.intersectObject(scene, true).length, 'open to the sky from ' + [x, z, i])
    }
})

test('Pavillon du Vitrail · its shaders know an eye in the hall as the page does', () => {
  const text = eyeInVitrail
    .replace('bool eyeInVitrail()', '')
    .replace(/\b(float|bool) /g, 'let ')
    .replace(/(?<![\w.])abs\(/g, 'Math.abs(')
  const within = new Function('cameraPosition', text)
  let inside = 0
  for (let x = site.x - 22.03; x < site.x + 22; x += 0.37)
    for (let z = site.z - 22.01; z < site.z + 22; z += 0.37) {
      const is = inVitrail(x, z, 0) === true
      assert.equal(within({ x, y: 1.6, z }), is, `${x}, ${z}`)
      inside += is
    }
  assert.ok(inside > 1000)
  assert.ok(!within({ x: site.x, y: levels.roof + 1, z: site.z }))
  assert.ok(!within({ x: site.x + 300, y: 1.6, z: site.z }))
})
