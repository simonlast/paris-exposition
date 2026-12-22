import { shopInView, type ShopFace } from './shopGuide'
import { discrepancies, displays, localViews, museumViews, secondViews } from './shopDisplays'
import { future } from './future'
import { comparisons } from './comparisons'
import { photoOrbs } from './photoOrbs'
import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'
import './sources/sources.css'
import { directoryUI } from './directory'
import { file } from './files.ts'
import { bookmark, parseBookmark, revision } from './bookmark'
import {
  findMatch,
  comparisonViews,
  departureHeight,
  photoPath,
  walkingAxis,
  type Match,
} from './matches'
import { shell } from './shell'
import { drag, bindKeys } from './controls'
import { createStride } from './stride'
import { icon, button, el, escape } from './icons'
import {
  flightFloor,
  places,
  rad,
  stops,
  approach,
  walkable,
  walkStep,
  walkingEye,
  dist,
  type View,
  type Place,
} from './model'
import { chart } from './chart'
import { pick, towards, type Ray } from './sources/pick'
import type { Sources } from './sources/panel'
import type { Subject } from './sources/catalogue'
import type { PerspectiveCamera } from 'three'
import {
  archive,
  credit,
  photoDialog,
  plateSource,
  link,
  type Photo,
  type Records,
} from './references'

const stride = createStride()
el('app').innerHTML = shell
const canvas = el<HTMLCanvasElement>('view'),
  plan = el<HTMLCanvasElement>('plan')
const minimap = chart(el('radar'), true),
  map = chart(plan)
let view: View = { ...stops[0] },
  index = 0,
  site: Place | undefined,
  screen = 'explore',
  dirty = true
let matched: Match | undefined
let data: Records | undefined, draw: Awaited<ReturnType<typeof import('./world').world>> | undefined
let hasMap = false,
  air = true,
  keys = new Set<string>(),
  timer = 0
