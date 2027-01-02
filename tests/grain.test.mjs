import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

// src/renderer/grain.ts defines texture2D with two arguments. A third stops the whole finish from being
// made in WebGL, and WebGPU's translator leaves it out without a word.
test('no finish gives texture2D a third number', () => {
  const src = new URL('../src/', import.meta.url)
  const wrong = []
  for (const file of readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.ts'))) {
    const text = readFileSync(new URL(file, src), 'utf8')
    for (const { index } of text.matchAll(/\btexture2D\(/g)) {
      let depth = 1,
        commas = 0
      for (let i = index + 10; depth && i < text.length; i++) {
        if ('([{'.includes(text[i])) depth++
        else if (')]}'.includes(text[i])) depth--
        else if (text[i] === ',' && depth === 1) commas++
      }
      if (commas !== 1) wrong.push(`${file}:${text.slice(0, index).split('\n').length}`)
    }
  }
  assert.deepEqual(wrong, [])
})
