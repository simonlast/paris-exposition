import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import config from '../vite.config.mjs'

const marks = JSON.parse((await config({ command: 'build' })).define.__FILES__)

test('Every file the scene loads has an address that changes with its contents', () => {
  const asked = globSync('src/**/*.ts').flatMap((path) =>
    [...readFileSync(path, 'utf8').matchAll(/'\.\/([\w-]+\/[\w./-]+\.\w+)'/g)].map((m) => m[1]),
  )
  const files = asked.filter((path) => !path.startsWith('photos/') && existsSync('public/' + path))
  assert.ok(files.includes('city/houses.bin'))
  for (const path of files) assert.match(marks[path] ?? '', /^[0-9a-f]{10}$/, path)
  // Some addresses are put together from a name.
  for (const path of globSync('public/{bridge,paintings,sculpture}/**/*.*'))
    assert.ok(marks[path.slice(7).replaceAll('\\', '/')], path)
})
