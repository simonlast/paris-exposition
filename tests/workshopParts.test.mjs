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

test('large forms from a file of their own bring what mirrors draw with the build, and no more', async (t) => {
  // One puts the fair together for the build, the other is a visitor's page.
  const [bench, ahead] = [await open(), await open()]
  t.after(() => Promise.all([bench.close(), ahead.close()]))
  const load = (server, file) => server.ssrLoadModule('/src/' + file + '.ts')
  const { recordShapes } = await load(bench, 'loading/workshop/made')
  const { collect } = await load(bench, 'loading/workshop/jobs')
  const { receive } = await load(ahead, 'loading/workshop/jobs')
  const { tierShapes: simplified } = await load(bench, 'renderer/tiers')
  const { tierShapes } = await load(ahead, 'renderer/tiers')
  const form = () => {
    const g = new T.SphereGeometry(1, 80, 60)
    g.deleteAttribute('uv')
    const white = new Uint8Array(4 * g.attributes.position.count).fill(255)
    return g.setAttribute('color', new T.BufferAttribute(white, 4, true))
  }
  const size = new T.Vector3(1, 1, 1)
  const record = recordShapes()
  const own = form()
  const made = simplified(own, size)
  assert.ok(made.at(-1).index.count < own.index.count / 2)
  const sent = collect(record).result
  for (const result of await unpackFile(await pack(sent))) receive(result)
  const later = form()
  const brought = tierShapes(later, size)
  // Only the last one is drawn. What nobody draws nobody cuts, and a visitor would wait for its numbers.
  assert.ok(brought.slice(0, -1).every((g) => g === later))
  assert.equal(sent.pack.shapes.length, 1)
  const last = brought.at(-1)
  assert.deepEqual([...last.index.array], [...made.at(-1).index.array])
  assert.deepEqual([...last.attributes.position.array], [...made.at(-1).attributes.position.array])
  // What had its tiers already is not shipped twice.
  const { keepTiers } = await load(bench, 'renderer/tiers')
  const again = recordShapes(),
    other = form()
  keepTiers(other, size, made)
  simplified(other, size)
  assert.deepEqual(collect(again).result.tiers, [])
  // They are those that came, and not made again.
  assert.equal(tierShapes(form(), size).at(-1), brought.at(-1))
})