const message = (s: string) => {
  el('toast').textContent = s
  el('toast').hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (el('toast').hidden = true), 2900)
}
const preview = (p: Photo) => photoDialog(p, go, (i) => visit(places[i]), align)
// The catalogue is fetched once the scene is up, or on the first request.
let sources: Sources | undefined, fetching: Promise<Sources> | undefined
let focus: string | undefined
let eye: PerspectiveCamera | undefined
function loadSources() {
  fetching ??= Promise.all([import('./sources/panel'), records]).then(([{ createSources }, { images }]) => {
    sources = createSources(images, {
      align,
      show: (id) => {
        if (screen !== 'explore') change('explore')
        inspect(id)
      },
      visit: seeSubject,
    })
    countSources()
    return sources
  })
  return fetching
}
function subjectHere() {
  return focus ?? site?.ref ?? (matched && sources?.all.find((s) => s.id === matched!.id)?.supports[0]) ?? stops[index].ref
}
function countSources() {
  if (!sources) return
  const n = sources.list(subjectHere()).length
  el('sourceCount').textContent = n ? String(n) : ''
}
function inspect(id: string) {
  focus = id
  showNotes()
}
function seeSubject(s: Subject) {
  const p = places.find((q) => q.ref === s.id) ?? places.find((q) => q.ref === s.place)
  if (p) visit(p)
  else if (s.x !== undefined && s.z !== undefined) {
    change('explore')
    view = { x: s.x, z: s.z, y: walkingEye, yaw: 0, pitch: 0 }
  }
  inspect(s.id)
}
const getPhoto = (id: string) => data?.images.find((p) => p.id === id && p.license)
function togglePanel(id: string, visible: boolean) {
  el(id).hidden = !visible
}
// Keep one live WebGL canvas. Its image rectangle and the scan always have identical dimensions.
function resizePair() {
  if (!matched) return
  const stacked = innerWidth < innerHeight * 0.92
  const top = el('pair').getBoundingClientRect().top
  // An open source panel sits beside the pair, never over it.
  const beside = !stacked && !el('notes').hidden ? el('notes').offsetWidth + 24 : 0
  const width = innerWidth - 24 - beside,
    height = innerHeight - top - 76
  const w = Math.floor(
    Math.min(
      stacked ? width : (width - 12) / 2,
      (stacked ? (height - 62) / 2 : height - 30) * matched.aspect,
    ),
  )
  const h = Math.round(w / matched.aspect)
  const x = Math.round((innerWidth - beside - (stacked ? w : 2 * w + 12)) / 2),
    y = Math.round(top + height / 2 - (stacked ? h + 16 : h / 2) + 12)
  for (const [i, pane] of [el('original'), canvas].entries()) {
    const left = x + (stacked ? 0 : i * (w + 12)),
      py = y + (stacked ? i * (h + 32) : 0)
    Object.assign(pane.style, { left: left + 'px', top: py + 'px', width: w + 'px', height: h + 'px' })
    const label = el(i ? 'rendered' : 'historical')
    label.style.top = py - 24 + 'px'
    // On short landscape screens, let wide captions extend away from the centre gap.
    const overflow = Math.max(0, label.offsetWidth - w)
    label.style.left = Math.round(left - overflow * (stacked ? 0.5 : 1 - i)) + 'px'
  }
}
function leavePair() {
  if (!matched) return
  if (!el('notes').hidden) closeNotes()
  if (view.x === matched.x && view.z === matched.z)
    Object.assign(view, walkingAxis(matched), {
      y: departureHeight(matched),
    })
  matched = undefined
  document.body.classList.remove('paired')
  el('pair').hidden = true
  Object.assign(canvas.style, { left: '', top: '', width: '100%', height: '100%' })
  dirty = true
}
function align(m: Match) {
  change('explore')
  matched = m
  index = m.stop
  // Some plots have two buildings. Name the one nearer to the camera.
  site = places
    .filter((p) => p.ref === m.ref)
    .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]
  air = !!m.flight
  el('fromHere').innerHTML = air
    ? 'Fly from here ' + icon('Bird')
    : 'Walk from here ' + icon('Footprints')
  el('rendered').textContent = m.scope
    ? 'Provisional · ' + m.scope.split(' · ').at(-1)
    : 'Reconstruction · estimated camera'
  view = { x: m.x, z: m.z, y: m.y, yaw: m.yaw, pitch: m.pitch }
  focus = undefined
  el('notes').hidden = true
  el('pair').hidden = false
  const img = el<HTMLImageElement>('original')
  img.src = photoPath(m)
  img.alt = getPhoto(m.id)?.title || m.name
  el('historical').innerHTML = escape(m.name) + ' · 1925 · ' + plateSource(m, m.id)
  el('score').hidden = m.id !== '751'
  document.body.classList.add('paired')
  describe()
  resizePair()
}
el('otherPlate').onclick = () =>
  align(comparisonViews[(comparisonViews.indexOf(matched!) + 1) % comparisonViews.length])
