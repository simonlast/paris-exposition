import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'
import { archive } from './archive'
import { bookmark, parseBookmark } from './bookmark'
import { bindKeys, drag, lift, stick } from './controls'
import {
  climb,
  confine,
  entrance,
  flight,
  landing,
  look,
  mapHeight,
  openGround,
  overWater,
  sink,
  summit,
  type Flight,
} from './flight'
import { el } from './icons'
import { departureHeight, findMatch, walkingAxis, type Match } from './matches'
import {
  approach,
  dist,
  flightFloor,
  places,
  rad,
  stops,
  walkable,
  walkingEye,
  walkStep,
  type Place,
  type View,
} from './model'
import { pair } from './pair'
import { photoOrbs } from './photoOrbs'
import { shell } from './shell'
import { createStride } from './stride'

const stride = createStride()
el('app').innerHTML = shell
const canvas = el<HTMLCanvasElement>('view')
let view: View = { ...entrance },
  index = 0,
  site: Place | undefined,
  air = false,
  screen = 'explore',
  dirty = true
let matched: Match | undefined
let draw: Awaited<ReturnType<typeof import('./world').world>> | undefined
const keys = new Set<string>()
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))

// Everything in the scene is one continuous movement. A flight follows a
// planned path, and a scroll eases towards a height.
let flying: (Flight & { time: number }) | undefined
let saved = 0
let height: number | undefined
let before: { view: View; air: boolean; screen: string } | undefined

// Above eye level, or low over the river.
const aloft = (v: View) => Math.abs(v.y - walkingEye) > 0.001 || !walkable(v.x, v.z)
function halt() {
  flying = height = undefined
}
function settle() {
  halt()
  air = aloft(view)
  if (!air) view.y = walkingEye
  stride.stop()
  dirty = true
  nearest()
}
function fly(to: View) {
  if (matched) leavePair()
  change('explore')
  halt()
  stride.stop()
  if (reduceMotion.matches) {
    view = { ...to }
    settle()
  } else {
    air = true
    flying = { ...flight(view, to), time: 0 }
    dirty = true
  }
  tabs()
}
const high = () => (flying ? flying.to.y : (height ?? view.y)) > 260
function tabs() {
  const page = screen === 'archive' ? screen : high() ? 'map' : 'explore'
  if (document.body.dataset.page === page) return
  document.body.dataset.page = page
  for (const n of ['explore', 'archive'])
    el(n + 'Btn').setAttribute('aria-pressed', String((page === 'archive') === (n === 'archive')))
}
function change(name: string) {
  screen = name
  keys.clear()
  stride.stop()
  document.body.classList.remove('immersive')
  el('explore').hidden = name !== 'explore'
  el('archive').hidden = name !== 'archive'
  canvas.hidden = name !== 'explore'
  if (name === 'archive') wall.open()
  tabs()
  dirty = true
  remember()
}

// Name the nearest place for screen readers. Nothing is drawn on the scene.
function describe() {
  const name = site ? site.name : high() ? 'The whole exhibition' : stops[index].name
  if (el('title').textContent !== name) el('title').textContent = name
}
function nearest() {
  if (!site || dist(site, view) > Math.max(site.w, site.d) / 2 + 36) {
    site = undefined
    index =
      Math.abs(view.x) < 21 && Math.abs(view.z) < 72
        ? view.z > 0
          ? 0
          : 1
        : stops.reduce((a, s, i) => (dist(s, view) < dist(stops[a], view) ? i : a), 0)
  }
  describe()
}

const wall = archive(align, (p) => {
  site = p
  fly({ ...approach(p), y: walkingEye })
  describe()
})
const plates = pair(canvas, {
  changed: () => (dirty = true),
  enter: () => leavePair(),
  close: closePair,
})
function align(m: Match) {
  // Closing returns to wherever the photograph was opened.
  if (!matched) before = { view: flying ? { ...flying.to } : { ...view }, air, screen }
  halt()
  change('explore')
  matched = m
  index = m.stop
  // Some plots have two buildings. Name the one nearer to the camera.
  site = places
    .filter((p) => p.ref === m.ref)
    .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]
  air = !!m.flight
  view = { x: m.x, z: m.z, y: m.y, yaw: m.yaw, pitch: m.pitch }
  plates.show(m)
  describe()
}
// Step out of the photograph and into the scene at the same spot.
function leavePair() {
  if (!matched) return
  Object.assign(view, walkingAxis(matched), { y: departureHeight(matched) })
  // An aeroplane's station lies above the map. Leave it into the map view.
  if (view.y > summit.y) view = { ...summit }
  matched = undefined
  plates.hide()
  tabs()
}
function closePair() {
  if (!matched) return
  leavePair()
  if (!before) return
  view = { ...before.view }
  change(before.screen)
  settle()
}
el('previousPlate').onclick = () => align(plates.step(-1))
el('otherPlate').onclick = () => align(plates.step(1))

