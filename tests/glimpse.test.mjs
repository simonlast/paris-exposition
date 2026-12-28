import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { glimpse } from '../src/renderer/glimpse.ts'

// A card that answers when told to.
function water(shows) {
  const ready = new Set()
  let asked = []
  const gl = {
    createQuery: () => ({}),
    beginQuery(_, q) {
      ready.delete(q)
      asked.push(q)
    },
    endQuery() {},
    QUERY_RESULT_AVAILABLE: 1,
    getQueryParameter: (q, what) => (what === 1 ? ready.has(q) : shows),
  }
  const mesh = new T.Mesh()
  const looks = glimpse({ getContext: () => gl }, [mesh])
  const eye = new T.PerspectiveCamera()
  return {
    eye,
    looks,
    answer() {
      for (const q of asked) ready.add(q)
      asked = []
    },
    picture(x) {
      eye.position.set(x, 1.6, 0)
      const waits = looks.awaited(eye)
      const mirror = !waits && looks.likely(eye)
      looks.watch(eye)
      mesh.onBeforeRender()
      mesh.onAfterRender()
      looks.stop()
      return mirror
    },
  }
}

test('After a leap no mirror is drawn until the card has told whether any water shows', () => {
  for (const shows of [true, false]) {
    const { picture, answer } = water(shows)
    // Where one begins, nothing waits.
    assert.equal(picture(0), true)
    answer()
    assert.equal(picture(0.1), shows)
    // Walking on asks nobody to wait.
    assert.equal(picture(1), shows)
    assert.equal(picture(200), false)
    assert.equal(picture(200), false)
    answer()
    assert.equal(picture(200), shows)
  }
})

test('A card that never answers holds the mirror up for some pictures only', () => {
  const { picture } = water(true)
  picture(0)
  const drawn = Array.from({ length: 8 }, () => picture(100))
  assert.deepEqual(drawn, [false, false, false, false, false, true, true, true])
})
