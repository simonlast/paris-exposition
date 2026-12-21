import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, evaluateWhole, isolatedSamples, summary } from './budgets.mjs'

const trace = () => ({
  start: 0,
  end: 3000,
  startup: { renderer: 12, setup: 12, city: 12, 'iron wait': 1, street: 165, 'light data': 1 },
  frames: Array.from({ length: 180 }, (_, i) => ({
    time: (i * 1000) / 60,
    submit: 1.4,
    calls: 730,
    triangles: 3500000,
    cpu: { 'sun shadow': 18, windows: 0.6, river: 0.2, scene: 0.5, contact: 0.1 },
    gpu: { windows: 2, river: 0.8, scene: 4, contact: 3 },
  })),
})
test('Timing budgets reject stutters and slow passes even at 60 fps', () => {
  const data = trace()
  assert.deepEqual(evaluate(data).failures, [])
  for (let i = 0; i < 20; i++) data.frames[i].gpu.windows = 9
  assert.deepEqual(evaluate(data).failures, ['GPU windows p95 exceeded 6'])
  for (let i = 1; i < data.frames.length; i += 10) data.frames[i].time += 10
  assert.ok(evaluate(data).failures.some((m) => m.startsWith('frame interval')))
  assert.equal(summary([9, 1, 4]).p50, 4)
})
test('A partial GPU trace cannot pass the benchmark', () => {
  const data = trace()
  delete data.frames[66].gpu.river
  assert.throws(() => evaluate(data), /samples/)
  assert.throws(() => evaluate({ ...data, disjoint: true }), /timer reset/)
})

const wholeTrace = () => {
  const data = trace()
  for (const frame of data.frames) frame.gpu = { frame: 16.7 }
  return { ...data, completed: data.end + 10 }
}
test('Whole-frame control measures through fence completion, excluding later frames', () => {
  const data = wholeTrace()
  data.frames.push({ time: data.end, gpu: {} })
  const result = evaluateWhole(data)
  assert.deepEqual(result.failures, [])
  assert.equal(result.fps, 180000 / 3010)
  assert.equal(result.timing['GPU frame'].count, 180)
  assert.equal(result.timing['CPU scene'].p50, 0.5)
  data.completed = 3200
  assert.deepEqual(evaluateWhole(data).failures, ['Walk below 57 completed fps'])
})
test('Whole-frame control enforces frame pacing and median independently', () => {
  const data = wholeTrace()
  for (let i = 0; i < 91; i++) data.frames[i].gpu.frame = 17
  assert.deepEqual(evaluateWhole(data).failures, ['GPU frame p50 exceeded 16.7'])
  for (let i = 1; i < data.frames.length; i += 10) data.frames[i].time += 10
  assert.ok(evaluateWhole(data).failures.includes('frame interval p95 exceeded 21'))
})
test('Whole-frame control rejects incomplete, mixed and disjoint queries', () => {
  const data = wholeTrace()
  assert.throws(() => evaluateWhole({ ...data, disjoint: true }), /timer reset/)
  for (const completed of [undefined, data.end - 1, Infinity])
    assert.throws(() => evaluateWhole({ ...data, completed }), /completion timestamp/)
  for (const gpu of [{}, { frame: 0 }, { frame: 10, scene: 5 }]) {
    data.frames[45].gpu = gpu
    assert.throws(() => evaluateWhole(data), /GPU frame query/)
  }
})

test('The river gate uses the same completion and pacing targets without street-specific caps', () => {
  const data = wholeTrace()
  for (const frame of data.frames) {
    frame.calls = 1100
    frame.triangles = 4200000
  }
  const result = evaluateWhole(data, 'River flight')
  assert.deepEqual(result.failures, [])
  assert.equal(result.timing['CPU river'].count, 180)
  assert.equal(result.timing['draw calls'].p95, 1100)
  data.completed = 3200
  assert.deepEqual(evaluateWhole(data, 'River flight').failures, ['River flight below 57 completed fps'])
  data.frames[42].gpu = { contact: 2 }
  assert.throws(() => evaluateWhole(data, 'River flight'), /GPU frame query/)
})

test('Occluded river frames count for pacing and totals but have no river samples', () => {
  for (const [report, run] of [
    [trace(), evaluate],
    [wholeTrace(), evaluateWhole],
  ]) {
    const frame = report.frames[42]
    delete frame.cpu.river
    delete frame.gpu.river
    assert.throws(() => run(report), /samples/)
    frame.riverSubmitted = true
    assert.throws(() => run(report), /samples/)
    frame.riverSubmitted = false
    const { timing } = run(report)
    assert.equal(timing['CPU river'].count, 179)
    assert.equal(timing['frame interval'].count, 179)
    if (run === evaluate) assert.equal(timing['GPU river'].count, 179)
    assert.equal(timing[run === evaluate ? 'GPU pass sum' : 'GPU frame'].count, 180)
    frame.gpu.river = 0
    assert.throws(() => run(report), /Unexpected river/)
    for (const f of report.frames) {
      f.riverSubmitted = false
      delete f.cpu.river
      delete f.gpu.river
    }
    assert.throws(() => run(report), /samples/)
  }
})

test('Parallel casting must include its wait in the city budget', () => {
  const data = trace()
  data.startup.city = 95
  data.startup['iron wait'] = 5
  assert.deepEqual(evaluate(data).failures, [])
  data.startup['iron wait'] = 6
  assert.deepEqual(evaluate(data).failures, ['city + iron wait missing or above 100 ms'])
  delete data.startup['iron wait']
  assert.deepEqual(evaluate(data).failures, ['city + iron wait missing or above 100 ms'])
})

test('Early renderer setup is still charged against the setup budget', () => {
  const data = trace()
  data.startup.renderer = 188
  assert.deepEqual(evaluate(data).failures, [])
  data.startup.renderer++
  assert.deepEqual(evaluate(data).failures, ['setup missing or above 200 ms'])
  delete data.startup.renderer
  assert.deepEqual(evaluate(data).failures, ['setup missing or above 200 ms'])
})

test('Isolated queries respect culled river frames and still reject incomplete captures', () => {
  const drawn = { riverSubmitted: true, cpu: { river: 1 }, gpu: { river: 2 } }
  const hidden = { riverSubmitted: false, cpu: {}, gpu: {} }
  const sample = (...frames) => isolatedSamples(frames, 'river')
  const timing = sample(hidden, drawn, hidden)
  assert.equal(timing['CPU river'].count, 1)
  assert.equal(timing['GPU river'].p50, 2)
  assert.throws(() => sample(hidden), /Invalid isolated/)
  assert.throws(() => sample(drawn, { ...hidden, gpu: { river: 1 } }), /Unexpected river/)
  assert.throws(() => sample(drawn, { ...hidden, gpu: { scene: 1 } }), /Unexpected isolated/)
  assert.throws(() => sample(drawn, { ...drawn, gpu: {} }), /Unexpected isolated/)
  assert.throws(() => sample(drawn, { ...drawn, gpu: { river: 0 } }), /Invalid isolated/)
  assert.deepEqual(isolatedSamples([hidden], 'none'), {})
  assert.throws(() => isolatedSamples([drawn], 'none'), /Unexpected isolated/)
})
