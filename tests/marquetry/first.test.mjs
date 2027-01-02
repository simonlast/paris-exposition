import assert from 'node:assert/strict'
import test from 'node:test'
import { readParts } from '../../src/marquetry/first.ts'

const block = (n, size) => new Uint8Array(size).fill(n)
const parts = [block(2, 6000), block(3, 3000)]
const text = new TextEncoder().encode(
  JSON.stringify({ holds: 'two', parts: parts.map(({ length }) => length) }),
)
const file = new Uint8Array(
  Buffer.concat([new Uint8Array(Uint32Array.of(text.length).buffer), text, ...parts]),
)

test('A file of parts tells what it has, and then has them in their order', async () => {
  const { told, part, whole } = await readParts(new Blob([file]).stream())
  await whole
  assert.equal(told.holds, 'two')
  assert.deepEqual(await part(0), parts[0])
  assert.deepEqual(await part(1), parts[1])
})

test('It is read while it still comes', async () => {
  const open = () => {
    let line
    const stream = new ReadableStream({ start: (c) => void (line = c) })
    return { line, coming: readParts(stream, 50) }
  }
  const { line, coming } = open()
  for (let at = 0; at < file.length - 1000; at += 700)
    line.enqueue(file.slice(at, Math.min(at + 700, file.length - 1000)))
  const { part, whole } = await coming
  assert.equal((await part(0)).length, 6000)
  // The line falls silent. Nobody waits for ever.
  assert.equal(await part(1), undefined)
  await whole
  assert.equal(part(9), undefined)
  // It breaks off.
  const other = open()
  other.line.enqueue(file.slice(0, -10))
  other.line.close()
  assert.equal(await (await other.coming).part(1), undefined)
})
