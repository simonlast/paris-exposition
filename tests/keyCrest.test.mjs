import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'
import { projectMesh, silhouette } from '../src/archive/scoring/projection.ts'

// Native dark onsets, measured in crest.py. A 20th-percentile top row
// in each strip ignores isolated subpixel spikes. A blade can merge with
// the pavilion or a staff, so allow the observed inter-view disagreement.
function checkTop(id, crop, strips, tolerance) {
  const match = matches.find((m) => m.id === id)
  const g = keyCasting()
  g.userData.marks = {}
  const pixels = silhouette(projectMesh(new T.Mesh(g), match, crop), crop)
  const { x, y, w, h } = crop
  for (const [a, b, observed] of strips) {
    const rows = []
    for (let col = a; col <= b; col++) {
      let r = 0
      while (r < h && !pixels[r * w + col - x]) r++
      rows.push(y + r)
    }
    rows.sort((u, v) => u - v)
    const delta = rows[Math.floor(0.2 * (b - a))] - observed
    assert.ok(Math.abs(delta) <= tolerance, `${id} crest ${a}–${b} offset ${delta}px`)
  }
}

test('Western crest keeps the compact dark silhouette in both 1925 views', () => {
  checkTop(
    '751',
    { width: 8470, height: 6167, x: 3015, y: 2530, w: 125, h: 240 },
    [
      [3037, 3048, 2643],
      [3056, 3063, 2643],
      [3073, 3084, 2665],
      [3099, 3111, 2649],
    ],
    18,
  )
  checkTop(
    'A73764X',
    { width: 2560, height: 1899, x: 365, y: 842, w: 75, h: 96 },
    [
      [384, 393, 889],
      [397, 405, 885],
      [411, 419, 890],
    ],
    8,
  )
})
