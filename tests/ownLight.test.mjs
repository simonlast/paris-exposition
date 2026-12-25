import assert from 'node:assert/strict'
import test from 'node:test'
import { comparisonViews } from '../src/archive/matches.ts'
import { parisLight } from '../src/light/parisLight.ts'

// Rooms take what the walk lets in, and the night plates have lamps of their own.
const without = new Set(
  'A46182S A47229S A47232S A47239S A47240S A47655S pc-bridge-end-night pc-esplanade-night pc-esplanade-night-2 pc-fountain-avenue'.split(
    ' ',
  ),
)
// Not dated closer than 1925.
const waiting = new Set(['CNAM-II-12', 'CNAM-II-25'])
test('every outdoor comparison has a light of its own', () => {
  const walk = parisLight('walk')
  const same = ({ sun, haze }) => sun.distanceTo(walk.sun) < 1e-6 && haze === walk.haze
  const missing = comparisonViews
    .map(({ id }) => id)
    .filter((id) => !without.has(id) && !waiting.has(id) && same(parisLight(id)))
  assert.deepEqual(
    missing,
    [],
    'Give each of these an entry in src/light/parisLight.ts, or it takes the morning sun of the walk',
  )
})
