import { entrance, move } from './flight.ts'
import { eyeLevel, rad, type View } from '../world/model.ts'
import type { Answer, Order } from '../loading/outlook.worker.ts'
import { play } from '../loading/entrance/play.ts'
import { restOf } from '../renderer/dots.ts'
import type { Size } from '../loading/entrance/size.ts'
import { eyeAt } from '../loading/entrance/stand.ts'

// The ready-made entrance in front of the page while that puts the fair together: one looks about and
// walks in it. It has an own line of work, so the page may be as busy as it likes.

/** `begun` is when the scene's clock stood at nought, by the clock of the computer. */
/** With `across` dots of the scene for one of the picture's while one moves, along each side. */
export type Hello = {
  canvas: OffscreenCanvas
  size: Size
  across: number
  url: string
  list?: string
  files: string
  begun: number
}
const page = self as unknown as { postMessage(what: Answer): void }
/** So far from where one starts it has all that is to be seen (tools/entrance/around.mjs). */
const reach = 10

let wanted: Exclude<Order, { canvas: unknown }> | undefined
let begun = false
onmessage = ({ data }: MessageEvent<Hello | Order>) => {
  if (!('canvas' in data)) wanted = data
  else if (!begun) {
    begun = true
    show(data as Hello).catch((error: unknown) => {
      console.warn('No entrance made ready', error)
      page.postMessage('failed')
    })
  }
}

async function show({ canvas, size, across: few, url, list, files, begun }: Hello) {
  const { card, device, told, wrong, across } = await play(
    canvas,
    { url: (name) => url + name, files: (name) => files + name },
    undefined,
    { size, across: few, list },
  )
  void device.lost.then(() => page.postMessage('failed'))
  const view: View = { ...entrance }
  const speed = [0, 0]
  let now: { yaw: number; pitch: number } | undefined
  let last = 0
  const eyeRests = restOf()
  let said = ''
  // The card still works at that many pictures.
  let busy = 0
  function walk(seconds: number, yaw: number, [ahead, right]: [number, number]) {
    const ease = 1 - Math.exp(-seconds / 0.09)
    const a = yaw * rad
    speed[0] += (Math.sin(a) * ahead + Math.cos(a) * right - speed[0]) * ease
    speed[1] += (Math.sin(a) * right - Math.cos(a) * ahead - speed[1]) * ease
    if (Math.hypot(...speed) < 0.01) return
    const { x, z } = view
    move(view, speed[0] * seconds, speed[1] * seconds)
    const wide = Math.hypot(view.x - entrance.x, view.z - entrance.z) > reach
    if (wide) Object.assign(view, { x, z })
    const text = [view.x.toFixed(3), view.z.toFixed(3), wide].join()
    if (text !== said) page.postMessage({ eye: [view.x, eyeLevel(view), view.z], wide })
    said = text
  }
  const step = (time: number) => {
    requestAnimationFrame(step)
    if (!wanted || busy > 1) return
    now ??= { yaw: wanted.yaw, pitch: wanted.pitch }
    const seconds = Math.min(0.1, (time - last) / 1000)
    last = time
    // The page tells of a movement late and in leaps. This follows it evenly. Beside the scene, which
    // shows by now, it must not lag.
    const share = wanted.eye ? 1 : 1 - Math.exp(-seconds / 0.045)
    // Within a hundredth of a dot it is there, and rests.
    const nears = (to: number, from: number) =>
      Math.abs(to - from) < 2e-4 ? to : from + (to - from) * share
    now.yaw = nears(wanted.yaw, now.yaw)
    now.pitch = nears(wanted.pitch, now.pitch)
    let at: [number, number, number]
    if (wanted.eye) {
      at = [...wanted.eye]
      // Once it leads, it goes on from there.
      Object.assign(view, { x: at[0], z: at[2] })
    } else {
      walk(seconds, now.yaw, wanted.go)
      at = [view.x, eyeLevel(view), view.z]
    }
    // If the window changes, the canvas is stretched over it, and the lens has its shape.
    const lens = Array.from(told.lens.eye.lens)
    lens[5] = 1 / Math.tan((wanted.fov / 2) * rad)
    lens[0] = (lens[5] * wanted.height) / wanted.width
    const clock = Math.max(0, performance.timeOrigin + performance.now() - begun) / 1000
    // Whoever rests sees all dots, as in the scene.
    const { rests } = eyeRests([...at, now.yaw, now.pitch, lens[0], lens[5]], time)
    card.draw({
      ...eyeAt(at, -now.yaw * rad, now.pitch * rad, lens),
      ...{ seconds: clock, time: time / 1000, across: rests ? 1 : across },
    })
    busy++
    void device.queue.onSubmittedWorkDone().then(() => busy--)
    if (!shown && ++drawn > 2) {
      shown = true
      void device.queue.onSubmittedWorkDone().then(() => {
        if (wrong[0]) console.warn('No entrance made ready', wrong[0])
        page.postMessage(wrong[0] ? 'failed' : 'ready')
      })
    }
  }
  // The first pictures don't know yet what hides what.
  let drawn = 0
  let shown = false
  requestAnimationFrame(step)
}
