import './comparisons.css'
import { survey } from './survey.ts'
import { plateSource } from './references'
import { button, icon, el } from './icons'
import { matches, comparisonViews as order, photoPath, type Match } from './matches'
import type { world } from './world'

type Draw = Awaited<ReturnType<typeof world>>

// Borrow the existing renderer only while exploration is paused. Store a
// single small frame per plate. Each zoom reprojects the real scene.
export function comparisons(
  view: HTMLCanvasElement,
  enter: (match: Match) => void,
  shareURL: () => string,
) {
  const root = el('comparisons')
  const study = new URL(location.href)
  study.hash = ''
  study.searchParams.set('study', 'ronde')
  const label = (m: Match) => (m.id === 'A45530' ? 'DELZA' : m.name)
  const number = (i: number) => String(i + 1).padStart(2, '0')
  const score = (m: Match) =>
    m.id === '751' ? '<a href="' + study.href + '">Bronze scorecard ↗</a>' : ''
  root.innerHTML = `<div class="compareWrap">
 <div class="eyebrow">Photo studies &nbsp; / &nbsp; Paris 1925</div>
 <div class="compareIntro"><h2>Comparisons</h2><p>Historical photographs on the left, the current reconstruction on the right.<br>Zoom and pan both views together. <a href="#surveyStart" id="seeStudies">See ${survey.length} new camera studies ↓</a></p></div>
 <div id="contactSheet"></div></div>
 <dialog id="inspection" aria-labelledby="inspectTitle">
 <div class="inspectBar"><span id="inspectIndex"></span><h2 id="inspectTitle"></h2><div>${button('inspectShare', 'Copy comparison link', 'Share2')}${button('inspectClose', 'Close viewer', 'X')}</div></div>
 <span id="inspectNotice" role="status" hidden></span>
 <div id="twin"><div><span id="scanSource"></span><div class="frame"><img id="scanDetail" alt=""></div></div><div><span id="detailScope">Reconstruction</span><div class="frame"><canvas id="simDetail"></canvas></div></div></div>
 <div class="inspectBar controls">
 <div>${button('inspectPrev', 'Previous pair', 'ChevronLeft')}${button('inspectNext', 'Next pair', 'ChevronRight')}</div>
 <div>${button('smaller', 'Zoom out', 'Minus')}<button id="fitPair" title="Reset zoom"></button>${button('larger', 'Zoom in', 'Plus')}</div>
 <button id="inspectEnter" class="solid">Go to view ${icon('ArrowUpRight')}</button></div>
 </dialog>`
  const dialog = el<HTMLDialogElement>('inspection')
  const scan = el<HTMLImageElement>('scanDetail')
  const sim = el<HTMLCanvasElement>('simDetail')
  const twin = el('twin')
  let index = 0,
    zoom = 1,
    cx = 0.5,
    cy = 0.5,
    dirty = false
  const sheet = el('contactSheet')
  const previews = order.map((m, i) => {
    if (i === matches.length) {
      const heading = document.createElement('section')
      heading.id = 'surveyStart'
      heading.tabIndex = -1
      heading.innerHTML =
        '<h3>Camera studies</h3><p>These positions are provisional. Each photograph tests a different part of the site.</p>'
      sheet.append(heading)
      el('seeStudies').onclick = (event) => {
        event.preventDefault()
        heading.focus({ preventScroll: true })
        heading.scrollIntoView({ block: 'start' })
      }
    }
    const item = document.createElement('article')
    item.innerHTML = `<div class="cardTitle"><small>${number(i)}</small><h3>${label(m)}</h3><small>${m.id}</small></div>
  <button class="pairThumb" aria-label="Enlarge ${label(m)}" style="--ratio:${m.aspect}"><img loading="lazy" alt="${label(m)} in 1925" src="${photoPath(m)}"><span><em>Rendering…</em><canvas hidden></canvas></span></button>
  <div class="cardActions">${m.scope ? '<small>' + m.scope + '</small>' : score(m)}<button>${m.flight ? 'Fly to view' : 'Go to view'} ${icon('ArrowUpRight', 17)}</button></div>`
    item.querySelector('button')!.onclick = () => show(i)
    item.querySelector<HTMLButtonElement>('.cardActions button')!.onclick = () => enter(m)
    sheet.append(item)
    return item.querySelector('canvas')!
  })
  const clamp = (a: number, min: number, max: number) => Math.max(min, Math.min(max, a))
  function update(z: number, x = 0.5, y = 0.5) {
    const next = clamp(z, 1, 12)
    const edge = 0.5 / next
    cx = clamp(cx + (x - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    cy = clamp(cy + (y - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge)
    zoom = next
    scan.style.transform = `translate(${(0.5 - cx * zoom) * 100}%,${(0.5 - cy * zoom) * 100}%) scale(${zoom})`
    el('fitPair').textContent = zoom === 1 ? 'Fit' : Number(zoom.toFixed(1)) + '×'
    el<HTMLButtonElement>('smaller').disabled = zoom === 1
    el<HTMLButtonElement>('larger').disabled = zoom === 12
    twin.classList.toggle('enlarged', zoom > 1)
    dirty = true
  }
  function size() {
    const ratio = order[index].aspect
    const stacked = twin.clientWidth < twin.clientHeight
    twin.classList.toggle('vertical', stacked)
    const w = Math.min(
      stacked ? twin.clientWidth : (twin.clientWidth - 12) / 2,
      ratio * ((stacked ? (twin.clientHeight - 12) / 2 : twin.clientHeight) - 25),
    )
    twin.style.setProperty('--paneW', w + 'px')
    twin.style.setProperty('--paneH', w / ratio + 'px')
    dirty = true
  }
  function show(i: number) {
    index = (i + order.length) % order.length
    const m = order[index]
    el('inspectEnter').innerHTML = (m.flight ? 'Fly to view ' : 'Go to view ') + icon('ArrowUpRight')
    el('inspectTitle').textContent = (m.scope ? 'Study · ' : '') + label(m) + ' · ' + m.id
    el('inspectIndex').textContent = number(index) + ' / ' + order.length
    el('detailScope').textContent = m.scope || 'Reconstruction'
    scan.alt = label(m) + ' in 1925'
    scan.src = photoPath(m, true)
    el('scanSource').innerHTML = m.plate ? 'Photograph · ' + plateSource(m, m.plate) : 'Photograph'
    if (!dialog.open) dialog.showModal()
    update(1)
    size()
  }
  // Normalised centres keep both crops in register when sharing a detail
  // from a landscape desktop with a reader on a portrait phone.
  function save(params: URLSearchParams) {
    if (dialog.open) params.set('detail', [order[index].id, zoom, cx, cy].join(','))
  }
  function restore(params: URLSearchParams) {
    const [id, ...fields] = (params.get('detail') ?? '').split(',')
    const i = order.findIndex((m) => m.id === id)
    const [z, x, y] = fields.map(Number)
    if (
      i < 0 ||
      fields.length !== 3 ||
      ![z, x, y].every(Number.isFinite) ||
      z < 1 ||
      z > 12 ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1
    ) {
      dialog.close()
      return
    }
    show(i)
    cx = x
    cy = y
    update(z)
  }
  let noticeTimer = 0
  el('inspectShare').onclick = async () => {
    const notice = el('inspectNotice')
    try {
      await navigator.clipboard.writeText(shareURL())
      notice.textContent = 'Comparison link copied'
    } catch {
      notice.textContent = 'Allow clipboard access to copy the link.'
    }
    notice.hidden = false
    clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => (notice.hidden = true), 2400)
  }
  el('inspectClose').onclick = () => dialog.close()
  el('inspectPrev').onclick = () => show(index - 1)
  el('inspectNext').onclick = () => show(index + 1)
  el('inspectEnter').onclick = () => enter(order[index])
  el('larger').onclick = () => update(zoom * 2)
  el('smaller').onclick = () => update(zoom / 2)
  el('fitPair').onclick = () => update(1)
  dialog.onkeydown = (e) => {
    switch (e.key) {
      case 'ArrowLeft':
        show(index - 1)
        break
      case 'ArrowRight':
        show(index + 1)
        break
      case '+':
      case '=':
        update(zoom * 2)
        break
      case '-':
        update(zoom / 2)
        break
      case '0':
        update(1)
        break
      default:
        return
    }
    e.preventDefault()
  }
  window.addEventListener('resize', () => {
    if (dialog.open) size()
  })
  for (const pane of twin.querySelectorAll<HTMLElement>('.frame')) {
    const anchor = (e: MouseEvent) => {
      const b = pane.getBoundingClientRect()
      return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] as const
    }
    pane.onwheel = (e) => {
      e.preventDefault()
      update(zoom * Math.exp(-e.deltaY * 0.002), ...anchor(e))
    }
    let x = 0,
      y = 0,
      moved = false
    pane.onpointerdown = (e) => {
      if (!e.isPrimary) return
      pane.setPointerCapture(e.pointerId)
      x = e.clientX
      y = e.clientY
      moved = false
    }
    pane.onpointermove = (e) => {
      if (!pane.hasPointerCapture(e.pointerId)) return
      const dx = e.clientX - x,
        dy = e.clientY - y
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      cx -= dx / (pane.clientWidth * zoom)
      cy -= dy / (pane.clientHeight * zoom)
      x = e.clientX
      y = e.clientY
      update(zoom)
    }
    pane.onpointerup = (e) => {
      if (!moved && e.isPrimary) update(zoom === 1 ? 2.5 : 1, ...anchor(e))
    }
  }
  function nextPreview() {
    let first = -1
    for (const [i, canvas] of previews.entries()) {
      if (!canvas.hidden) continue
      if (first < 0) first = i
      const rect = canvas.parentElement!.getBoundingClientRect()
      if (rect.bottom > 0 && rect.top < innerHeight) return i
    }
    return first
  }
  function paint(draw: Draw) {
    const detail = dialog.open
    if (previews[0].hidden) for (const img of sheet.querySelectorAll('img')) img.loading = 'eager'
    // Start where the reader is looking, then fill the rest of the page.
    const i = detail ? index : nextPreview()
    if (i < 0 || (detail && !dirty)) return
    const m = order[i],
      dest = detail ? sim : previews[i]
    const width = detail ? Math.max(640, Math.round(sim.clientWidth)) : 460
    const height = Math.round(width / m.aspect)
    const scale = detail ? zoom : 1
    const style = view.style.cssText
    view.style.cssText = `position:fixed;visibility:hidden;width:${width}px;height:${height}px`
    view.hidden = false
    try {
      draw(m, 0, m, {
        width: width * scale,
        height: height * scale,
        x: width * ((detail ? cx : 0.5) * scale - 0.5),
        y: height * ((detail ? cy : 0.5) * scale - 0.5),
        w: width,
        h: height,
      })
      if (dest.width !== view.width) dest.width = view.width
      if (dest.height !== view.height) dest.height = view.height
      dest.getContext('2d')!.drawImage(view, 0, 0)
      dest.hidden = false
      if (!detail) dest.previousElementSibling!.remove()
      dirty = false
    } finally {
      view.hidden = true
      view.style.cssText = style
    }
  }
  return { paint, save, restore, close: () => dialog.close() }
}
