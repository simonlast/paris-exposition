import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/plants/treeCrown.ts', import.meta.url), 'utf8')
function text(name) {
  const from = source.indexOf(`const ${name} = \``) + `const ${name} = \``.length
  return source.slice(from, source.indexOf('`\n', from)).replace(/\$\{[^}]*\}/g, '0.')
}
/** The names that are made twice at the outermost level. A card refuses such a program. */
function twice(glsl) {
  const seen = new Set()
  const again = []
  let depth = 0
  for (const line of glsl.split('\n')) {
    const code = line.split('//')[0]
    let made = depth
      ? ''
      : (/^\s*(?:const )?(?:float|int|bool|[iub]?vec[234]|mat[234])\s+(.*)/.exec(code)?.[1] ?? '')
    while (/[([][^()[\]]*[)\]]/.test(made)) made = made.replace(/[([][^()[\]]*[)\]]/g, '')
    for (const part of made.split(',')) {
      const name = /^\s*(\w+)/.exec(part)?.[1]
      if (name && seen.has(name)) again.push(name)
      if (name) seen.add(name)
    }
    depth += code.split('{').length - code.split('}').length
  }
  return { again, seen }
}

test('No name is made twice where a tree puts its leaves together from several texts', () => {
  for (const parts of [
    ['leafBegin', 'nodding', 'leafEnd', 'begin'],
    ['leafBegin', 'leafEnd'],
  ]) {
    const { again, seen } = twice(parts.map(text).join(''))
    assert.ok(seen.has('twig') && seen.has('transformed'), 'The texts have moved')
    assert.deepEqual(again, [], parts.join(' + '))
  }
})
