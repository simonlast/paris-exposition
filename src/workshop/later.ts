import * as T from 'three'
import { later } from 'virtual:shapes'
import type { Answer, Order } from './build.worker.ts'
import { formatOf, inFormat, type joinParts } from '../renderer/joined.ts'
import type { Late } from '../renderer/late.ts'
import { laterOf, reachOf, type Later, type Note } from '../renderer/later.ts'
import { unpack } from './pack.ts'

/** What stands around a visitor when the site opens. `focal` is in pixels. */
export type Around = { eye: T.Vector3; view: T.Frustum; focal: number }
// Behind the visitor, wait only for what is this close, in metres. The rest comes
// before anyone has turned round.
const close = 30

const ball = new T.Sphere()
/** Where the shape of a note stands. */
export const placesOf = ({ file, at }: Note) =>
  later[file].shapes[at].balls.map(([x, y, z, r]) => new T.Sphere(new T.Vector3(x, y, z), r))

/** The files with shapes whose light version would show. Without `around`, all. */
export function neededAt(around?: Around) {
  return later.flatMap(({ shapes }, file) => {
    const needed = shapes.some((shape) => {
      if (!around) return true
      const reach = reachOf(shape, around.focal)
      return shape.balls.some(([x, y, z, r]) => {
        ball.set(ball.center.set(x, y, z), r)
        const away = ball.distanceToPoint(around.eye)
        return away < Math.min(close, reach) || (away < reach && around.view.intersectsSphere(ball))
      })
    })
    return needed ? [file] : []
  })
}

// Two workers for files that come while people walk.
const benches: { worker: Worker; busy: Promise<unknown> }[] = []
export function closeBenches() {
  for (const { worker } of benches.splice(0)) worker.terminate()
}
/** The full shapes of a file. */
export async function fullShapes(file: number): Promise<T.BufferGeometry[]> {
  const order: Order = { url: new URL(later[file].url, document.baseURI).href }
  if (benches.length < 2)
    benches.push({
      worker: new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' }),
      busy: Promise.resolve(),
    })
  const bench = benches.shift()!
  benches.push(bench)
  const { worker, busy } = bench
  const answer = busy.then(
    () =>
      new Promise<Answer>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<Answer>) => resolve(data)
        worker.onerror = worker.onmessageerror = reject
        worker.postMessage(order)
      }),
  )
  bench.busy = answer.catch(() => {})
  const data = await answer
  if (data === 'missing') throw Error('Cannot load the full shapes of file ' + file)
  return data.flatMap(({ pack }) => unpack(pack))
}

type Drawing = ReturnType<typeof joinParts>
/**
 * Everything in the scene that is still a light version, as shapes for the queue of
 * src/renderer/late.ts. `shown` hears where one changed.
 */
export function laterShapes(
  scene: T.Scene,
  joined: Drawing,
  focal: number,
  shown: (balls: T.Sphere[]) => void,
): Late[] {
  type Taker = { note: Later; take: (full: T.BufferGeometry) => Promise<() => void> }
  const files = new Map<number, Map<number, Taker[]>>()
  const add = (taker: Taker) => {
    const { file, at } = taker.note
    if (!files.has(file)) files.set(file, new Map())
    const shapes = files.get(file)!
    shapes.set(at, [...(shapes.get(at) ?? []), taker])
  }
  // Leave the frame its time. A part is about a megabyte.
  const pause = () => new Promise((resolve) => setTimeout(resolve, 4))
  for (const wait of joined.waits)
    add({ note: wait.note, take: (full) => joined.fill(wait, full, pause) })
  // What three draws by itself, such as glass.
  scene.traverse((o) => {
    const mesh = o as T.Mesh
    const note = mesh.geometry && laterOf(mesh.geometry)
    if (!note) return
    const light = mesh.geometry
    const formats = Object.keys(light.attributes).map((name) => [name, formatOf(light, name)] as const)
    add({
      note,
      async take(full) {
        const own = new T.BufferGeometry()
        own.name = light.name
        const { count } = full.attributes.position
        for (const [name, format] of formats) {
          const Kind = format.half ? T.Float16BufferAttribute : T.BufferAttribute
          own.setAttribute(
            name,
            new Kind(inFormat(full, name, format, 0, count), format.size, format.normalized),
          )
        }
        own.setIndex(full.index)
        own.boundingBox = light.boundingBox
        own.boundingSphere = light.boundingSphere
        return () => {
          mesh.geometry = own
        }
      },
    })
  })
  let left = files.size
  return [...files].flatMap(([file, shapes]) => {
    const show = new Map<number, (() => void)[]>()
    const ready = async () => {
      const full = await fullShapes(file)
      for (const [at, takers] of shapes) {
        const done: (() => void)[] = []
        for (const { note, take } of takers)
          done.push(await take(note.steps.reduce((g, step) => step(g), full[at])))
        show.set(at, done)
      }
      if (!--left) closeBenches()
    }
    return [...shapes].map(([at, [{ note }]]): Late => {
      const balls = placesOf(note)
      return {
        balls,
        reach: reachOf(note, focal),
        patience: 0,
        ready,
        show() {
          show.get(at)!.forEach((change) => change())
          show.delete(at)
          shown(balls)
        },
      }
    })
  })
}
