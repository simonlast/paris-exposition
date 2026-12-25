import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Form } from '../src/places/cours/form.ts'
import { shrub } from '../src/places/outer/shrub.ts'

// Seen from close by, a clipped shrub shows leaves and hardly any of the dark core behind them.
test('leaves close over the core of a clipped shrub', () => {
  for (const kind of [
    { rx: 0.4, rz: 0.4, h: 0.62, square: 2.1, crown: 0.6, foot: 0.55, leaf: 0.085, density: 560 },
    { rx: 0.37, rz: 0.45, h: 1.2, square: 2, crown: 0.8, foot: 0.6, leaf: 0.075, density: 420 },
  ]) {
    const form = new Form(1)
    shrub(form, { x: 0, z: 0, ...kind })
    const { p, count } = form.parts.get('leaf')
    // The core comes first: 18 by 9 squares of two triangles each, but for those that shrink to a point.
    const core = new T.BufferGeometry(),
      leaves = new T.BufferGeometry()
    const all = Float32Array.from(p.slice(0, 3 * count))
    let end = 0
    const radius = (i) => Math.hypot(all[3 * i] / kind.rx, all[3 * i + 2] / kind.rz)
    while (end < 18 * 9 * 6 && [0, 1, 2].every((k) => radius(end + k) < 0.9)) end += 3
    core.setAttribute('position', new T.BufferAttribute(all.slice(0, 3 * end), 3))
    leaves.setAttribute('position', new T.BufferAttribute(all.slice(3 * end), 3))
    const both = [core, leaves].map(
      (g) => new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })),
    )
    let met = 0,
      bare = 0
    for (let i = 0; i < 300; i++) {
      const a = i * 2.39996,
        y = kind.h * (0.15 + (0.6 * i) / 300)
      const from = new T.Vector3(Math.cos(a), y, Math.sin(a)),
        ray = new T.Raycaster(from, new T.Vector3(-Math.cos(a), 0, -Math.sin(a)))
      const [inner, outer] = both.map((m) => ray.intersectObject(m)[0]?.distance ?? Infinity)
      if (inner === Infinity) continue
      met++
      if (inner < outer) bare++
    }
    assert.ok(met > 250, `${met} looks met the shrub`)
    assert.ok(bare / met < 0.2, `${Math.round((100 * bare) / met)} % of the looks end on the core`)
  }
})
