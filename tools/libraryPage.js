import { Box3, BufferAttribute, BufferGeometry, Matrix4 } from 'three'
import { fourthIsOne, plainNumbers } from '/src/geometry/numbers.ts'
import stored from 'virtual:shapes'
import { markOf } from '/src/marquetry/library.ts'
import { gistOf, mannerOf, wayOf } from '/src/marquetry/apart.ts'
import { Packer } from '/src/loading/workshop/pack.ts'
import { stretches, toNumbers } from '/src/renderer/keep.ts'

// A description, and behind it the lists.
function pack(what) {
  const lists = []
  let size = 0
  const text = JSON.stringify(what, (_, v) => {
    // As tools/shapes.mjs has it, which JSON does not know.
    if (v === Infinity) return 'Infinity'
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
async function send(path, what) {
  const body = pack(what)
  const answer = await fetch(path, { method: 'POST', body })
  tidy(body.length)
  if (!answer.ok) throw Error(await answer.text())
  return answer.json()
}
// The copies that are sent add up to several times the fair, and a browser is in no hurry
// to clear them away.
let sent = 0
function tidy(bytes) {
  sent += bytes
  if (sent < 3e8) return
  sent = 0
  globalThis.gc?.()
}
const arraysOf = (lists) => lists.map(({ array }) => array)
const listsOf = (g) => [...Object.values(g.attributes), ...(g.index ? [g.index] : [])]

// Opens the page and hands over every shape that it looks for in the library. It stops as
// soon as it knows them all, before anything is drawn. Then it hands over the finished
// shapes that it was built from, without the numbers that nothing but the cutting has read.
export async function handOver() {
  const none = () => {}
  const pictures = [],
    decode = window.createImageBitmap
  window.createImageBitmap = async (...from) => {
    const picture = await decode(...from)
    pictures.push(picture)
    return picture
  }
  const waiting = [],
    results = []
  // For a trial, only shapes with a copy between these: across and along, from and to.
  const only = new URLSearchParams(location.search).get('only')?.split(',').map(Number)
  function inside({ numbers }, places) {
    if (!only) return true
    const { array, size } = numbers.find(({ name }) => name === 'position')
    const box = new Box3().setFromArray(size === 3 ? array : array.filter((_, i) => i % size < 3))
    for (let i = 0; i < places.length; i += 16) {
      const { min, max } = box.clone().applyMatrix4(new Matrix4().fromArray(places, i))
      if (max.x > only[0] && max.z > only[1] && min.x < only[2] && min.z < only[3]) return true
    }
    return false
  }
  // The numbers that somebody needs, by the list they are in.
  const needed = new Set(),
    watched = new Set()
  // Lists that a builder wrote into, as they were before.
  const before = new Map()
  // The large faces of shapes, by the lists that they were found in.
  const walls = []
  let building = true
  // Simpler versions that nobody draws, and the shapes that they are versions of.
  const unread = []
  // Lists that were written in other numbers, and the ones they were written from. Pieces are
  // cut from those, but the page can go back to the first.
  const from = new Map()
  const firstOf = (array) => (watched.has(from.get(array)) ? from.get(array) : array)
  const seen = new WeakSet()
  function asItWas(array) {
    if (!before.has(array)) before.set(array, array.slice())
  }
  function watch(a) {
    if (seen.has(a)) return
    seen.add(a)
    let { array } = a
    watched.add(array)
    // Its kind stays known, so that alone is no reason either.
    const shown = new Proxy(array, {
      get(of, key) {
        if (key === 'constructor') return of.constructor
        needed.add(of)
        if (/^(buffer|set|fill|sort|reverse|copyWithin|subarray)$/.test(String(key))) asItWas(of)
        const v = Reflect.get(of, key, of)
        return typeof v === 'function' ? v.bind(of) : v
      },
      set(of, key, v) {
        needed.add(of)
        asItWas(of)
        of[key] = v
        return true
      },
    })
    Object.defineProperty(a, 'array', {
      configurable: true,
      enumerable: true,
      get: () => (building ? shown : array),
      set(to) {
        needed.add(array)
        array = to
      },
    })
  }
  const joined = await new Promise((resolve, reject) => {
    window.renderProbe = {
      begin: (stage) => {
        if (stage === 'joining') building = false
      },
      end: none,
      frame: none,
      present: none,
      unseen: true,
      unpacked(from, result, shapes) {
        const job = 'job' in from ? from.job : stored.find(({ url }) => url === from.url).jobs[from.at]
        // Bounds are kept beside a shape, so they are no reason to need its numbers.
        building = false
        for (const g of shapes) {
          if (!g.boundingBox) g.computeBoundingBox()
          if (!g.boundingSphere) g.computeBoundingSphere()
        }
        // As they arrive, since builders may give them more lists.
        const packer = new Packer()
        shapes.forEach((g, i) => {
          if (packer.add(g) === i) return
          // Its place counts, so one that is there twice comes twice.
          const twin = new BufferGeometry()
          for (const [name, a] of Object.entries(g.attributes)) twin.setAttribute(name, a)
          twin.setIndex(g.index)
          const { name, groups, drawRange, boundingBox, boundingSphere } = g
          packer.add(Object.assign(twin, { name, groups, drawRange, boundingBox, boundingSphere }))
        })
        // How pictures lie on them, which the page can't find out without the numbers.
        const laid = shapes.map((g) =>
          Object.keys(g.attributes).flatMap((name) => {
            const list = /^uv\d?$/.test(name) && stretches(g, name)
            return list ? [[name, toNumbers(list)]] : []
          }),
        )
        results.push({ result, packer, laid, job: Math.min(job ?? 1e9, 1e9) })
        new Set(shapes.flatMap(listsOf)).forEach(watch)
        building = true
      },
      aside(read) {
        const was = building
        building = false
        const answer = read()
        building = was
        return answer
      },
      walls(position, index, corners) {
        const was = building
        building = false
        walls.push([position.array, index?.array, corners])
        building = was
      },
      turned(a, to) {
        const was = building
        building = false
        // It may be written anew more than once, and the first one is what the page has.
        from.set(to.array, firstOf(a.array))
        // From here on, whoever reads it needs the first one.
        watch(to)
        building = was
      },
      whole: (g) => listsOf(g).forEach(({ array }) => needed.add(array)),
      spare: (g, firsts) =>
        unread.push([listsOf(g), firsts.map(({ attributes }) => attributes.position)].map(arraysOf)),
      find(job, places) {
        const all = places()
        if (inside(job, all)) waiting.push([job, all])
        return { head: new Uint32Array(0), source: none }
      },
      set joined(all) {
        resolve(all)
        throw Error('All shapes are known')
      },
    }
    // It looks for the probe as it loads.
    import('/src/app/world.ts').then(({ world }) => world(document.querySelector('#view'))).catch(reject)
  })
  // What was not joined is drawn from its own numbers.
  let scene = joined.groups[0].mesh
  while (scene.parent) scene = scene.parent
  scene.traverse(({ geometry }) => {
    if (geometry)
      for (const a of listsOf(geometry))
        needed.add(a.isInterleavedBufferAttribute ? a.data.array : a.array)
  })
  const later = scene.userData.later ?? []
  scene = undefined
  // Nor is what joins the scene only when somebody comes near, such as a meadow.
  for (const geometry of later) for (const { array } of listsOf(geometry)) needed.add(array)
  // From here on only the shapes matter. The pictures are 2 GB.
  pictures.forEach((picture) => picture.close())
  const failed = [],
    pieces = [],
    // The lists of what stays whole.
    whole = new Set()
  const hand = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [job, places] = next
      const mark = markOf(job)
      const all = [...job.numbers.map(({ array }) => array), ...(job.index ? [job.index] : [])]
      try {
        const { cut } = await send('/shape', { job, places: Float32Array.from(places), mark })
        if (cut) pieces.push({ job, mark })
        else all.forEach((array) => whole.add(firstOf(array)))
      } catch (error) {
        failed.push(error.message)
        all.forEach((array) => whole.add(firstOf(array)))
      }
    }
  }
  await Promise.all([hand(), hand()])
  // Whoever wants one place alone, or only the shapes, opens a page that builds every shape by itself.
  if (only || new URLSearchParams(location.search).has('shapes')) return failed
  for (const array of [...needed, ...whole]) needed.add(array).add(firstOf(array))
  const placeOf = ({ numbers }) => firstOf(numbers.find(({ name }) => name === 'position').array)
  const byPlace = Map.groupBy(pieces, ({ job }) => placeOf(job))
  // A shape can be given another list on the way, but not other corners.
  const packs = results.map(({ packer }) => new Set(packer.pack.arrays.map(({ array }) => array)))
  const packOf = new Map(packs.flatMap((pack) => [...pack].map((array) => [array, pack])))
  const keeps = (job, has) => has(placeOf(job)) && (!job.index || has(job.index))
  for (const { job } of pieces) {
    const lists = [...job.numbers.map(({ array }) => firstOf(array)), ...(job.index ? [job.index] : [])]
    const pack = packOf.get(placeOf(job))
    if (!keeps(job, (array) => pack?.has(array))) lists.forEach((array) => needed.add(array))
  }
  const cutFrom = new Set(
    pieces.flatMap(({ job }) => [...job.numbers.map(({ array }) => firstOf(array)), job.index]),
  )
  // If a shape stays whole after all, the page draws its versions as well.
  for (const [lists, firsts] of unread)
    for (const array of lists.map(firstOf))
      if (firsts.every((first) => !whole.has(firstOf(first)))) cutFrom.add(array)
      else needed.add(array)
  // Some versions of plants are neither read nor cut nor drawn: only the old way to draw has
  // a use for them. Any other shape like that may still be wanted later.
  const spare = (array, kind) =>
    watched.has(array) && !needed.has(array) && (cutFrom.has(array) || kind === 'plants')
  while (results.length) {
    const { result, packer, laid, job } = results.pop()
    const { arrays } = packer.pack
    // Two lists of the same numbers become one, so that it is clear which one was cut.
    const id = new Map()
    const alike = (a, b) => a.size === b.size && !a.normalized === !b.normalized && !a.half === !b.half
    const first = arrays.map((a, i) => {
      const known = id.get(a.array)
      if (known === undefined) id.set(a.array, i)
      else if (alike(arrays[known], a)) return known
      // Read in two ways, so it is not clear which. Then its numbers come along.
      else needed.add(a.array)
      return i
    })
    for (const s of packer.pack.shapes) {
      s.attributes = s.attributes.map(([name, i]) => [name, first[i]])
      if (s.index >= 0) s.index = first[s.index]
    }
    const ways = []
    const own = arrays
      .flatMap(({ array }) => byPlace.get(array) ?? [])
      .filter(({ job }) => keeps(job, (array) => id.has(array)))
      .map(({ job: { numbers, index, from, count, scale, massed, layout }, mark }) => {
        const way = wayOf(massed, layout)
        if (!ways.includes(way)) ways.push(way)
        const here = ({ array }) => id.has(firstOf(array))
        const lists = numbers.filter(here).map(({ name, array }) => [name, id.get(firstOf(array))])
        const other = numbers.filter((a) => here(a) && firstOf(a.array) !== a.array)
        const added = numbers.filter((a) => !here(a)).map((a) => [a.name, gistOf(a)])
        return {
          lists,
          ...(other.length && {
            turned: Object.fromEntries(other.map((a) => [a.name, mannerOf(a)])),
          }),
          ...(added.length && { added: Object.fromEntries(added) }),
          index: index ? id.get(index) : -1,
          from,
          count,
          scale,
          way: ways.indexOf(way),
          mark,
        }
      })
    packer.pack.arrays = arrays.map((a, i) => {
      const { array, size } = a
      if (first[i] !== i) return { ...a, array: new array.constructor(0) }
      if (!spare(array, result.kind)) return { ...a, array: before.get(array) ?? array }
      const fits =
        array instanceof Float32Array && size === 3 && array.every((v) => Math.abs(v) < 1.0001)
      const plain = size === 4 && plainNumbers(new BufferAttribute(array, size, a.normalized))
      const full = !!plain && !a.half && fourthIsOne(plain)
      return { ...a, array: new array.constructor(0), empty: [array.length / size, fits, full] }
    })
    const empty = new Set(packer.pack.arrays.flatMap(({ empty }, i) => (empty ? [i] : [])))
    const wanted = own.filter(
      ({ lists, index }) => empty.has(index) || lists.some(([, i]) => empty.has(i)),
    )
    const known = new Set()
    const lies = packer.pack.shapes.flatMap(({ attributes, index }, i) => {
      const id = Object.fromEntries(attributes)
      return laid[i].flatMap(([name, told]) => {
        const lists = [id.position, index, id[name]]
        if (!lists.some((i) => empty.has(i)) || known.has(lists.join())) return []
        known.add(lists.join())
        return [[...lists, told]]
      })
    })
    const large = [],
      told = new Set()
    for (const [position, index, corners] of walls) {
      const lists = [id.get(firstOf(position)), index ? id.get(index) : -1]
      if (lists.includes(undefined) || !lists.some((i) => empty.has(i)) || told.has(lists.join()))
        continue
      told.add(lists.join())
      if (corners.length) packer.pack.arrays.push({ array: corners, size: 3, normalized: false })
      large.push([...lists, corners.length ? packer.pack.arrays.length - 1 : -1])
    }
    const pack = { ...packer.pack, pieces: wanted, ways, laid: lies, walls: large }
    await send('/lean', { result: { ...result, pack }, job })
  }
  return failed
}
