import { copied } from '../archive/held'
import type { Over } from './lastPicture'

// Milliseconds.
const fades = 180
/** So many times as large it is in the end. */
const closer = 1.15
const still = matchMedia('(prefers-reduced-motion: reduce)')

/**
 * It lies right over the canvas of the scene, and nobody can touch it. For as long as it may stay, `longest`
 * milliseconds, it comes closer, fastest at first: whoever jumped would take a picture that stands still for a
 * click that did nothing.
 */
export function overScene(view: HTMLCanvasElement, longest: number): Over {
  const copy = document.createElement('canvas')
  copy.style.cssText = 'position:fixed;width:100%;height:100%;pointer-events:none'
  copy.hidden = true
  let fade: Animation | undefined, sets: Animation | undefined
  // What floats over the scene goes as well, as it has its new places long before the picture shows them.
  const leaping = (so: boolean) => document.body.classList.toggle('leaping', so)
  const hide = () => {
    leaping(false)
    copy.hidden = true
    fade?.cancel()
    sets?.cancel()
    fade = sets = undefined
  }
  return {
    take(then) {
      hide()
      leaping(true)
      copied(view, copy, (is) => {
        if (is) {
          if (!copy.isConnected) view.after(copy)
          copy.hidden = false
          if (!still.matches)
            sets = copy.animate([{}, { transform: `scale(${closer})` }], {
              duration: longest + fades,
              easing: 'cubic-bezier(.1,.6,.3,1)',
              fill: 'forwards',
            })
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
