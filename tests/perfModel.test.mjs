import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate, judge, limits, softwareWeight, views } from '../tools/perfModel.mjs'

const view = views[0]
const build = (ms, extra = {}) => ({
  views: {
    [view.name]: { ms, calls: 300, triangles: 2e6, ...extra.view },
  },
  memory: { textures: 300, buffers: 60, download: 20, ...extra.memory },
  info: { load: 1000, ...extra.info },
})
const run = (now, main = build(10), software = false) => judge([build(10), main, now], [view], software)

test('an unchanged build costs what the Mac measured', () => {
  const same = build(10).views[view.name]
  assert.equal(estimate(view, same, same, false), view.mac)
  assert.equal(estimate(view, same, same, true), view.mac)
  assert.ok(softwareWeight > 0 && softwareWeight <= 1)
  const { failures, warnings } = run(build(10))
  assert.deepEqual([failures, warnings], [[], []])
})
test('a change over the frame limit fails, and only for the build that adds it', () => {
  const over = (10 * limits.frame * 1.2) / view.mac
  assert.equal(run(build(over)).failures.length, 1)
  const inherited = run(build(over), build(over))
  assert.deepEqual(inherited.failures, [])
  assert.equal(inherited.warnings.length, 1)
})
test('large steps, draw calls, triangles, geometry and load are reported', () => {
  assert.equal(run(build(10 * (1 + (limits.added * 1.2) / view.mac))).warnings.length, 1)
  assert.equal(run(build(10, { view: { calls: limits.calls + 1 } })).failures.length, 1)
  assert.equal(run(build(10, { view: { triangles: limits.triangles + 1 } })).failures.length, 1)
  assert.equal(run(build(10, { memory: { buffers: limits.buffers + 1 } })).failures.length, 1)
  assert.equal(run(build(10, { memory: { textures: limits.textures + 1 } })).failures.length, 1)
  assert.equal(run(build(10, { info: { load: 1000 * limits.load + 1 } })).warnings.length, 1)
  const slow = { info: { load: 1000 * limits.loadTotal + 1 } }
  assert.equal(run(build(10, slow)).failures.length, 1)
  assert.deepEqual(run(build(10, slow), build(10, slow)).failures, [])
})
test('too many graphics pipelines fail the change that crosses the limit', () => {
  const at = (pipelines) => build(10, { view: { pipelines } })
  const [under, over] = [at(limits.pipelines), at(limits.pipelines + 1)]
  assert.equal(run(over, under).failures.length, 1)
  assert.deepEqual(run(under, over).failures, [])
  assert.deepEqual(run(over, over).failures, [])
  assert.equal(run(at(limits.pipelines + 2), over).warnings.length, 1)
})
test('the Mac runner judges the total against M95 without a separate main', () => {
  const over = (10 * limits.frame * 1.2) / view.mac
  assert.equal(judge([build(10), build(over)], [view]).failures.length, 1)
  assert.deepEqual(judge([build(10), build(13)], [view]).warnings, [])
})
