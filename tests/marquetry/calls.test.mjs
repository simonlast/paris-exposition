import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'

// Marquetry stands in for WebGL2. A call it does not have stops the page, and only in the
// place that makes the call, so every call that is written anywhere must be there.
const own = 'src/marquetry/gl.ts'
const layer = readFileSync(own, 'utf8')
const offered = new Set([...layer.matchAll(/^ {4}(?:async )?([a-z]\w*)(?:: |\()/gm)].map((m) => m[1]))
// Written by a loop: one per size and kind of number.
for (const [, before, after] of layer.matchAll(/gl\[`(\w+)\$\{n\}([^`]*)`\] =/g))
  for (const size of [1, 2, 3, 4])
    for (const kind of after.includes('$') ? ['f', 'i', 'ui'] : [''])
      offered.add(before + size + after.replace(/\$\{\w+\}/, kind))
/** For packed pictures, which loaders unpack because Marquetry offers no such format, and live pages. */
const left = /^compressedTex|^texElementImage2D$/

const contexts =
  /\b(?:const|let)\s+(\w+)\s*(?::[^=\n]+)?=\s*[\w.]+\.getContext\(\)|\b(\w+): WebGL2RenderingContext/g
const callsOf = (text) => {
  const names = new Set([...text.matchAll(contexts)].map((m) => m[1] ?? m[2]))
  const direct = [...text.matchAll(/\bgetContext\(\)\.([a-z]\w*)\(/g)].map((m) => m[1])
  return new Set(
    [...names]
      .flatMap((name) =>
        [...text.matchAll(new RegExp(`\\b${name}\\.([a-z]\\w*)\\s*\\(`, 'g'))].map((m) => m[1]),
      )
      .concat(direct),
  )
}
const files = readdirSync('src', { recursive: true })
  .filter((f) => f.endsWith('.ts'))
  .map((f) => `src/${f}`)
  .filter((f) => f !== own)

test('every WebGL call of the scene is one that Marquetry has', () => {
  const missing = files.flatMap((f) =>
    [...callsOf(readFileSync(f, 'utf8'))]
      .filter((name) => !offered.has(name))
      .map((name) => `${f}: ${name}`),
  )
  assert.deepEqual(missing, [])
  // It does find them.
  assert.ok(files.some((f) => callsOf(readFileSync(f, 'utf8')).size))
})

test('every WebGL call of three.js is one that Marquetry has', () => {
  const text = readFileSync('node_modules/three/build/three.module.js', 'utf8')
  const calls = new Set([...text.matchAll(/\b_?gl\.([a-z]\w*)\s*\(/g)].map((m) => m[1]))
  assert.ok(calls.size > 80)
  assert.deepEqual(
    [...calls].filter((name) => !offered.has(name) && !left.test(name)),
    [],
  )
})