const lens = () => (canvas.clientWidth < canvas.clientHeight ? 70 : 55)
const under = (p: { x: number; y: number }) =>
  look(
    view,
    (p.x / canvas.clientWidth) * 2 - 1,
    1 - (p.y / canvas.clientHeight) * 2,
    lens(),
    canvas.clientWidth / canvas.clientHeight,
  )
const land = (p: ReturnType<typeof look>) => {
  const to = p && landing(p)
  if (!to) return
  site = p.place
  fly(to)
}
// Straight down, or to the nearest path, still facing the same way.
function touchDown() {
  const spot = openGround(view.x, view.z)
  if (spot) fly({ ...spot, y: walkingEye, yaw: view.yaw, pitch: 0 })
}
function rise(to: number) {
  const top = { ...view }
  climb(top, to)
  fly(top)
}
// Scroll by a distance in pixels. The step grows with height, so the ground
// approaches at an even pace.
function scroll(pixels: number) {
  if (matched || screen !== 'explore' || !pixels) return
  if (flying) {
    halt()
    settle()
  }
  const from = height ?? view.y
  if (!air && pixels < 0) return
  air = true
  stride.stop()
  height = clamp(
    from + clamp(pixels, -240, 240) * (0.012 + Math.max(0, from) * 0.0018),
    overWater(view.x, view.z) ? flightFloor(view.x, view.z) : walkingEye,
    summit.y,
  )
  tabs()
}
function advance(dt: number) {
  if (flying) {
    flying.time += dt
    view = flying.at(flying.time)
    dirty = true
    if (flying.time >= flying.duration) settle()
    return
  }
  if (height === undefined) return
  let y = view.y + (height - view.y) * (1 - Math.exp(-dt * 9))
  if (Math.abs(height - y) < 0.004 * Math.max(2, height)) y = height
  if (y < view.y) {
    // Close to the ground there is only one place to go.
    if (height < 4 && !overWater(view.x, view.z)) height = walkingEye
    sink(view, y)
    if (view.y > y) {
      dirty = true
      return
    }
  } else climb(view, y)
  dirty = true
  if (y === height) settle()
}

function update(dt: number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  const fast = keys.has('shift')
  const f = axis('w', 's'),
    r = axis('d', 'a'),
    up = axis('e', 'q')
  if (up) scroll(up * dt * 900)
  if (!f && !r) {
    stride.stop()
    return
  }
  if (flying) {
    halt()
    settle()
  }
  const soar = air ? (fast ? 3 : 1) * Math.max(12, view.y * 0.64) * dt : 0
  const step = air ? soar / Math.hypot(f, r) : stride.step(dt, f, r, fast)
  if (!step) return
  leavePair()
  const a = rad * view.yaw
  const dx = (Math.sin(a) * f + Math.cos(a) * r) * step,
    dz = (-Math.cos(a) * f + Math.sin(a) * r) * step
  if (air) {
    if (view.y >= flightFloor(view.x + dx, view.z)) view.x += dx
    if (view.y >= flightFloor(view.x, view.z + dz)) view.z += dz
    confine(view)
  } else {
    walkStep(view, dx, dz)
  }
  dirty = true
  nearest()
}

// Copying the address shares the view. Write it only at rest.
function remember() {
  clearTimeout(saved)
  saved = window.setTimeout(save, 500)
}
function save() {
  clearTimeout(saved)
  saved = 0
  const params = new URLSearchParams()
  if (matched) {
    params.set('match', matched.id)
    plates.save(params)
  }
  const at = flying ? flying.to : view
  const hash = bookmark({ index, view: at, site, screen, air: matched ? air : aloft(at) }, params)
  if (hash !== location.hash) history.replaceState(null, '', location.search + hash)
}
window.addEventListener('pagehide', save)

let lastTime: number | undefined,
  renderTime = -1e4
