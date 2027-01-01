import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

// What lies on a layer that the visitor's camera doesn't draw is missing in the fair, and no count of
// missing shapes tells it. The arch of the Pont Alexandre III was gone that way.
test('the visitor sees every layer on which something stands', () => {
  const files = readdirSync('src', { recursive: true }).filter((name) => name.endsWith('.ts'))
  const used = new Set()
  for (const name of files) {
    const text = readFileSync(`src/${name}`, 'utf8')
    for (const [, layer] of text.matchAll(/layers\.set\((\w+)\)/g)) used.add(layer)
  }
  // The loop over the bridge's iron sets what stands in this list.
  const iron = readFileSync('src/places/bridge/bridgeIron.ts', 'utf8').match(
    /castingLayers = \[([\s\S]*?)\] as const/,
  )[1]
  for (const [, layer] of iron.matchAll(/'\w+', (\w+)\]/g)) used.add(layer)
  // These two are for the sun and for mirrors alone. What lies on them stands there once more for the eye.
  for (const name of ['layer', 'skyline', 'sunOnly', '0']) used.delete(name)
  const world = readFileSync('src/app/world.ts', 'utf8')
  const seen = new Set(
    [...world.matchAll(/^\s*camera\.layers\.enable\((\w+)\)/gm)].map(([, name]) => name),
  )
  assert.ok(used.has('underBridge') && used.has('closeCity'))
  assert.deepEqual(
    [...used].filter((name) => !seen.has(name)),
    [],
  )
})
