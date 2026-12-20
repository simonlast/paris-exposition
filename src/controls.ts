export function bindKeys(
  keys: Set<string>,
  {
    exitPanel,
    toggleMap,
    exploring,
    home,
    mode,
  }: {
    exitPanel: () => void
    toggleMap: () => void
    exploring: () => boolean
    home: () => void
    mode: () => void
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
    if (e.key === 'Escape') {
      exitPanel()
      return
    }
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return
    const k = eventKey(e)
    if (k === 'm' && !e.repeat) toggleMap()
    if (!exploring()) return
    if (k === 'h' && !e.repeat && !document.body.classList.contains('paired'))
      document.body.classList.toggle('immersive')
    if (k === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      if (!e.repeat) mode()
    }
    if (k === 'home') home()
    if ('wasdeq'.includes(k) || k === 'shift') {
      keys.add(k)
      e.preventDefault()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(eventKey(e)))
  window.addEventListener('blur', () => keys.clear())
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    btn.onpointerdown = (e) => {
      btn.setPointerCapture(e.pointerId)
      keys.add(btn.dataset.key!)
    }
    btn.onlostpointercapture = () => keys.delete(btn.dataset.key!)
  }
}
export function drag(
  target: HTMLCanvasElement,
  onmove: (dx: number, dy: number) => void,
  tap?: (x: number, y: number) => void,
) {
  let x = 0,
    y = 0,
    startX = 0,
    startY = 0,
    id = -1
  target.onpointerdown = (e) => {
    if (id !== -1) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    id = e.pointerId
    target.setPointerCapture(id)
    x = startX = e.clientX
    y = startY = e.clientY
  }
  target.onpointermove = (e) => {
    if (e.pointerId !== id) return
    onmove(e.clientX - x, e.clientY - y)
    x = e.clientX
    y = e.clientY
  }
  target.onpointerup = (e) => {
    if (e.pointerId !== id) return
    const b = target.getBoundingClientRect()
    if (Math.hypot(startX - x, startY - y) < 5) tap?.(x - b.left, y - b.top)
    id = -1
  }
  target.onlostpointercapture = () => (id = -1)
}
