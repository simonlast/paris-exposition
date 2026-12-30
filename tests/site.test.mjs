import test from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'

// Drawn by themselves, never as copies.
const alone = [
  'src/renderer/images.ts',
  'src/renderer/river.ts',
  'src/places/south/pondWater.ts',
  'src/places/cours/pool.ts',
]

test('A finish finds its place in the world also when it is drawn as copies', () => {
  const wrong = globSync('src/**/*.ts')
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => !alone.includes(path) && path !== 'src/renderer/site.ts')
    .filter((path) => {
      const text = readFileSync(path, 'utf8')
      // Right behind #else, the line before has taken care of copies.
      return /(?<!#else\s*\w+\s*=\s*\(?\s*)modelMatrix\s*\*\s*vec4\(\s*(position|transformed)\b/.test(
        text,
      )
    })
  assert.deepEqual(wrong, [], 'Use siteOf from src/renderer/site.ts')
})
