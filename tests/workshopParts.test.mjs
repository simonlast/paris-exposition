// The workshop's castings, monuments and plants, each against the shape built in place.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { open as unpackFile } from '../src/loading/workshop/stored.ts'
import { pack } from '../tools/shapes.mjs'
import { open, same } from './workshopShapes.mjs'

test('Castings, monuments and plants match shapes built in place', { timeout: 600000 }, async () => {
  const [plain, ahead, bench] = await Promise.all([open(), open(), open()])
  try {
    const { jobs, run } = await bench.ssrLoadModule('/src/loading/workshop/jobs.ts')
    const { receive } = await ahead.ssrLoadModule('/src/loading/workshop/jobs.ts')
    for (const job of jobs.filter((j) => j.kind === 'plants')) {
      const [stored] = await unpackFile(await pack(run(job).result))
      receive(structuredClone(stored))
    }
    const cours = await plain.ssrLoadModule('/src/places/cours/index.ts')
    for (const job of jobs.filter((j) => j.kind === 'cours')) {
      const { unpack } = await bench.ssrLoadModule('/src/loading/workshop/pack.ts')
      const { result } = run(job)
      const shapes = unpack(result.pack)
      cours.castForm(job.name).forEach(({ finish, geometry, matrix }, i) => {
        assert.equal(result.castings[i].finish, finish)
        assert.deepEqual(result.castings[i].matrix, matrix.toArray())
        same(geometry, shapes[i], job.name + ' ' + finish)
      })
    }
    const { result } = run({ kind: 'monuments' })
    const { monuments, raiseMonument } = await plain.ssrLoadModule('/src/places/city/index.ts')
    const { unpack } = await bench.ssrLoadModule('/src/loading/workshop/pack.ts')
    const raised = unpack(result.pack)
    Object.keys(monuments).forEach((name, i) => same(raiseMonument(name), raised[i], name))
    assert.equal(raised.length, Object.keys(monuments).length)
    const plants = await plain.ssrLoadModule('/src/plants/bedding.ts')
    const { raisePlants } = await ahead.ssrLoadModule('/src/plants/bedding.ts')
    const grown = raisePlants()
    plants.raisePlants().forEach((g, i) => same(g, grown[i], 'plant ' + i))
  } finally {
    await Promise.all([plain, ahead, bench].map((s) => s.close()))
  }
})
