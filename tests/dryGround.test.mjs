import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
const numbers = (text) => [...text.matchAll(/(?<![\w.])\d*\.?\d+/g)].map(Number)

// It has not rained for days: only fountains, basins and the river are wet
// (Simon, 23 December 2026). Dry stone, sand and asphalt scatter light.
const driest = 0.8

test('No finish of the ground is smoother than dry stone, sand or asphalt', () => {
  const mineral = read('renderer/mineral.ts')
  const set = [...mineral.matchAll(/groundRough=([^;]+);/g)].map((m) => m[1])
  assert.ok(set.length > 8)
  for (const value of set) {
    // The steel of tram rails is worn bright. The stones between them are not.
    const rail = value.match(/^mix\(([\d.]+),[\d.]+,way\.x\)$/)
    for (const n of rail ? [Number(rail[1])] : numbers(value)) assert.ok(n >= driest, value)
  }
  for (const path of [
    'ground/loose.ts',
    'ground/masonry.ts',
    'ground/ground.ts',
    'places/city/city.ts',
  ]) {
    const text = read(path)
    const set = [...text.matchAll(/roughness(?:: |Factor=)([\d.]+)/g)].map((m) => Number(m[1]))
    assert.ok(set.length > 0, path)
    for (const n of set) assert.ok(n >= driest, `${path} ${n}`)
  }
})

test('Swept street stones are nearly as pale as dusty ones, so none look damp', () => {
  const dust = numbers(read('ground/dust.ts').match(/dustTone=vec3\(([^)]+)\)/)[1])
  const setts = read('ground/settStones.ts')
  const bare = numbers(setts.match(/vec3 bare=vec3\(([^)]+)\)/)[1])
  const pale = Number(setts.match(/pale=dustTone\*mix\(([\d.]+),/)[1])
  assert.doesNotMatch(setts, /bare\*=/)
  bare.forEach((tone, i) => assert.ok(tone / (dust[i] * pale) > 0.7))
  // Inside the main gate too. Its white stones are worn one by one, never a dark patch.
  const [grey, film] = ['bare', 'pale'].map((of) =>
    numbers(setts.match(new RegExp(`${of}=mix\\(${of},vec3\\(([^)]+)\\)`))[1]),
  )
  grey.forEach((tone, i) => assert.ok(tone / film[i] > 0.7))
})
