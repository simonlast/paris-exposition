import { copied } from '../archive/held'
import type { Over } from './lastPicture'

// Milliseconds.
const fades = 180

/** It lies right over the canvas of the scene, and nobody can touch it. */
export function overScene(view: HTMLCanvasElement): Over {
  const copy = document.createElement('canvas')
  copy.style.cssText = 'position:fixed;width:100%;height:100%;pointer-events:none'
  copy.hidden = true
  let fade: Animation | undefined
  const hide = () => {
    copy.hidden = true
    fade?.cancel()
    fade = undefined
  }
  return {
    take(then) {
      hide()
      copied(view, copy, (is) => {
        if (is) {
          if (!copy.isConnected) view.after(copy)
          copy.hidden = false
        }
        then(is)
      })
    },
    go() {
      fade = copy.animate([{}, { opacity: 0 }], { duration: fades, fill: 'forwards' })
      fade.onfinish = hide
    },
    drop: hide,
  }
}
