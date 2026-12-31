import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'

const src = resolve(import.meta.dirname, '../src')
const read = new Map()
/** What a file imports for more than its types, and which workers it starts. */
function partsOf(file) {
  let parts = read.get(file)
  if (parts) return parts
  const text = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')
  const at = (name) =>
    [name, name + '.ts', join(name, 'index.ts')]
      .map((name) => resolve(dirname(file), name))
      .find((name) => /\.ts$/.test(name) && existsSync(name))
  const all = (pattern) => [...text.matchAll(pattern)].map(([, name]) => at(name)).filter(Boolean)
  read.set(
    file,
    (parts = {
      needs: all(
        /(?:^|[;\n])\s*(?:import|export)\s(?!type\b)[^'"`;]*?from\s*['"](\.[^'"]+)['"]/g,
      ).concat(
        all(/\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g),
        all(/(?:^|\n)import\s*['"](\.[^'"]+)['"]/g),
      ),
      starts: all(/new URL\(\s*['"](\.[^'"]+\.worker\.ts)['"]/g),
    }),
  )
  return parts
}
/** The workers that something starts, itself or by what it imports. */
function startedBy(file) {
  const seen = new Set([file]),
    starts = new Set()
  for (const one of seen) {
    const parts = partsOf(one)
    for (const next of parts.needs) seen.add(next)
    for (const worker of parts.starts) starts.add(worker)
  }
  return starts
}

test('No two workers start each other, as the site cannot be built then', () => {
  const workers = readdirSync(src, { recursive: true })
    .filter((name) => name.endsWith('.worker.ts'))
    .map((name) => join(src, name))
  assert.ok(workers.length > 5)
  const starts = new Map(workers.map((worker) => [worker, startedBy(worker)]))
  assert.ok(
    [...starts.values()].some(({ size }) => size),
    'it finds none at all',
  )
  for (const [worker, others] of starts)
    for (const other of others)
      if (other !== worker)
        assert.ok(!starts.get(other)?.has(worker), `${worker} and ${other} start each other`)
})
