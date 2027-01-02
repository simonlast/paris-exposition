import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { layOut, markOf, openLibrary } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const jobs = [1, 9].map((r) => prepare(new T.IcosahedronGeometry(r, 24)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const laid = layOut(
  jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [40 * i, 0, 0], scale: 1 })),
  60000,
)
// As if every file but the first were packed in three blocks of half a megabyte.
const half = 2 ** 19
const blocks = laid.files.map((_, i) => (i ? [half, half, half] : []))
const soon = (ms = 100) => new Promise((done) => setTimeout(done, ms))
/** A file of the browser's that only this page can read. */
function inMemory() {
  let bytes = new Uint8Array(0)
  return {
    read: (to, { at }) => (
      to.set(bytes.subarray(at, at + to.length)),
      Math.min(to.length, bytes.length - at)
    ),
    write(from, { at }) {
      const more = new Uint8Array(Math.max(bytes.length, at + from.length))
      more.set(bytes)
      more.set(from, at)
      bytes = more
      return from.length
    },
    truncate: (size) => void (bytes = bytes.slice(0, size)),
    getSize: () => bytes.length,
    flush() {},
    close() {},
  }
}
const disk = {
  getDirectoryHandle: async () => ({
    getFileHandle: async () => ({ createSyncAccessHandle: async () => inMemory() }),
  }),
}
test('What is rough comes ahead in long parts, the first file first, and only while somebody looks', async (t) => {
  globalThis.self = { postMessage() {} }
  Object.defineProperty(navigator, 'storage', {
    value: { getDirectory: async () => disk },
    configurable: true,
  })
  // The shelf writes once a second, and its timers and ports would keep the test alive.
  const timers = []
  const every = globalThis.setInterval
  globalThis.setInterval = (...all) => (timers.push(every(...all)), timers.at(-1))
  t.after(() => timers.forEach(clearInterval))
  const ports = []
  const Channel = globalThis.MessageChannel
  globalThis.MessageChannel = class extends Channel {
    constructor() {
      super()
      ports.push(this.port1)
    }
  }
  t.after(() => ports.forEach((port) => port.close()))
  const asked = []
  globalThis.fetch = async (file, { headers }) => {
    if (!headers.Range) {
      asked.push(file)
      return new Response(new Uint8Array(4))
    }
    const [from, to] = headers.Range.match(/\d+/g).map(Number)
    asked.push([+file.slice(8), from, to + 1])
    await soon(5)
    return new Response(new Uint8Array(to + 1 - from), { status: 206 })
  }
  await import('../../src/marquetry/library.worker.ts')
  const tell = (data) => self.onmessage({ data })
  const first = new Uint8Array(Buffer.concat(laid.begin(blocks)))
  const { reach } = await openLibrary(async () => first)
  // Half of the files are rougher than this.
  const metres = reach[reach.length >> 1]
  tell({ files: laid.files.map((_, i) => `file:///${i}`), readers: [] })
  tell({ first })
  tell({ pause: true })
  tell({ ahead: metres, whole: ['file:///shade-1', 'file:///shade-2'] })
  await soon()
  assert.equal(asked.length, 0)
  tell({ pause: false })
  const parts = reach.flatMap((off, i) =>
    i && off >= metres
      ? [
          [i, 0, 2 * half],
          [i, 2 * half, 3 * half],
        ]
      : [],
  )
  const due = ['file:///shade-1', 'file:///shade-2', ...parts]
  for (let i = 0; i < 50 && asked.length < due.length; i++) await soon()
  await soon()
  assert.ok(parts.length >= 2 && parts.length < 2 * (reach.length - 1))
  assert.deepEqual(asked, due, 'nothing comes twice, and nothing finer')
})