el('fromHere').onclick = leavePair
el('score').onclick = () => {
  const url = new URL(location.href)
  url.hash = ''
  url.searchParams.set('study', 'ronde')
  location.href = url.href
}
const gallery = comparisons(canvas, align, shareURL)
const screens = ['explore', 'map', 'archive', 'comparisons']
function change(name: string) {
  leavePair()
  endComparison()
  hidePointed()
  el('toast').hidden = true
  document.body.classList.remove('immersive')
  if (screen === 'comparisons' && name !== screen) gallery.close()
  screen = name
  stride.stop()
  keys.clear()
  document.body.dataset.page = name
  for (const n of screens) {
    togglePanel(n, n === name)
    el(n + 'Btn').setAttribute('aria-pressed', String(name === n))
  }
  canvas.hidden = name !== 'explore'
  if (name === 'archive') catalogue?.display()
  if (name === 'map') {
    if (!hasMap) {
      map.fit()
      hasMap = true
    }
    map.draw(view)
  }
  dirty = true
}
function endComparison() {
  el('comparison').hidden = true
}
let displayedAir: boolean | undefined
// Prepare the fixed stop labels once. A layout during a walk also makes Blink
// recompute mouse hover before the next animation callback.
function caption(name: string, zone: string, number: string) {
  const label = document.createElement('div')
  label.innerHTML = '<div class="eyebrow"><i></i><span></span></div><h1></h1>'
  const heading = label.querySelector('h1')!
  const area = label.querySelector('span')!
  const counter = document.createElement('span')
  heading.textContent = name
  area.textContent = zone
  counter.innerHTML = number
  label.style.visibility = counter.style.visibility = 'hidden'
  el('captions').append(label)
  el('counts').append(counter)
  return { label, heading, area, counter }
}
const captions = stops.map((s, i) =>
  caption(s.name, s.zone, `${String(i + 1).padStart(2, '0')} <em>/</em> ${stops.length}`),
)
const placeCaption = caption('', '', '')
let active: ReturnType<typeof caption> | undefined
let inspected: ShopFace | undefined
function facingShop() {
  return air || matched || (site && site.kind !== 'shops') ? undefined : shopInView(view)
}
function labelShop(shop: ShopFace | undefined) {
  inspected = shop
  const zone = el('zone')
  zone.classList.toggle('shop', !!shop)
  if (!shop) {
    zone.textContent = site ? 'Plan nº ' + site.ref : stops[index].zone
    return
  }
  const title = shop.id === 'WNStreet4' ? 'Rustica · sign under review' : shop.name
  zone.textContent = '№ ' + shop.number + ' · ' + title
}
function describe() {
  const next = site ? placeCaption : captions[index]
  if (site) {
    next.heading.textContent = site.name
    next.area.textContent = 'Plan nº ' + site.ref
    next.counter.textContent = '№ ' + site.ref
  }
  if (next !== active) {
    if (active) {
      active.heading.removeAttribute('id')
      active.area.removeAttribute('id')
      active.counter.removeAttribute('id')
      active.label.style.visibility = active.counter.style.visibility = 'hidden'
    }
    next.heading.id = 'title'
    next.area.id = 'zone'
    next.counter.id = 'count'
    next.label.style.visibility = next.counter.style.visibility = 'visible'
    active = next
  }
  labelShop(facingShop())
  // Changing streets does not change navigation mode. Keep the live
  // icon and hint in place while the position caption changes.
  if (air !== displayedAir) {
    displayedAir = air
    el('walk').innerHTML = air
      ? icon('Footprints', 20) + 'Start walking'
      : icon('Bird', 21) + 'Aerial view'
    el('hint').textContent = air ? 'Drag to look · Scroll for altitude' : 'WASD to move · Drag to look'
  }
  focus = undefined
  countSources()
  if (!el('notes').hidden) showNotes()
}
function go(i: number) {
  index = (i + stops.length) % stops.length
  site = undefined
  leavePair()
  view = { ...stops[index] }
  air = view.y > 3
  if (!air) view.y = walkingEye
  change('explore')
  describe()
}
function visit(p: Place) {
  site = p
  view = approach(p)
  air = view.y > 3
  change('explore')
  describe()
}
function shopEvidence(shop: ShopFace) {
  const { id, number, side } = shop
  const evidence = [museumViews[id], secondViews[id], 'CNAM-V-21', 'CNAM-V-22']
    .map((key) => future.find((s) => s.id === key))
    .map((s) =>
      s
        ? link(
            s.source,
            s.kind === 'Period photograph'
              ? (s.source.includes('#page=') ? 'Photo in PDF · ' : 'Photograph · ') + s.title
              : s.title.split(' · ').at(-1)!,
          )
        : '',
    )
    .join('')
  const note =
    discrepancies[id] ??
    (id.endsWith('7') && id[1] === 'N'
      ? 'This side window sits between two recorded shops. The plans leave its tenant uncertain.'
      : museumViews[id] || localViews[id]
        ? 'A period photograph guides this reconstruction. Colours and parts of the display are estimates.'
        : 'The plan identifies the concession. The arrangement and colours shown here are an interpretation.')
  return (
    '<div class="eyebrow">Plan V · ' +
    number +
    ' · ' +
    side +
    '</div><p>' +
    escape(note) +
    '</p><div class="links">' +
    evidence +
    '</div>'
  )
}
function closeNotes() {
  el('notes').hidden = true
  focus = undefined
  countSources()
  if (matched) {
    resizePair()
    dirty = true
  }
}
// A place chosen in the scene or beside a comparison shows its sources
// without moving the visitor.
function showSubject() {
  const id = subjectHere()
  const host = el('notes')
  const place = places.find((p) => p.ref === id)
  const fill = (s: Sources) => {
    const subject = s.known.get(id)
    const near = matched || (place && dist(place, view) < Math.max(place.w, place.d) / 2 + 14)
    host.innerHTML = `${button('closeNotes', 'Close sources', 'X')}<div class="eyebrow">Sources${place ? ' · Plan nº ' + escape(id) : ''}</div><h2>${escape(subject?.name ?? 'Sources')}</h2>${place && !near ? '<button id="goThere">' + icon('Footprints', 16) + ' Go there</button>' : ''}<div id="evidence"></div>`
    el('closeNotes').onclick = closeNotes
    if (place && !near) el('goThere').onclick = () => visit(place)
    s.evidence(el('evidence'), id)
    host.scrollTop = 0
  }
  host.hidden = false
  if (sources) fill(sources)
  else {
    host.innerHTML = '<div class="eyebrow">Sources</div>'
    void loadSources().then((s) => {
      if (!host.hidden && subjectHere() === id) fill(s)
    })
  }
  countSources()
  if (matched) {
    resizePair()
    dirty = true
  }
}
function showNotes() {
  if (focus || matched) {
    showSubject()
    return
  }
  const shop = facingShop()
  const s = stops[index],
    photo = getPhoto(shop ? localViews[shop.id] : site?.photo || s.photo)
  const ref = site?.ref || s.ref
  el('notes').innerHTML =
    `${button('closeNotes', 'Close field notes', 'X')}<div class="eyebrow">Field notes · ${shop ? 'Boutique ' + shop.number : ref}</div><h2>${shop ? escape(shop.name) : site?.name || s.name}</h2>
 ${photo ? `<button id="enlarge" aria-label="Enlarge photograph"><img src="./photos/${photo.id}.jpg" alt="${escape(photo.title)}">${icon('Maximize2')}</button>${credit(photo)}<button id="compare">${icon('Frame')} Compare with scene</button>` : ''}
 ${
   shop
     ? '<p>' + escape(displays[shop.id]) + '.</p>' + shopEvidence(shop)
     : `<p>${site ? 'The plot measures about ' + Math.round(site.w) + ' × ' + Math.round(site.d) + ' m on the plan.' : s.note}</p>`
 }<div id="evidence"></div>`
  if (photo) {
    el('enlarge').onclick = () => preview(photo)
    el('compare').onclick = () => {
      const plate = el<HTMLImageElement>('plate')
      plate.src = './photos/' + photo.id + '.jpg'
      plate.alt = photo.title
      const slider = el<HTMLInputElement>('opacity')
      const opacity = () => (plate.style.opacity = String(Number(slider.value) / 100))
      slider.oninput = opacity
      opacity()
      el('notes').hidden = true
      el('comparison').hidden = false
    }
  }
  el('closeNotes').onclick = closeNotes
  el('notes').hidden = false
  const host = el('evidence')
  void loadSources().then((all) => {
    if (host.isConnected) all.evidence(host, ref, shop?.id)
  })
}
el('closeCompare').onclick = endComparison
function mode() {
  leavePair()
  if (air) {
    const x = view.x,
      z = view.z
    if (!walkable(x, z)) {
      message('Move above an open path to start walking.')
      return
    }
    // Lead from the overlook to the central avenue on the bridge.
    if (dist(view, stops[0]) < 3) {
      view = { x: 0, z: 55, y: walkingEye, yaw: 0, pitch: 3 }
    }
    view.y = walkingEye
    view.pitch = Math.max(-10, view.pitch)
  } else {
    view.y = 36
    view.pitch = -24
  }
  stride.stop()
  air = !air
  dirty = true
  describe()
}
function nearest() {
  const closest =
    Math.abs(view.x) < 21 && Math.abs(view.z) < 72
      ? stops[view.z > 0 ? 0 : 1]
      : stops.reduce((a, b) => (dist(a, view) < dist(b, view) ? a : b))
  if (site && dist(site, view) < Math.max(site.w, site.d) / 2 + 36) return
  const next = stops.indexOf(closest)
  if (site || (next !== index && (next < 2 || dist(stops[index], view) > dist(closest, view) + 12))) {
    index = next
    site = undefined
    describe()
  }
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
function altitude(d: number) {
  if (!air) return
  view.y = clamp(view.y + d, flightFloor(view.x, view.z), 165)
  dirty = true
}
function update(dt: number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  const fast = keys.has('shift')
  const f = axis('w', 's'),
    r = axis('d', 'a'),
    up = axis('e', 'q')
  const flight = air ? (fast ? 3 : 1) * Math.max(12, view.y * 0.64) * dt : 0
  if (up) altitude(up * dt * 28)
  if (!f && !r) {
    stride.stop()
    return
  }
  const step = air ? flight / Math.hypot(f, r) : stride.step(dt, f, r, fast)
  if (!step) return
  leavePair()
  const a = rad * view.yaw
  const dx = (Math.sin(a) * f + Math.cos(a) * r) * step,
    dz = (-Math.cos(a) * f + Math.sin(a) * r) * step
  if (air) {
    if (view.y >= flightFloor(view.x + dx, view.z)) view.x = clamp(view.x + dx, -840, 374)
    if (view.y >= flightFloor(view.x, view.z + dz)) view.z = clamp(view.z + dz, -424, 631)
  } else walkStep(view, dx, dz)
  dirty = true
  nearest()
}
let lastTime: number | undefined,
  renderTime = -1e4
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function frame(time: number) {
  const delta = lastTime === undefined ? 0 : Math.max(0, (time - lastTime) / 1000)
  const dt = Math.min(0.07, delta)
  lastTime = time
  if (screen === 'explore' && draw) {
    // Restart gently after a long interruption. Even on a slow device
    // advance by at most one bounded frame, never the entire pause.
    if (delta > 0.25 && !air) stride.stop()
    update(dt)
    // Animate visible sky or water at a low idle cadence. Walking stays at display rate.
    const onStreet = Math.abs(view.x) < 8.49 && Math.abs(view.z) < 62 && !air
    const motion = !matched && !reduceMotion.matches
    const water = !onStreet && Math.abs(view.z + view.x * 0.1) < 97
    const sky = view.pitch > (canvas.clientWidth < canvas.clientHeight ? -35 : -27.5)
    // Within the channel, glints change much faster than the drifting sky.
    const idleMs = water && (air || Math.abs(view.x) >= 16) ? 32 : 100
    if (dirty || (motion && (sky || water) && time - renderTime >= idleMs)) {
      draw(view, motion ? time : 0, matched)
      if (dirty) {
        minimap.draw(view)
        const shop = facingShop()
        if (shop !== inspected) {
          labelShop(shop)
          if (!el('notes').hidden) showNotes()
        }
      }
      dirty = false
      renderTime = time
    }
  }
  if (screen === 'comparisons' && draw) gallery.paint(draw)
  requestAnimationFrame(frame)
}
window.addEventListener('blur', stride.stop)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear()
    stride.stop()
    lastTime = undefined
  }
})
bindKeys(keys, {
  exploring: () => screen === 'explore',
  home: () => go(0),
  mode,
  toggleMap: () => change(screen === 'map' ? 'explore' : 'map'),
  exitPanel: () => {
    if (screen === 'map' && !el('choice').hidden) {
      choose()
      return
    }
    closeNotes()
    change('explore')
  },
})
drag(canvas, (dx, dy) => {
  leavePair()
  view.yaw -= dx * 0.19
  view.pitch = clamp(view.pitch + dy * 0.18, -85, 84)
  dirty = true
  hidePointed()
}, (x, y) => {
  const found = matched ? undefined : pointAt(x, y)
  if (!found) return
  const p = places.find((q) => q.ref === found.id)
  // A tap on a shop front keeps its own notes when the visitor faces it.
  if (p?.kind === 'shops' && facingShop()) {
    focus = undefined
    showNotes()
  } else inspect(found.id)
})
function pointAt(x: number, y: number) {
  if (!eye || !sources || screen !== 'explore') return
  const e = eye.matrixWorld.elements,
    inverse = eye.projectionMatrixInverse.elements
  const u = (x / canvas.clientWidth) * 2 - 1,
    v = 1 - (y / canvas.clientHeight) * 2
  const a = u * inverse[0] + inverse[12],
    b = v * inverse[5] + inverse[13]
  const length = Math.hypot(a, b, 1)
  const turn = (i: number) => (e[i] * a + e[4 + i] * b - e[8 + i]) / length
  const ray: Ray = { x: e[12], y: e[13], z: e[14], dx: turn(0), dy: turn(1), dz: turn(2) }
  const shop = air ? undefined : shopInView({ ...view, ...towards(ray) })
  const id = shop ? '61' : pick(ray, gardens())
  const subject = id && sources.known.get(id)
  return subject ? { id, subject, shop } : undefined
}
let plots: Subject[] | undefined
const gardens = () =>
  (plots ??= [...sources!.known.values()].filter((s) => s.kind === 'garden' && s.x !== undefined))
