import { clock, drawing, type Picture } from './drawing.ts'
import type { Ask } from './drawing.worker.ts'

// Would the walk be smoother if a worker drew it? The same valley is drawn on the page and in a
// worker, while the page is held up as it is when a place arrives. tools/proof/apart.mjs opens
// this page and turns the visitor with the mouse.
//   ?worker        draws in a worker
//   ?hold=5,40     the page is busy for 5 to 40 ms again and again, 0 for never
//   ?single=300    panes that are drawn one by one
//   ?width, height, trees, grass, houses, walkers, hidden
const asked = new URLSearchParams(location.search)
const number = (name: string, or: number) => Number(asked.get(name) ?? or)
const canvas = document.querySelector('canvas')!
const settings: [number, number, number, object, boolean] = [
  number('width', Math.round(innerWidth * devicePixelRatio)),
  number('height', Math.round(innerHeight * devicePixelRatio)),
  number('single', 300),
  Object.fromEntries(
    ['trees', 'grass', 'houses', 'walkers'].flatMap((k) => (asked.has(k) ? [[k, number(k, 0)]] : [])),
  ),
  !asked.has('hidden'),
]

async function onPage() {
  const drawn = await drawing(canvas, ...settings)
  return {
    turn: drawn.turn,
    take: async (): Promise<Picture[]> => drawn.take(),
    read: (): Promise<Uint8Array> => drawn.read(),
  }
}
async function inWorker() {
  const worker = new Worker(new URL('./drawing.worker.ts', import.meta.url), { type: 'module' })
  worker.onerror = (e) => console.error(e.message)
  const post = (ask: Ask, move: Transferable[] = []) => worker.postMessage(ask, move)
  const answer = <A>() =>
    new Promise<A>((done) => worker.addEventListener('message', (e) => done(e.data), { once: true }))
  const ready = answer<'ready'>()
  const own = canvas.transferControlToOffscreen()
  post({ canvas: own, settings }, [own])
  await ready
  return {
    turn: post,
    take: () => (post('take'), answer<Picture[]>()),
    read: () => (post('read'), answer<Uint8Array>()),
  }
}

const drawn = await (asked.has('worker') ? inWorker() : onPage())
addEventListener('pointermove', (e) =>
  drawn.turn({ yaw: 0.0015 * e.clientX, at: performance.timeOrigin + e.timeStamp }),
)

// What holds the page up. The same row of numbers each time.
const [least, most = least] = (asked.get('hold') ?? '5,40').split(',').map(Number)
const held: [number, number][] = []
let seed = 7
const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647
function hold() {
  const began = clock(),
    long = least + (most - least) * roll()
  while (clock() - began < long);
  held.push([began, clock()])
  setTimeout(hold, 10 + 110 * roll())
}
if (most) setTimeout(hold, 500)

Object.assign(window, {
  trial: {
    take: async () => ({ pictures: await drawn.take(), held: held.splice(0) }),
    read: drawn.read,
  },
})
