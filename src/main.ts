import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'
import { directoryUI } from './directory'
import { shell } from './shell'
import { drag, bindKeys } from './controls'
import { icon, button, el, escape } from './icons'
import { places, rad, stops, approach, walkable, dist, type View, type Place } from './model'
import { chart } from './chart'
import { archive, credit, photoDialog, link, sources, type Photo, type Records } from './references'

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
let data: Records | undefined, draw: ((v: View, t: number) => void) | undefined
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
const preview = (p: Photo) => photoDialog(p, go, (i) => visit(places[i]))
const getPhoto = (id: string) => data?.images.find((p) => p.id === id && p.license)
function togglePanel(id: string, visible: boolean) {
  el(id).hidden = !visible
}
function change(name: string) {
  endComparison()
  screen = name
  keys.clear()
  document.body.dataset.page = name
  for (const n of ['explore', 'map', 'archive']) {
    togglePanel(n, n === name)
    el(n + 'Btn').setAttribute('aria-pressed', String(name === n))
  }
  canvas.hidden = name !== 'explore'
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
function describe() {
  const s = stops[index]
  el('title').textContent = site?.name || s.name
  el('zone').textContent = site ? 'Plan nº ' + site.ref : s.zone
  el('count').innerHTML = site
    ? '№ ' + site.ref
    : `0${index + 1}`.slice(-2) + ' <em>/</em> ' + stops.length
  el('walk').innerHTML = air
    ? icon('Footprints', 20) + 'Start walking'
    : icon('Bird', 21) + 'Aerial view'
  el('hint').textContent = air ? 'Drag to look · Scroll for altitude' : 'WASD to move · Drag to look'
  if (!el('notes').hidden) showNotes()
}
function go(i: number) {
  index = (i + stops.length) % stops.length
  site = undefined
  view = { ...stops[index] }
  air = view.y > 3
  if (!air) view.y = 1.72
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
function showNotes() {
  const s = stops[index],
    photo = getPhoto(site?.photo || s.photo)
  const ref = site?.ref || s.ref
  const more = ref === '61' ? [3, 4, 5] : ref === '9' ? [7] : ref === '6' ? [6] : [2]
  el('notes').innerHTML =
    `${button('closeNotes', 'Close field notes', 'X')}<div class="eyebrow">Field notes · ${ref}</div><h2>${site?.name || s.name}</h2>
 ${photo ? `<button id="enlarge" aria-label="Enlarge photograph"><img src="./photos/${photo.id}.jpg" alt="${escape(photo.title)}">${icon('Maximize2')}</button>${credit(photo)}<button id="compare">${icon('Frame')} Compare with scene</button>` : ''}
 <p>${site ? 'The plan footprint is represented by an approximate ' + Math.round(site.w) + ' × ' + Math.round(site.d) + ' m envelope. ' + (photo ? 'The linked photograph provides a comparison for this location.' : 'The exterior is a provisional study based on the plot.') : s.note}</p>
 <div class="eyebrow">Evidence</div><p>Plan-based position · Simplified exterior</p>
 <div class="links">${[0, ...more].map((i) => link(sources[i][2], sources[i][0])).join('')}</div>`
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
  el('closeNotes').onclick = () => (el('notes').hidden = true)
  el('notes').hidden = false
}
el('closeCompare').onclick = endComparison
function mode() {
  if (air) {
    const x = view.x,
      z = view.z
    if (!walkable(x, z)) {
      message('Move above an open path to start walking.')
      return
    }
    // Lead from the overlook to the central avenue on the bridge.
    if (dist(view, stops[0]) < 3) {
      view = { x: 0, z: 55, y: 1.72, yaw: 0, pitch: 3 }
    }
    view.y = 1.72
    view.pitch = Math.max(-10, view.pitch)
  } else {
    view.y = 36
    view.pitch = -24
  }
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
  view.y = clamp(view.y + d, 5, 165)
  dirty = true
}
function update(dt: number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  const speed = (keys.has('shift') ? 3 : 1) * (air ? Math.max(12, view.y * 0.64) : 4) * dt
  const f = axis('w', 's'),
    r = axis('d', 'a'),
    up = axis('e', 'q')
  if (up) altitude(up * dt * 28)
  if (!f && !r) return
  const a = rad * view.yaw,
    step = speed / Math.hypot(f, r)
  const dx = (Math.sin(a) * f + Math.cos(a) * r) * step,
    dz = (-Math.cos(a) * f + Math.sin(a) * r) * step
  if (air || walkable(view.x + dx, view.z)) view.x = clamp(view.x + dx, -840, 374)
  if (air || walkable(view.x, view.z + dz)) view.z = clamp(view.z + dz, -424, 631)
  dirty = true
  nearest()
}
let lastTime = 0,
  renderTime = -1e4
function frame(time: number) {
  const dt = Math.min(0.07, (time - lastTime) / 1000)
  lastTime = time
  if (screen === 'explore' && draw) {
    update(dt)
    if (dirty || (Math.abs(view.z + view.x * 0.1) < 97 && time - renderTime > 100)) {
      draw(view, time)
      if (dirty) minimap.draw(view)
      dirty = false
      renderTime = time
    }
  }
  requestAnimationFrame(frame)
}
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
    el('notes').hidden = true
    change('explore')
  },
})
drag(canvas, (dx, dy) => {
  view.yaw -= dx * 0.19
  view.pitch = clamp(view.pitch + dy * 0.18, -85, 84)
  dirty = true
})
canvas.onwheel = (e) => {
  e.preventDefault()
  altitude(clamp(e.deltaY * 0.041, -9, 9))
}
const { choose, renderMap } = directoryUI(plan, map, () => view, change, getPhoto, preview, visit)
for (const n of ['map', 'archive', 'explore']) el(n + 'Btn').onclick = () => change(n)
el('details').onclick = () => {
  endComparison()
  if (el('notes').hidden) showNotes()
  else el('notes').hidden = true
}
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
  keys.clear()
  el<HTMLDialogElement>('help').showModal()
}
el('closeHelp').onclick = () => el<HTMLDialogElement>('help').close()

