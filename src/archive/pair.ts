import { el } from './icons'
import { held } from './held'
import { comparisonViews, findMatch, photoPath, type Match } from './matches'
import { notes } from './notes'
import { credit, sources } from './sources'

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
// The photograph and the live scene, side by side in identical rectangles.
// They share one zoom, so any detail can be compared.
export function pair(
  canvas: HTMLCanvasElement,
  {
    changed,
    enter,
    close,
    follow,
  }: { changed: () => void; enter: () => void; close: () => void; follow: (id: string) => void },
) {
  const frame = el('frame'),
    photo = el<HTMLImageElement>('original')
  let match: Match | undefined
  // Whether the photograph is on the page, or late enough not to be waited for.
  let there = false
  let zoom = 1,
    cx = 0.5,
    cy = 0.5
  const before = held(canvas, changed)
  const part = () => ({ zoom, cx, cy })
  const reader = notes({ follow, moved: layout })

  function layout() {
    if (!match) return
    // Open notes stand beside the pictures, or below them on an upright screen.
    const open = reader.visible(),
      upright = innerWidth < innerHeight
    const beside = open && !upright ? Math.min(400, Math.round(innerWidth * 0.4)) : 0
    el('pair').style.setProperty('--beside', beside + 'px')
    const short = innerHeight < 480
    const side = innerWidth < innerHeight * 0.92 ? 8 : 20,
      gap = 8,
      top = short ? 48 : 56,
      bottom = short ? (beside ? 80 : 58) : innerWidth < 600 ? 140 : 112
    const width = innerWidth - beside - side * 2,
      room = innerHeight - top - bottom,
      most = open && upright ? room * 0.4 : room
    const { aspect } = match
    const fit = (across: number, down: number) =>
      Math.floor(
        Math.min((width - gap * (across - 1)) / across, ((most - gap * (down - 1)) / down) * aspect),
      )
    const stacked = open ? fit(1, 2) > fit(2, 1) : innerWidth < innerHeight * 0.92
    const w = stacked ? fit(1, 2) : fit(2, 1)
    const h = Math.round(w / aspect)
    // Notes below take whatever height the pictures leave.
    const height = open && upright ? (stacked ? 2 * h + gap : h) : room
    const x = Math.round((innerWidth - beside - (stacked ? w : 2 * w + gap)) / 2),
      y = Math.round(top + (height - (stacked ? 2 * h + gap : h)) / 2)
    const resized = w !== canvas.clientWidth || h !== canvas.clientHeight
    for (const [i, pane] of [frame, canvas, el('wait'), before.pane].entries())
      Object.assign(pane.style, {
        left: x + (stacked || !i ? 0 : w + gap) + 'px',
        top: y + (stacked && i ? h + gap : 0) + 'px',
        width: w + 'px',
        height: h + 'px',
      })
    if (open)
      Object.assign(reader.panel.style, {
        top: beside ? '0' : top + height + 12 + 'px',
        height: beside ? '100%' : room - height - 12 + 'px',
      })
    if (resized) before.turn(part())
    changed()
  }
  function magnify(z: number, x = 0.5, y = 0.5) {
    if (!match) return
    const next = clamp(z, 1, 12),
      edge = 0.5 / next
    cx = clamp(cx + (x - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    cy = clamp(cy + (y - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    zoom = next
    before.turn(part())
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
    before.clear()
    zoom = 1
    cx = cy = 0.5
    // Somebody waits for it, and the scene has much on the line.
    photo.fetchPriority = 'high'
    photo.src = photoPath(m)
    there = false
    const comes = () => {
      if (match !== m || there) return
      there = true
      changed()
    }
    photo.decode().then(comes, comes)
    setTimeout(comes, 600)
    photo.alt = m.name + ' in 1925'
    el('historical').textContent = m.name
    el('pairCredit').textContent = ''
    reader.about()
    sources()
      .then((all) => {
        const s = all.find((s) => s.id === m.id)
        if (!s || match !== m) return
        el('pairCredit').innerHTML = credit(s)
        reader.about(s)
      })
      .catch(() => {})
    el('pair').dataset.photo = m.id
    el('pair').hidden = false
    ready(false)
    document.body.classList.add('paired')
    magnify(1)
    layout()
  }
  function hide() {
    match = undefined
    before.clear()
    ready(true)
    reader.set(false)
    document.body.classList.remove('paired', 'enlarged')
    el('pair').hidden = true
    Object.assign(canvas.style, { left: '', top: '', width: '100%', height: '100%' })
    changed()
  }

  // Until the scene is complete, a spinner stands in its place.
  function ready(is: boolean) {
    document.body.classList.toggle('unready', !is)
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
    reader,
    ready,
    there: () => there,
    turning: before.turning,
    drawn: (complete: boolean) => before.drawn(part(), complete),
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
      if (reader.visible()) params.set('notes', '1')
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