const hidePointed = () => {
  el('pointed').hidden = true
  canvas.style.cursor = ''
}
let pointing = 0
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || pointing) return
  pointing = requestAnimationFrame(() => {
    pointing = 0
    const found = matched || !el('notes').hidden ? undefined : pointAt(e.offsetX, e.offsetY)
    if (!found) return hidePointed()
    const n = sources!.list(found.id).length
    const tag = el('pointed')
    tag.textContent =
      (found.shop ? found.shop.name : found.subject.name) + (n ? ' · ' + n + (n === 1 ? ' source' : ' sources') : ' · from the plan only')
    tag.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 290)}px,${e.clientY + 18}px)`
    tag.hidden = false
    canvas.style.cursor = 'pointer'
  })
})
canvas.addEventListener('pointerleave', hidePointed)
canvas.onwheel = (e) => {
  e.preventDefault()
  altitude(clamp(e.deltaY * 0.041, -9, 9))
}
const { choose, renderMap } = directoryUI(plan, map, () => view, change, getPhoto, preview, visit)
for (const n of screens) el(n + 'Btn').onclick = () => change(n)
el('details').onclick = () => {
  endComparison()
  if (el('notes').hidden) showNotes()
  else closeNotes()
}
el('pairSources').onclick = () => (el('notes').hidden ? showNotes() : closeNotes())
el('next').onclick = () => go(index + 1)
el('prev').onclick = () => go(index - 1)
el('brand').onclick = () => go(0)
el('walk').onclick = () => {
  mode()
  el('walk').blur()
}
if (!document.fullscreenEnabled) el('fullscreen').hidden = true
el('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    message('Fullscreen is unavailable in this browser.')
  }
}
el('guide').onclick = () => {
  stride.stop()
  keys.clear()
  const report = new URL('https://github.com/simonlast/paris-exposition/issues/new')
  report.searchParams.set(
    'body',
    [
      'What happened?',
      '',
      'What did you expect?',
      '',
      'Steps to reproduce',
      '',
      'View: ' + shareURL(),
      'Build: ' + revision,
    ].join('\n'),
  )
  el<HTMLAnchorElement>('feedback').href = report.href
  el<HTMLDialogElement>('help').showModal()
}
el('closeHelp').onclick = () => el<HTMLDialogElement>('help').close()

let catalogue: ReturnType<typeof archive> | undefined
function shareURL() {
  const params = new URLSearchParams()
  if (screen === 'comparisons') gallery.save(params)
  if (screen === 'map') params.set('map', map.snapshot())
  if (screen === 'archive') catalogue?.save(params)
  if (screen === 'explore') {
    if (matched) params.set('match', matched.id)
    if (focus) params.set('sources', focus)
    if (!el('notes').hidden) params.set('notes', '1')
    if (!el('comparison').hidden) params.set('opacity', el<HTMLInputElement>('opacity').value)
  }
  return bookmark({ index, view, site, screen, air }, params)
}
el('share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareURL())
    message('View link copied')
  } catch {
    message('Clipboard access is blocked. Allow clipboard access to share this view.')
  }
}
function restore() {
  const state = parseBookmark(location.hash)
  el('notes').hidden = true
  if (!state) {
    go(0)
    return
  }
  index = state.index
  leavePair()
  view = state.view
  air = state.air
  site = state.site
  change(state.screen)
  describe()
  const params = state.options
  if (screen === 'comparisons') gallery.restore(params)
  const match = findMatch(params.get('match'))
  if (screen === 'explore' && match) {
    align(match)
    if (params.has('notes')) showNotes()
    return
  }
  const chosen = params.get('sources')
  if (screen === 'explore' && chosen) {
    void loadSources().then((s) => s.known.has(chosen) && inspect(chosen))
    return
  }
  if (screen === 'map') {
    const [x, z, scale, i] = (params.get('map') || '').split(',').map(Number)
    if ([x, z, scale].every(Number.isFinite) && scale > 0 && scale <= 12) {
      map.locate({ x, z }, scale)
      choose(places[i])
    }
  }
  if (screen === 'archive') catalogue?.restore(params)
  if (screen === 'explore' && (params.has('notes') || params.has('opacity'))) {
    showNotes()
    if (params.has('opacity')) {
      el<HTMLInputElement>('opacity').value = params.get('opacity')!
      el('compare')?.click()
    }
  }
}
window.addEventListener('hashchange', restore)
window.addEventListener('resize', () => {
  resizePair()
  dirty = true
  if (screen === 'map') renderMap()
})
restore()
const records: Promise<Records> = Promise.all(['images', 'plates'].map((name) => fetch(file('./data/' + name + '.json')).then((r) => r.json())))
  .then(([images, plates]) => ({ images, plates }))
records
  .then((loaded) => {
    data = loaded
    catalogue = archive(data, preview, align, loadSources)
    if (location.hash) restore()
    else if (!el('notes').hidden) showNotes()
  })
  .catch(() => {
    el('archive').innerHTML = '<p>The catalogue could not load. Reload the page to retry.</p>'
  })
function displayError(text: string) {
  draw = undefined
  el('load').hidden = false
  el('load').textContent = text
}
canvas.addEventListener('webglcontextlost', () =>
  displayError('3D connection lost. Reload to restart the exhibition.'),
)
import('./world')
  .then(async ({ world }) => {
    const orbs = photoOrbs(align)
    draw = await world(canvas, (camera) => {
      eye = camera
      orbs(camera)
    })
    el('load').hidden = true
    frame(performance.now())
    // Wait until the first views have settled before reading the catalogue.
    setTimeout(() => void loadSources(), 1500)
  })
  .catch((e) => {
    console.error(e)
    displayError('Unable to start 3D. Check that WebGL 2 is enabled, then reload.')
  })