function frame(time: number) {
  const delta = lastTime === undefined ? 0 : Math.max(0, (time - lastTime) / 1000)
  const dt = Math.min(0.07, delta)
  lastTime = time
  if (screen === 'explore' && draw) {
    // Restart gently after a long interruption. Even on a slow device
    // advance by at most one bounded frame, never the entire pause.
    if (delta > 0.25 && !air) stride.stop()
    update(dt)
    advance(dt)
    // Animate visible sky or water at a low idle cadence. Walking stays at display rate.
    const onStreet = Math.abs(view.x) < 8.49 && Math.abs(view.z) < 62 && !air
    const motion = !matched && !reduceMotion.matches
    const water = !onStreet && Math.abs(view.z + view.x * 0.1) < 97
    const sky = view.pitch > (canvas.clientWidth < canvas.clientHeight ? -35 : -27.5)
    // Within the channel, glints change much faster than the drifting sky.
    const idleMs = water && (air || Math.abs(view.x) >= 16) ? 32 : 100
    if (dirty || (motion && (sky || water) && time - renderTime >= idleMs)) {
      draw(view, motion ? time : 0, matched, matched && plates.crop())
      if (dirty) {
        tabs()
        remember()
      }
      dirty = false
      renderTime = time
    }
  }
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

function toGround() {
  if (screen === 'archive') return change('explore')
  if (matched) return leavePair()
  if (high()) touchDown()
}
bindKeys(keys, {
  exploring: () => screen === 'explore',
  home: () => fly(entrance),
  map() {
    if (matched) leavePair()
    if (high() && screen === 'explore') touchDown()
    else rise(summit.y)
  },
  lift() {
    if (matched) leavePair()
    else if (air) touchDown()
    else rise(36)
  },
  step(by) {
    if (matched) align(plates.step(by))
    return !!matched
  },
  escape() {
    if (matched) closePair()
    else if (screen === 'archive') change('explore')
    else if (document.body.classList.contains('immersive')) document.body.classList.remove('immersive')
    else if (high()) touchDown()
  },
})
stick(el('stick'), keys)
drag(canvas, {
  start() {
    if (flying) settle()
  },
  move(from, to) {
    if (matched) return
    const a = view.y > mapHeight && under(from),
      b = a && under(to)
    if (a && b) {
      // Hold the ground under the pointer.
      view.x += a.x - b.x
      view.z += a.z - b.z
      confine(view)
      nearest()
    } else {
      view.yaw -= (to.x - from.x) * 0.19
      view.pitch = clamp(view.pitch + (to.y - from.y) * 0.18, -85, 84)
    }
    dirty = true
  },
  pinch: (ratio) => scroll(-Math.log(ratio) * 900),
  tap(at) {
    if (!matched && air && view.y > 12) land(under(at))
  },
})
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    scroll(lift(e))
  },
  { passive: false },
)
el('exploreBtn').onclick = toGround
el('archiveBtn').onclick = () => {
  if (matched) leavePair()
  if (flying) {
    view = { ...flying.to }
    settle()
  }
  change('archive')
}
el('brand').onclick = () => fly(entrance)

// After a click, give Space back to the scene. Keyboard focus stays put.
for (const b of document.querySelectorAll<HTMLButtonElement>('header button'))
  b.addEventListener('click', (e) => e.detail && b.blur())

function restore() {
  const state = parseBookmark(location.hash)
  wall.close()
  halt()
  leavePair()
  before = undefined
  if (!state) {
    view = { ...entrance }
    site = undefined
    change('explore')
    settle()
    return
  }
  view = state.view
  const { options } = state
  if (state.screen === 'map') {
    // Links to the drawn plan open the scene from above the same spot.
    view = { ...summit }
    const [x, z, scale] = (options.get('map') || '').split(',').map(Number)
    if ([x, z, scale].every(Number.isFinite) && scale > 0) {
      climb(view, clamp(innerHeight / scale, 60, summit.y))
      view.x = x
      view.z = z + view.y / Math.tan(-view.pitch * rad)
      confine(view)
    }
  }
  change(state.screen === 'archive' || state.screen === 'comparisons' ? 'archive' : 'explore')
  settle()
  index = state.index
  site = state.site
  describe()
  const close = plates.detail(options),
    match = close?.match ?? findMatch(options.get('match'))
  if (match) {
    align(match)
    close?.apply()
  }
}
window.addEventListener('hashchange', restore)
window.addEventListener('picture', () => (dirty = true))
window.addEventListener('resize', () => {
  plates.layout()
  dirty = true
})
restore()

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
    draw = await world(canvas, photoOrbs(align), undefined, view)
    el('load').hidden = true
    frame(performance.now())
  })
  .catch((e) => {
    console.error(e)
    displayError('Unable to start 3D. Check that WebGL 2 is enabled, then reload.')
  })
