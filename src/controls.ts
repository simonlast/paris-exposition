export function bindKeys(
  keys: Set<string>,
  on: {
    exploring: () => boolean
    escape: () => void
    map: () => void
    home: () => void
    // Rise into the air, or come down to walk.
    lift: () => void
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
    if (k === 'm' && !e.repeat) on.map()
    if (!on.exploring()) return
    if (k === 'h' && !e.repeat) document.body.classList.toggle('immersive')
    if (k === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      if (!e.repeat) on.lift()
    }
    if (k === 'home') on.home()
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
export function drag(
  target: HTMLCanvasElement,
  on: {
    start: () => void
    move: (from: Point, to: Point) => void
    pinch: (ratio: number, at: Point) => void
    tap: (at: Point) => void
  },
) {
  const fingers = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 },
    still = false
  target.onpointerdown = (e) => {
    if (e.button) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    target.setPointerCapture(e.pointerId)
    const p = { x: e.clientX, y: e.clientY }
    still = !fingers.size
    if (still) {
      start = p
      on.start()
    }
    fingers.set(e.pointerId, p)
  }
  target.onpointermove = (e) => {
    const from = fingers.get(e.pointerId)
    if (!from) return
    const to = { x: e.clientX, y: e.clientY }
    // Ignore a slight tremor, so that a press remains a tap.
    if (still && Math.hypot(to.x - start.x, to.y - start.y) < 5) return
    still = false
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const before = Math.max(20, Math.hypot(from.x - other.x, from.y - other.y)),
        after = Math.max(20, Math.hypot(to.x - other.x, to.y - other.y))
      on.pinch(after / before, { x: (to.x + other.x) / 2, y: (to.y + other.y) / 2 })
    } else on.move(from, to)
    fingers.set(e.pointerId, to)
  }
  target.onpointerup = (e) => {
    if (still && fingers.has(e.pointerId)) on.tap({ x: e.clientX, y: e.clientY })
  }
  target.onlostpointercapture = (e) => fingers.delete(e.pointerId)
}

// Pushing up lifts off and pulling down lands. A Mac reports the reverse sign
// for the same movement, unless its natural scrolling is switched off, which
// only Safari reveals.
const mac = /Mac|iP(hone|ad)/.test(navigator.platform)
export function lift(e: WheelEvent) {
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
  const d = e.deltaY * unit
  // A pinch on a trackpad arrives as a wheel with Control. Closing rises.
  if (e.ctrlKey) return d * 8
  const inverted = (e as WheelEvent & { webkitDirectionInvertedFromDevice?: boolean })
    .webkitDirectionInvertedFromDevice
  return (inverted ?? mac) ? d : -d
}
