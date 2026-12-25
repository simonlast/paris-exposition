import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shop } from '../src/places/south/goldscheiderSites.ts'
import { room } from '../src/places/south/goldscheiderWindow.ts'

test('The room behind the glass lies inside the hall', () => {
  assert.ok(room.half < shop.half - 0.3)
  assert.ok(room.back > -shop.hall + 0.5)
  assert.ok(room.ceiling < 5.6)
})
