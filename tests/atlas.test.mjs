import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { matches } from '../src/archive/matches.ts'

const folder = new URL('../research/atlas/', import.meta.url)
const read = (name) => readFileSync(new URL(name, folder), 'utf8')
const index = read('README.md')
test('The atlas reaches every registered camera and names a full-resolution source', () => {
  for (const { id } of matches)
    assert.ok(index.includes('(' + '../../public/photos/full/' + id + '.jpg)'), id)
})
test('Every atlas entry is reachable and local references resolve', () => {
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.md'))) {
    if (file !== 'README.md') assert.ok(index.includes('](' + file + ')'), file)
    for (const [, href] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (href.startsWith('https://')) continue
      const url = new URL(href, folder)
      assert.ok(statSync(url, { throwIfNoEntry: false })?.isFile(), file + ' → ' + href)
    }
  }
})
