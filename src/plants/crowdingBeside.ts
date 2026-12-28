import { each, long, read, type CrowdingAsk, type Growth, type Stand } from './crowding.ts'

const parts = 3
/**
 * Has workers find out how trees give way to each other. Gives what is there once all of it is, or
 * nothing where there are no workers. `waits` ends early if one fails.
 */
export function crowdingBeside(stands: Stand[]) {
  if (typeof Worker === 'undefined' || !stands.length) return
  const known = new Map<Stand['tree'], number>()
  const places = new Float64Array(each * stands.length)
  stands.forEach(({ matrix, tree }, i) => {
    if (!known.has(tree)) known.set(tree, known.size)
    places.set(matrix.elements, each * i)
    places[each * i + 16] = known.get(tree)!
  })
  const forms = [...known.keys()].map(({ radius, top, base, cover, leaves }) => {
    const { buffer, byteOffset } = leaves
    const some = new DataView(buffer.slice(byteOffset, byteOffset + read) as ArrayBuffer)
    return { radius, top, base, cover, leaves: some }
  })
  const came: Growth[] = []
  let lost = false
  for (let part = 0; part < parts; part++) {
    const worker = new Worker(new URL('./crowding.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<Growth>) => {
      came[part] = data
      worker.terminate()
    }
    worker.onerror = () => {
      lost = true
      worker.terminate()
    }
    worker.postMessage({ forms, places, part, parts } satisfies CrowdingAsk)
  }
  const whole = () => came.filter(Boolean).length === parts
  return {
    waits: () => !lost && !whole(),
    told: () => (whole() ? together(came) : undefined),
  }
}

/** One from its parts, as `growth` in crowding.ts gives them. */
export function together(some: Growth[]): Growth {
  const [{ blocks, of, share }] = some
  of.forEach((block, i) => {
    const own = some[block % some.length]
    if (!block || own === some[0]) return
    const [from, to] = [(block - 1) * long, block * long]
    blocks.set(own.blocks.subarray(from, to), from)
    share[i] = own.share[i]
  })
  return { blocks, of, share }
}
