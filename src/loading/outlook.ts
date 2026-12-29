import { faces, small, way } from 'virtual:outlook'
import type { Answer, Order } from './outlook.worker.ts'
import { eyeLevel, type View } from '../world/model'

/**
 * The view all round from the entrance, taken from this very fair when the site was made
 * (tools/makeOutlook.mjs). It hangs in front of the scene, and one can look about in it and take the
 * first steps, until the scene itself is there and shows the same. Nothing where the pictures were
 * not made. `went` hears where a step has led.
 */
/**
 * A canvas in front of the scene that a worker draws on until the scene is there. `ready` hears that it
 * shows something, `went` where one has gone in it.
 */
export function inFront(
  id: string,
  worker: Worker,
  hello: (canvas: OffscreenCanvas) => object,
  ready: () => void,
  went: (x: number, z: number) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.id = id
  canvas.style.cssText =
    'position:fixed;width:100%;height:100%;pointer-events:none;transition:opacity .2s linear'
  let come = () => {}
  const near = new Promise<void>((done) => (come = done))
  let gone = false
  const end = () => {
    gone = true
    worker.terminate()
    canvas.remove()
    come()
  }
  worker.onerror = end
  let wide = false,
    leads = true,
    shows = false
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    if (data === 'ready') {
      shows = true
      come()
      ready()
    } else if (data === 'failed') end()
    else if (leads) {
      wide = data.wide
      went(data.eye[0], data.eye[2])
    }
  }
  document.querySelector('#view')!.after(canvas)
  const own = canvas.transferControlToOffscreen()
  worker.postMessage(hello(own), [own])
  let told = ''
  /**
   * Look that way, as the scene would with this lens, and go ahead or to the right by so many
   * metres a second. Without a view it hides.
   */
  function look(view: View | undefined, fov: number, go: [number, number] = [0, 0]) {
    canvas.hidden = !view
    if (!view) return
    const { yaw, pitch } = view
    const { clientWidth: w, clientHeight: h } = canvas
    const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(2400000 / (w * h)))
    const order: Order = {
      ...{ yaw, pitch, fov, width: Math.floor(w * ratio), height: Math.floor(h * ratio), go },
      ...(leads ? {} : { eye: [view.x, eyeLevel(view), view.z] }),
    }
    const text = JSON.stringify(order)
    if (text !== told) worker.postMessage(order)
    told = text
  }
  return {
    look,
    /** Once it shows something, or never will. Until then little else should be on the line. */
    near,
    shows: () => shows && !gone,
    /** Goes where the page goes, or leads again from there. */
    follows: (on: boolean) => (leads = !on),
    /** Whether one has come to the end of what it can show. */
    ends: () => wide,
    /** Give way to the scene, which stands behind it by now, and follow it while fading. */
    leave(view?: () => View, fov?: () => number) {
      leads = false
      canvas.style.opacity = '0'
      const until = performance.now() + 250
      const follow = () => {
        if (performance.now() > until) return end()
        if (view && fov) look(view(), fov())
        requestAnimationFrame(follow)
      }
      follow()
    },
  }
}

export function outlook(from: View, ready: () => void, went: (x: number, z: number) => void) {
  if (!small || typeof OffscreenCanvas === 'undefined' || !('gpu' in navigator)) return
  const worker = new Worker(new URL('./outlook.worker.ts', import.meta.url), { type: 'module' })
  const whole = (url: string) => new URL(url, document.baseURI).href
  const hello = (canvas: OffscreenCanvas): Order => ({
    canvas,
    faces: faces.map(whole),
    small: whole(small),
    yaw: from.yaw,
    way: way && {
      ...way,
      far: whole(way.far),
      steps: way.steps.map((step) => ({ ...step, sight: whole(step.sight), far: whole(step.far) })),
    },
  })
  const pictures = inFront('outlook', worker, hello, ready, went)
  return { ...pictures, walks: () => !!way && !pictures.ends() }
}
