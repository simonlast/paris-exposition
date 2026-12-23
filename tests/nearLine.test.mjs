import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { nearLine } from '../src/ground/nearLine.ts'

test('The written-out distance to a line is the true one', () => {
  const line = [
    [-262.5, -352],
    [-248.7, -142],
    [-246.2, -119],
    [-233, -26],
  ]
  const vec2 = (x, z) => [x, z]
  const stretch = ([x, z], [a, b], [u, v], over) => {
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) * over))
    return (x - a - t * u) ** 2 + (z - b - t * v) ** 2
  }
  const near = Function('p', 'vec2', 'stretch', 'min', 'sqrt', 'return ' + nearLine('stretch', 'p', line))
  for (let k = 0; k < 400; k++) {
    const p = [-270 + ((k * 7.3) % 45), -360 + ((k * 13.7) % 340)]
    let least = Infinity
    for (let i = 1; i < line.length; i++)
      for (let t = 0; t <= 1; t += 1 / 4000)
        least = Math.min(
          least,
          Math.hypot(
            p[0] - line[i - 1][0] - t * (line[i][0] - line[i - 1][0]),
            p[1] - line[i - 1][1] - t * (line[i][1] - line[i - 1][1]),
          ),
        )
    assert.ok(Math.abs(near(p, vec2, stretch, Math.min, Math.sqrt) - least) < 0.03, p.join())
  }
})

test('No ground shader holds an array of points', () => {
  for (const folder of ['../src/ground/', '../src/backdrop/'])
    for (const name of readdirSync(new URL(folder, import.meta.url)).filter((f) => f.endsWith('.ts')))
      assert.doesNotMatch(
        readFileSync(new URL(folder + name, import.meta.url), 'utf8'),
        /=\s*vec[234]\[\w*\]\(/,
        name + ': write it out with nearLine',
      )
})
