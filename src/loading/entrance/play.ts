import { cardOf } from './card.ts'
import { fit, type Size } from './size.ts'
export { seenBy } from './eye.ts'
export { eyeAt } from './stand.ts'
import type { Done, Entrance, Pictured, Raw, Square, Work } from './entrance.ts'

/**
 * Loads the entrance and draws it on a canvas. `tell` hears of each step. A tool may `change` what
 * the card is told. The picture has `size` dots, or as many as when it was written down.
 */
export async function play(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  { url, files }: { url: (name: string) => string; files: (name: string) => string },
  tell: (what: string) => void = () => {},
  {
    most = 16,
    hands = Math.min(8, Math.max(2, (navigator.hardwareConcurrency ?? 4) - 2)),
    change = (_: Entrance) => {},
    size = undefined as Size | undefined,
  } = {},
) {
  const unzipped = async (name: string) =>
    new Response((await fetch(url(name))).body!.pipeThrough(new DecompressionStream('gzip')))
  const numbers = unzipped('entrance.data.gz').then((r) => r.arrayBuffer())
  const asked = navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const told: Entrance = await (await unzipped('entrance.json.gz')).json()
  change(told)
  fit(told, size ?? [told.canvas.width, told.canvas.height])
  tell('told')
  const work: Work[] = told.groups.map(([from, many], group) => ({
    ...{ group, url: new URL(url('entrance.bin'), location.href).href, from, many },
    puts: told.puts.filter((p): p is Raw => 'in' in p && p.in[0] === group),
  }))
  told.files.forEach((name, file) => {
    const from = new URL(files(name), location.href).href
    const square = told.puts.find((p): p is Square => 'square' in p && p.square === file)
    if (square) work.push({ square, url: from })
    else
      work.push({
        ...{ file, url: from },
        puts: told.puts.filter((p): p is Pictured => 'file' in p && p.file === file),
      })
  })
  // What comes before there is a card waits here.
  let take = (done: Done) => void early.push(done)
  const early: Done[] = []
  const left = work.values()
  const unpacked = Promise.all(
    Array.from({ length: hands }, async () => {
      const worker = new Worker(new URL('./unpack.worker.ts', import.meta.url), { type: 'module' })
      for (const one of left) {
        worker.postMessage(one)
        const done = await new Promise<Done>((done, fail) => {
          worker.onmessage = ({ data }) => done(data)
          worker.onerror = ({ message }) => fail(Error(message))
        })
        take(done)
      }
      worker.terminate()
    }),
  )
  const adapter = await asked
  // A card that can do less than the one it was written down on draws the pictures of the entrance.
  const lacks = told.features.filter((f) => !adapter?.features.has(f))
  if (!adapter || lacks.length) throw Error(`This card lacks ${lacks.join(', ') || 'WebGPU'}`)
  const limits: Record<string, number> = {}
  for (const [name, own] of Object.entries(told.limits)) {
    const can = (adapter.limits as unknown as Record<string, number>)[name]
    if (can !== undefined && !/subgroup/i.test(name))
      limits[name] = name.startsWith('min') ? Math.max(own, can) : Math.min(own, can)
  }
  const device = await adapter.requestDevice({
    requiredFeatures: told.features as GPUFeatureName[],
    requiredLimits: limits,
  })
  const wrong: string[] = []
  device.addEventListener('uncapturederror', ({ error }) => {
    if (wrong.length < 20) wrong.push(error.message.slice(0, 400))
  })
  const { width, height, ...how } = told.canvas
  Object.assign(canvas, { width, height })
  const context = canvas.getContext('webgpu') as unknown as GPUCanvasContext
  context.configure({ device, ...how })
  tell('card')
  const card = cardOf(device, told, new Uint8Array(await numbers), () => context.getCurrentTexture())
  const ways = card.ways(most).then(() => tell('ways to draw'))
  const late: [Raw, Uint8Array<ArrayBuffer>][] = []
  take = (done) => {
    if ('map' in done) {
      for (const put of done.puts) card.paint(put, done.map)
      done.map.close()
    } else
      done.bytes.forEach((bytes, i) => {
        const put = done.puts[i]
        if (put.late) late.push([put, bytes])
        else card.put(put, bytes)
      })
  }
  early.splice(0).forEach(take)
  await unpacked
  for (const [put, bytes] of late) card.put(put, bytes)
  tell('handed over')
  await ways
  return { device, card, told, wrong }
}
