import assert from 'node:assert/strict'
import test from 'node:test'
import { readFirst, writeFirst } from '../../src/marquetry/first.ts'

const steps = new Map([
  [7, [0, 3, 4]],
  [9, [1]],
])
const block = (n) => new Uint8Array(3000).fill(n)
const file = writeFirst(
  steps,
  [
    { where: 7, step: 3, bytes: block(1) },
    { where: 9, step: 1, bytes: block(2) },
    { where: 7, step: 0, bytes: block(3) },
  ],
  (bytes) => bytes,
  5000,
)

test('The file of the first view tells where each step lies, and has them in their order', async () => {
  const { steps: some, lies, part, whole } = await readFirst(new Blob([file]).stream())
  await whole
  assert.deepEqual(some, steps)
  // The last of the three is not in there.
  assert.deepEqual(
    lies,
    new Map([
      [7, { part: [1, 0, -1], from: [0, 0, 0] }],
      [9, { part: [0], from: [3000] }],
    ]),
  )
  const first = await part(0)
  assert.equal(first.length, 6000)
  assert.deepEqual(first.slice(3000), block(2))
  assert.deepEqual(await part(1), block(3))
})

test('The first view is read while its file still comes', async () => {
  const open = () => {
    let line
    const stream = new ReadableStream({ start: (c) => void (line = c) })
    return { line, coming: readFirst(stream, 50) }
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

test('A file that is full leaves out what is missed least, and tells that it comes last', async () => {
  const all = [3, 0, 4].map((step) => ({ where: 7, step, bytes: block(step) }))
  const short = writeFirst(new Map([[7, [0, 3, 4]]]), all, (bytes) => bytes, 3000, 5000)
  const { lies, part, whole } = await readFirst(new Blob([short]).stream())
  await whole
  assert.deepEqual(lies.get(7).part, [1, 0, 2])
  assert.deepEqual(await part(1), block(0))
  assert.equal(part(2), undefined)
})
