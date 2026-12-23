import { markOf } from '/src/marquetry/library.ts'

// A description, and behind it the lists.
function pack(job, places) {
  const lists = []
  let size = 0
  const text = JSON.stringify({ job, places: Float32Array.from(places), mark: markOf(job) }, (_, v) => {
    if (!ArrayBuffer.isView(v)) return v
    const start = size
    const rest = -v.byteLength & 7
    lists.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), new Uint8Array(rest))
    size += v.byteLength + rest
    return { kind: v.constructor.name, start, length: v.length }
  })
  const head = new TextEncoder().encode(text)
  // One list and not a Blob: a browser puts aside only so many bytes of those.
  const all = new Uint8Array(4 + head.length + size)
  new DataView(all.buffer).setUint32(0, head.length, true)
  all.set(head, 4)
  let to = 4 + head.length
  for (const part of lists) {
    all.set(part, to)
    to += part.length
  }
  return all
}

// Opens the page and hands over every shape that it looks for in the library. It stops as
// soon as it knows them all, before anything is drawn.
export async function handOver() {
  const none = () => {}
  const waiting = []
  await new Promise((resolve, reject) => {
    window.renderProbe = {
      begin: none,
      end: none,
      frame: none,
      present: none,
      unseen: true,
      find(job, places) {
        waiting.push([job, places()])
        return { head: new Uint32Array(0), source: none }
      },
      set joined(_) {
        resolve()
        throw Error('All shapes are known')
      },
    }
    // It looks for the probe as it loads.
    import('/src/world.ts').then(({ world }) => world(document.querySelector('#view'))).catch(reject)
  })
  const failed = []
  const hand = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const answer = await fetch('/shape', { method: 'POST', body: pack(...next) })
      if (!answer.ok) failed.push(await answer.text())
    }
  }
  await Promise.all([hand(), hand(), hand(), hand()])
  return failed
}