el('share').onclick = async () => {
  const url = new URL(location.href)
  const { x, z, y, yaw, pitch } = view
  url.hash = [index, x, z, y, yaw % 360, pitch, +air, site ? places.indexOf(site) : -1, screen]
    .map((v) => (typeof v === 'number' ? +v.toFixed(3) : v))
    .join(',')
  try {
    await navigator.clipboard.writeText(url.href)
    message('View link copied')
  } catch {
    message('Clipboard access is blocked. Allow clipboard access to share this view.')
  }
}
function restore() {
  const parts = location.hash.slice(1).split(',')
  const [i, x, z, y, yaw, pitch, f, p] = parts.slice(0, 8).map(Number)
  if (
    parts.length === 9 &&
    stops[i] &&
    [x, z, y, yaw, pitch, f, p].every(Number.isFinite) &&
    x >= -840 &&
    x <= 374 &&
    z >= -424 &&
    z <= 631 &&
    y >= 1.7 &&
    y <= 165 &&
    Math.abs(pitch) <= 86 &&
    (f || walkable(x, z))
  ) {
    index = i
    view = { x, z, y, yaw, pitch }
    air = !!f
    site = places[p]
    change(['map', 'archive'].includes(parts[8]) ? parts[8] : 'explore')
    describe()
    if (screen === 'map') {
      map.locate(view, 1.6)
      choose(site)
    }
  } else go(0)
}
window.addEventListener('hashchange', restore)
window.addEventListener('resize', () => {
  dirty = true
  if (screen === 'map') renderMap()
})
restore()
Promise.all(['images', 'plates'].map((name) => fetch('./data/' + name + '.json').then((r) => r.json())))
  .then(([images, plates]) => {
    data = { images, plates }
    archive(data, preview)
    if (!el('notes').hidden) showNotes()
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
  .then(({ world }) => {
    draw = world(canvas)
    el('load').hidden = true
    frame(performance.now())
  })
  .catch((e) => {
    console.error(e)
    displayError('Unable to start 3D. Check that WebGL 2 is enabled, then reload.')
  })
