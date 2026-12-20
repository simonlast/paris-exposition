import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { installProbe } from './renderProbe.mjs'

for (const mode of [undefined, 'whole', 'none', 'scene', 'contact']) {
  test('Render probe · ' + (mode ?? 'default passes'), () => {
    // Exercise the standalone function that Playwright serializes into the page.
    let tick = 0,
      issued = 0,
      ready = 0,
      active = null
    const window = {},
      deleted = []
    runInNewContext(`(${installProbe})(mode)`, { window, mode, performance: { now: () => ++tick } })
    const probe = window.renderProbe
    const gl = {
      QUERY_RESULT_AVAILABLE: 1,
      QUERY_RESULT: 2,
      getExtension: () => ({ TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 }),
      getParameter: () => false,
      createQuery: () => ++issued,
      beginQuery(target, id) {
        assert.equal(target, 3)
        assert.equal(active, null, 'overlapping elapsed queries')
        active = id
      },
      endQuery() {
        assert.ok(active)
        active = null
      },
      getQueryParameter(id, key) {
        if (key === this.QUERY_RESULT_AVAILABLE) return id <= ready
        assert.ok(id <= ready, 'synchronous read of pending timer')
        return id * 1e6
      },
      deleteQuery: (id) => deleted.push(id),
    }
    const whole = mode === 'whole'
    probe.begin('setup')
    probe.end()
    for (let i = 0; i < 2; i++) {
      probe.frame()
      assert.equal(!!active, whole && i > 0)
      probe.begin('scene', gl)
      probe.end()
      assert.equal(!!active, whole)
      probe.begin('contact', gl)
      probe.end()
      probe.present(14, 160)
      assert.equal(active, null)
    }
    assert.equal(issued, !mode ? 4 : mode === 'none' ? 0 : 2)
    assert.equal(probe.read().pending, issued)
    ready = issued
    const report = structuredClone(probe.read())
    assert.equal(report.pending, 0)
    assert.equal(report.frames.length, 2)
    assert.equal(report.startup.setup, 1)
    assert.deepEqual(
      deleted,
      Array.from({ length: issued }, (_, i) => i + 1),
    )
    for (const [i, frame] of report.frames.entries()) {
      assert.deepEqual(frame.cpu, { scene: 1, contact: 1 })
      assert.equal(frame.submit, 5)
      assert.deepEqual(
        frame.gpu,
        !mode
          ? { scene: i * 2 + 1, contact: i * 2 + 2 }
          : mode === 'none'
            ? {}
            : { [whole ? 'frame' : mode]: i + 1 },
      )
    }
  })
}
