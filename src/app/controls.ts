export function bindKeys(
  keys: Set<string>,
  on: {
    exploring: () => boolean
    escape: () => void
    home: () => void
    tune: () => void
    // Arrow keys belong to the comparison while one is open.
    step: (by: number) => boolean
  },
) {
  const keyMap: Record<string, string> = {
    arrowup: 'w',
    arrowdown: 's',
    arrowleft: 'a',
    arrowright: 'd',
  }
  const eventKey = (e: KeyboardEvent) => keyMap[e.key.toLowerCase()] || e.key.toLowerCase()
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape') return on.escape()
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (by && on.step(by)) {
      e.preventDefault()
      return
    }
    const k = eventKey(e)
    if (!on.exploring()) return
    if (k === 'h' && !e.repeat) document.body.classList.toggle('immersive')
    if (k === 'home') on.home()
    if (k === 'l' && !e.repeat) on.tune()
    if ('wasdeq'.includes(k) || k === 'shift') {
      keys.add(k)
      e.preventDefault()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(eventKey(e)))
  window.addEventListener('blur', () => keys.clear())
}

// A thumb stick for touch screens, in eight directions like the keys.
export function stick(base: HTMLElement, keys: Set<string>) {
  const knob = base.querySelector<HTMLElement>('i')!
  const set = (x: number, y: number) => {
    const r = Math.hypot(x, y),
      reach = base.clientWidth / 2
    const k = r > reach ? reach / r : 1
    knob.style.transform = r ? `translate(${x * k}px,${y * k}px)` : ''
    const on = r > reach * 0.25
    for (const [key, amount] of [
      ['w', -y],
      ['s', y],
      ['a', -x],
      ['d', x],
    ] as const)
      if (on && amount > r * 0.383) keys.add(key)
      else keys.delete(key)
  }
  const move = (e: PointerEvent) => {
    const b = base.getBoundingClientRect()
    set(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2)
  }
  base.onpointerdown = (e) => {
    base.setPointerCapture(e.pointerId)
    move(e)
  }
  base.onpointermove = (e) => {
    if (base.hasPointerCapture(e.pointerId)) move(e)
  }
  base.onlostpointercapture = () => set(0, 0)
}

type Point = { x: number; y: number }
// One finger or the mouse drags, two fingers pinch, and a still press is a tap.
// The same goes for whatever floats over the scene, such as the orbs. Only a
// still press belongs to them.
export function drag(
  target: HTMLCanvasElement,
  on: {
    // Whether an element is the scene or floats over it.
    over: (e: Event) => boolean
    start: () => void
    move: (from: Point, to: Point) => void
    pinch: (ratio: number) => void
    tap: (at: Point) => void
  },
) {
  const fingers = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 },
    still = true
  const release = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  window.addEventListener('pointerdown', (e) => {
    if (e.button || !on.over(e)) return
    if (e.target === target) {
      release()
      target.setPointerCapture(e.pointerId)
    }
    const p = { x: e.clientX, y: e.clientY }
    still = !fingers.size
    if (still) {
      start = p
      on.start()
    }
    fingers.set(e.pointerId, p)
  })
  window.addEventListener('pointermove', (e) => {
    const from = fingers.get(e.pointerId)
    if (!from) return
    const to = { x: e.clientX, y: e.clientY }
    // Ignore a slight tremor, so that a press remains a tap.
    if (still && Math.hypot(to.x - start.x, to.y - start.y) < 5) return
    still = false
    // A press on a button that moves on is a drag of the scene.
    if (!target.hasPointerCapture(e.pointerId)) {
      release()
      target.setPointerCapture(e.pointerId)
    }
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const before = Math.max(20, Math.hypot(from.x - other.x, from.y - other.y)),
        after = Math.max(20, Math.hypot(to.x - other.x, to.y - other.y))
      on.pinch(after / before)
    } else on.move(from, to)
    fingers.set(e.pointerId, to)
  })
  window.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId)) return
    if (still && e.target === target) on.tap({ x: e.clientX, y: e.clientY })
  })
  window.addEventListener('pointercancel', (e) => fingers.delete(e.pointerId))
  // Only the canvas is captured, so another element that loses its finger to it
  // is still being dragged.
  target.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId))
  // Letting go of a drag presses nothing. The keyboard has no click count.
  window.addEventListener(
    'click',
    (e) => {
      if (still || !e.detail || !on.over(e)) return
      e.stopPropagation()
      e.preventDefault()
    },
    true,
  )
}

// Pushing up lifts off and pulling down lands. A Mac reports the reverse sign
// for the same movement, unless its natural scrolling is switched off, which
// only Safari reveals.
const mac = /Mac|iP(hone|ad)/.test(navigator.platform)
export function lift(e: WheelEvent) {
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
  const d = e.deltaY * unit
  // A pinch on a trackpad arrives as a wheel with Control. Closing rises.
  // A mouse wheel with Control comes in far bigger steps, so keep those in bounds.
  if (e.ctrlKey) return Math.max(-480, Math.min(480, d * 8))
  const inverted = (e as WheelEvent & { webkitDirectionInvertedFromDevice?: boolean })
    .webkitDirectionInvertedFromDevice
  return (inverted ?? mac) ? d : -d
}
