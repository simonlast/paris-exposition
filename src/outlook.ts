import { faces, small } from 'virtual:outlook'
import type { Order } from './outlook.worker.ts'
import type { View } from './model'

/**
 * The view all round from the entrance, taken from this very fair when the site was made
 * (tools/makeOutlook.mjs). It hangs in front of the scene, and one can look about in it, until the
 * scene itself is there and shows the same. Nothing where the pictures were not made.
 */
export function outlook(from: View, ready: () => void) {
  if (!small || typeof OffscreenCanvas === 'undefined' || !('gpu' in navigator)) return
  const canvas = document.createElement('canvas')
  canvas.id = 'outlook'
  canvas.style.cssText =
    'position:fixed;width:100%;height:100%;pointer-events:none;transition:opacity .45s linear'
  const worker = new Worker(new URL('./outlook.worker.ts', import.meta.url), { type: 'module' })
  const say = (order: Order, hand: Transferable[] = []) => worker.postMessage(order, hand)
  const whole = (url: string) => new URL(url, document.baseURI).href
  const end = () => {
    worker.terminate()
    canvas.remove()
  }
  worker.onerror = end
  worker.onmessage = ({ data }) => (data === 'ready' ? ready() : end())
  document.querySelector('#view')!.after(canvas)
  const own = canvas.transferControlToOffscreen()
  say({ canvas: own, faces: faces.map(whole), small: whole(small), yaw: from.yaw }, [own])
  let told = ''
  return {
    /** Look that way, as the scene would with this lens. Without a view it hides. */
    look(view: View | undefined, fov: number) {
      canvas.hidden = !view
      if (!view) return
      const { yaw, pitch } = view
      const { clientWidth: w, clientHeight: h } = canvas
      const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(2400000 / (w * h)))
      const order = { yaw, pitch, fov, width: Math.floor(w * ratio), height: Math.floor(h * ratio) }
      const text = JSON.stringify(order)
      if (text !== told) say(order)
      told = text
    },
    /** Give way to the scene, which stands behind it by now. */
    leave() {
      canvas.style.opacity = '0'
      setTimeout(end, 500)
    },
  }
}
