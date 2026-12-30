import { el } from './icons'

/** What part of a photograph is in view: how much larger, and its middle as shares of the whole. */
export type Part = { zoom: number; cx: number; cy: number }
type Copy = { canvas: HTMLCanvasElement; part?: Part }

/** After so many milliseconds without a turn of the wheel the scene is drawn anew. */
const calm = 140
/** And after so many it shows, even if something is still missing. */
const patience = 4000

const small = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
/** Whether there is anything on a picture. A card's canvas gives a black one at the wrong moment. */
function empty(picture: HTMLCanvasElement) {
  small.drawImage(picture, 0, 0, 8, 8)
  return small.getImageData(0, 0, 8, 8).data.every((n, i) => i % 4 === 3 || n < 3)
}

/**
 * Copies the picture that the scene has just drawn, to be called in the same breath. The new renderer puts
 * it on the page as soon as the page's own work is done (`present` in marquetry/gl.ts). Before that the
 * canvas is black, and once it is on the screen as well.
 */
export function copied(
  view: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  then?: (is: boolean) => void,
) {
  queueMicrotask(() => {
    if (canvas.width !== view.width) canvas.width = view.width
    if (canvas.height !== view.height) canvas.height = view.height
    canvas.getContext('2d', { alpha: false })!.drawImage(view, 0, 0)
    then?.(!empty(canvas))
  })
}

const quick = matchMedia('(prefers-reduced-motion: reduce)')
/** Fades something away that lies over the scene, and hides it. */
export function gone(over: HTMLElement) {
  if (over.hidden) return
  const fade = over.animate([{}, { opacity: 0 }], {
    duration: quick.matches ? 0 : 700,
    fill: 'forwards',
  })
  fade.onfinish = () => {
    over.hidden = true
    fade.cancel()
  }
}

/**
 * Zooming into the scene beside a photograph only magnifies what is there, as it does the
 * photograph. The picture that was complete last stays before the scene meanwhile, and the scene is
 * drawn behind it at its new size. That comes through once it is complete.
 */
export function held(view: HTMLCanvasElement, changed: () => void) {
  const pane = el('held')
  const copy = (): Copy => ({ canvas: document.createElement('canvas') })
  // The whole picture, the part of it that was drawn last, and the one that comes next.
  let whole = copy(),
    close = copy(),
    fresh = copy()
  let holds = false,
    touched = -Infinity,
    timers: number[] = []
  pane.append(whole.canvas, close.canvas, fresh.canvas)

  function place(now: Part) {
    for (const { canvas, part } of [whole, close, fresh]) {
      canvas.hidden = !part || canvas === fresh.canvas
      if (!part) continue
      const scale = now.zoom / part.zoom,
        at = (p: number, middle: number) => (0.5 + (p - middle) * now.zoom - scale / 2) * 100
      canvas.style.transform = `translate(${at(part.cx, now.cx)}%,${at(part.cy, now.cy)}%) scale(${scale})`
    }
  }
  const stop = () => {
    for (const timer of timers) clearTimeout(timer)
    timers = []
  }
  return {
    pane,
    /** Another part comes into view, or the same one at another size. */
    turn(to: Part) {
      if (!holds) {
        // Then the last good ones have to do.
        if (fresh.part && empty(fresh.canvas)) fresh.part = undefined
        if (fresh.part?.zoom === 1) {
          ;[whole, fresh] = [fresh, whole]
          close.part = undefined
        } else if (fresh.part) [close, fresh] = [fresh, close]
        fresh.part = undefined
        // The part lies on the whole.
        pane.append(whole.canvas, close.canvas)
      }
      // Without a whole picture there would be nothing round the part.
      if (!whole.part) return
      holds = true
      touched = performance.now()
      place(to)
      pane.classList.add('holds')
      stop()
      timers = [calm, patience].map((ms) => window.setTimeout(changed, ms + 5))
    },
    /** Whether somebody is still zooming. Then the scene needn't be drawn. */
    turning: () => holds && performance.now() - touched < calm,
    /** The scene has just drawn this part, `complete` or not. To be called in the same breath. */
    drawn(part: Part, complete: boolean) {
      if (holds && !complete && performance.now() - touched < patience) return
      copied(view, fresh.canvas)
      fresh.part = { ...part }
      if (!holds) return
      holds = false
      stop()
      pane.classList.remove('holds')
    },
    /** Another photograph, or none. */
    clear() {
      stop()
      holds = false
      for (const one of [whole, close, fresh]) one.part = undefined
      for (const { canvas } of [whole, close, fresh]) canvas.hidden = true
      pane.classList.remove('holds')
    },
  }
}
