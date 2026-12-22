import { el } from './icons'
import { comparisonViews, findMatch, photoPath, type Match } from './matches'
import { credit, sources } from './sources'

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
// The photograph and the live scene, side by side in identical rectangles.
// They share one zoom, so any detail can be compared.
export function pair(
  canvas: HTMLCanvasElement,
  { changed, enter, close }: { changed: () => void; enter: () => void; close: () => void },
) {
  const frame = el('frame'),
    photo = el<HTMLImageElement>('original')
  let match: Match | undefined
  let zoom = 1,
    cx = 0.5,
    cy = 0.5

  function layout() {
    if (!match) return
    const stacked = innerWidth < innerHeight * 0.92
    const short = innerHeight < 480
    const side = stacked ? 8 : 20,
      gap = 8,
      top = short ? 12 : 56,
      bottom = short ? 58 : innerWidth < 600 ? 140 : 112
    const width = innerWidth - side * 2,
      height = innerHeight - top - bottom
    const w = Math.floor(
      Math.min(
        stacked ? width : (width - gap) / 2,
        (stacked ? (height - gap) / 2 : height) * match.aspect,
      ),
    )
    const h = Math.round(w / match.aspect)
    const x = Math.round((innerWidth - (stacked ? w : 2 * w + gap)) / 2),
      y = Math.round(top + (height - (stacked ? 2 * h + gap : h)) / 2)
    for (const [i, pane] of [frame, canvas].entries())
      Object.assign(pane.style, {
        left: x + (stacked ? 0 : i * (w + gap)) + 'px',
        top: y + (stacked ? i * (h + gap) : 0) + 'px',
        width: w + 'px',
        height: h + 'px',
      })
    changed()
  }
  function magnify(z: number, x = 0.5, y = 0.5) {
    if (!match) return
    const next = clamp(z, 1, 12),
      edge = 0.5 / next
    cx = clamp(cx + (x - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    cy = clamp(cy + (y - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    zoom = next
    photo.style.transform =
      zoom === 1
        ? ''
        : `translate(${(0.5 - cx * zoom) * 100}%,${(0.5 - cy * zoom) * 100}%) scale(${zoom})`
    document.body.classList.toggle('enlarged', zoom > 1)
    // Fetch the large scan only for someone looking closely.
    if (zoom > 1.2) {
      const full = photoPath(match, true)
      if (photo.getAttribute('src') !== full) {
        const large = new Image()
        large.src = full
        const m = match
        large
          .decode()
          .then(() => match === m && (photo.src = full))
          .catch(() => {})
      }
    }
    changed()
  }
  function show(m: Match) {
    match = m
    zoom = 1
    cx = cy = 0.5
    photo.src = photoPath(m)
    photo.alt = m.name + ' in 1925'
    el('historical').textContent = m.name
    el('pairCredit').textContent = ''
    sources()
      .then((all) => {
        const s = all.find((s) => s.id === m.id)
        if (s && match === m) el('pairCredit').innerHTML = credit(s)
      })
      .catch(() => {})
    el('pair').dataset.photo = m.id
    el('pair').hidden = false
    document.body.classList.add('paired')
    magnify(1)
    layout()
  }
  function hide() {
    match = undefined
    document.body.classList.remove('paired', 'enlarged')
    el('pair').hidden = true
    Object.assign(canvas.style, { left: '', top: '', width: '100%', height: '100%' })
    changed()
  }

  const step = (by: number) => {
    const n = comparisonViews.length
    return comparisonViews[(comparisonViews.indexOf(match!) + by + n) % n]
  }
  el('closePair').onclick = close
  el('fromHere').onclick = enter
  for (const pane of [frame, canvas]) {
    const at = (e: MouseEvent) => {
      const b = pane.getBoundingClientRect()
      return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] as const
    }
    pane.addEventListener(
      'wheel',
      (e) => {
        if (!match) return
        e.preventDefault()
        magnify(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), ...at(e))
      },
      { passive: false },
    )
    const fingers = new Map<number, { x: number; y: number }>()
    let moved = false
    pane.addEventListener('pointerdown', (e) => {
      if (!match) return
      if (!fingers.size) moved = false
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      pane.setPointerCapture(e.pointerId)
    })
    pane.addEventListener('pointermove', (e) => {
      const p = fingers.get(e.pointerId)
      if (!match || !p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      if (!moved && fingers.size === 1 && Math.hypot(dx, dy) < 4) return
      moved = true
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
      if (other) {
        const before = Math.hypot(p.x - other.x, p.y - other.y),
          after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        magnify(zoom * (after / Math.max(1, before)), ...at(e))
      } else {
        cx -= dx / (pane.clientWidth * zoom)
        cy -= dy / (pane.clientHeight * zoom)
        magnify(zoom)
      }
      p.x = e.clientX
      p.y = e.clientY
    })
    pane.addEventListener('pointerup', (e) => {
      if (match && fingers.has(e.pointerId) && !moved) magnify(zoom === 1 ? 2.5 : 1, ...at(e))
    })
    pane.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId))
  }
  return {
    show,
    hide,
    layout,
    step,
    crop() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      return zoom === 1
        ? undefined
        : {
            width: w * zoom,
            height: h * zoom,
            x: w * (cx * zoom - 0.5),
            y: h * (cy * zoom - 0.5),
            w,
            h,
          }
    },
    save(params: URLSearchParams) {
      if (match && zoom > 1)
        params.set('detail', [match.id, ...[zoom, cx, cy].map((n) => +n.toFixed(4))].join(','))
    },
    // Links from the former contact sheet carry the same values.
    detail(params: URLSearchParams) {
      const [id, ...fields] = (params.get('detail') ?? '').split(',')
      const [z, x, y] = fields.map(Number)
      const found = findMatch(id)
      if (!found || ![z, x, y].every(Number.isFinite)) return
      return {
        match: found,
        apply() {
          zoom = clamp(z, 1, 12)
          cx = x
          cy = y
          magnify(zoom)
        },
      }
    },
  }
}
