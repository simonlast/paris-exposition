import { Box3, Matrix4, Ray, Vector3, type PerspectiveCamera } from 'three'
import { coursWalls, fittedCours } from '../places/cours/plan'
import { comparisonViews, departureHeight, thumbPath, type Match } from './matches'
import { vestibule } from '../places/italy/plan'
import {
  groundHeight,
  honourGate,
  honourWidth,
  italySteps,
  places,
  pylons,
  rad,
  landingAt,
} from '../world/model'
import { nextTry } from '../loading/pictures.ts'
import './photoOrbs.css'

// Occlude against the plan envelopes, including their orientation and height.
// The ray runs from the camera station towards the visitor, stopping at the eye.
function buildings() {
  function wall(x: number, z: number, w: number, d: number, h: number, rot: number, base = -8) {
    return {
      local: new Matrix4()
        .makeRotationY(-rot * rad)
        .setPosition(x, groundHeight(x, z), z)
        .invert(),
      bounds: new Box3(new Vector3(-w / 2, base, -d / 2), new Vector3(w / 2, h, d / 2)),
    }
  }
  const walls = pylons.map(({ x, z, w, d, h, rot }) => wall(x, z, w, d, h, rot))
  // Plots 39 and 40 project beyond the ordinary rows. Without the two
  // wings, the gangway marker shines through the western display case.
  for (const side of [-1, 1]) {
    const { x, z, half, sideEnd } = landingAt(side)
    walls.push(wall(x, (z + sideEnd) / 2, half * 2, z - sideEnd, 5.95, 0))
  }
  for (const { x, z, w, d, h, rot } of coursWalls) walls.push(wall(x, z, w, d, h, rot))
  for (const place of places) {
    if (fittedCours(place)) continue
    const { kind, x, z, w, d, h, rot } = place
    // The gardens around the basins are open to view from every side.
    if (kind === 'pool') continue
    // The Italian hall is open to view through its door.
    if (place.ref === '83') {
      const a = rot * rad,
        [c, s] = [Math.cos(a), Math.sin(a)],
        { front: f } = italySteps,
        { back, front, half, door } = vestibule
      const part = (from: number, to: number, l: number, r: number) =>
        walls.push(
          wall(
            x + (c * (from + to)) / 2 - (s * (l + r)) / 2,
            z + (s * (from + to)) / 2 + (c * (l + r)) / 2,
            to - from,
            r - l,
            h,
            rot,
          ),
        )
      part(-w / 2, f + back, -d / 2, d / 2)
      for (const [l, r, far] of [
        [-d / 2, -half, back],
        [half, d / 2, back],
        [-half, -door.half, front + 0.1],
        [door.half, half, front + 0.1],
      ])
        part(f + far, f, l, r)
      continue
    }
    // The Collectionneur's garden steps lie inside its plot, in the open. A45514.
    if (place.ref === '19') {
      walls.push(wall(x, z - 1.2, w, d - 2.4, h, rot))
      continue
    }
    // The corners of Roubaix are cut, and A46158S looks past one of them.
    if (place.ref === '16') {
      walls.push(wall(x, z, w, d - 5.9, h, rot), wall(x, z, w - 5.9, d, h, rot))
      continue
    }
    if (kind !== 'honour') {
      walls.push(wall(x, z, w, d, h, rot))
      continue
    }
    // The 70 m gate envelope spans the central avenue and eight openings.
    // Preserve sightlines through each one, including below its lintel.
    const { inner, pitch, run } = honourGate
    for (const j of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const front = z + (1.5 - k) * run
        const a = x + j * (inner + k * pitch),
          b = a + j * honourWidth(k)
        walls.push(
          wall(a + j * 0.48, front, 2.28, 1.36, h, 0),
          wall(b - j * 0.48, front, 2.28, 1.36, h, 0),
          wall((a + b) / 2, front, honourWidth(k), 0.9, 7.39, 0, 4.575),
        )
        if (k < 3) walls.push(wall(b, front - run / 2, 0.98, run, 7.39, 0))
      }
  }
  const ray = new Ray(),
    local = new Ray(),
    hit = new Vector3()
  return (from: Vector3, eye: Vector3) => {
    const distance = from.distanceToSquared(eye)
    ray.origin.copy(from)
    ray.direction.subVectors(eye, from).normalize()
    for (const wall of walls) {
      local.copy(ray).applyMatrix4(wall.local)
      if (local.intersectBox(wall.bounds, hit) && local.origin.distanceToSquared(hit) < distance)
        return true
    }
    return false
  }
}

function marker(
  id: string,
  name: string,
  point: Vector3,
  previewUrl: string,
  open: (from: Element) => void,
) {
  const button = document.createElement('button')
  button.className = 'photo-orb'
  button.dataset.photo = id
  button.hidden = true
  button.setAttribute('aria-label', `Photograph · ${name} · ${id}`)
  const preview = document.createElement('span')
  preview.className = 'orb-preview'
  preview.setAttribute('aria-hidden', 'true')
  const image = new Image()
  image.alt = ''
  image.draggable = false
  image.decoding = 'async'
  // Ahead of the scene's own files, which may still be arriving.
  image.fetchPriority = 'high'
  preview.append(image)
  // The photograph opens once it has its shape.
  image.onload = () => preview.classList.add('ready')
  const load = () => {
    // src/loading/pictures.ts asks again for one that got lost. Once it has given up, start over.
    const lost = image.complete && !image.naturalWidth && !nextTry(image.getAttribute('src') ?? '')
    if (!image.src || lost) image.src = previewUrl
  }
  button.onpointerenter = (e) => {
    if (e.pointerType !== 'touch') load()
  }
  button.onfocus = load
  button.append(preview)
  // A keyboard or a finger opens it without its picture showing first.
  button.onclick = () => open(preview.offsetHeight > 40 && image.naturalWidth ? preview : button)
  return {
    button,
    point,
    checked: new Vector3(Infinity, 0, 0),
    blocked: false,
    distance: 0,
    x: 0,
    y: 0,
    on: false,
    // When its fade is over and it can leave the page.
    gone: 0,
    inside: true,
    light: '',
  }
}
// In photoOrbs.css the fades are a little shorter.
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const fade = () => (still?.matches ? 0 : 600)
// Orbs wait this far outside the picture, so that none has to appear at its edge.
const margin = 140
const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** Where the visitor is: on foot, at rest in the air, or rising or flying. */
export type Footing = 'foot' | 'air' | 'moving'

export function photoOrbs(open: (m: Match, from: Element) => void) {
  const layer = document.createElement('div')
  layer.className = 'photo-orbs'
  layer.setAttribute('role', 'group')
  layer.setAttribute('aria-label', 'Historical camera positions')
  const orbs = comparisonViews
    .filter((m) => m.orb !== false)
    .map((m) =>
      marker(
        m.id,
        m.name,
        new Vector3(
          m.x + (m.aside ?? 0),
          groundHeight(m.x, m.z) + (m.flight ? departureHeight(m) : 1.55),
          m.z,
        ),
        thumbPath(m),
        (from) => open(m, from),
      ),
    )
  layer.append(...orbs.map((o) => o.button))
  document.querySelector('#explore')!.prepend(layer)
  const blocked = buildings()
  const projected = new Vector3()
  const visible: typeof orbs = []
  const previous = new Matrix4(),
    projection = new Matrix4()
  let last: Footing = 'foot'
  let width = 0,
    height = 0
  type Orb = (typeof orbs)[number]
  // The style sheet does the fading. A fade that is called back halfway turns
  // round from where it is.
  function show(orb: Orb) {
    orb.on = true
    orb.button.hidden = false
    orb.button.classList.add('on')
  }
  function dismiss(orb: Orb, now: number) {
    orb.on = false
    orb.gone = now + fade()
    orb.button.classList.remove('on')
    if (!fade()) orb.button.hidden = true
    else
      setTimeout(() => {
        if (!orb.on && performance.now() >= orb.gone - 1) orb.button.hidden = true
      }, fade())
  }
  return (camera: PerspectiveCamera, footing: Footing = 'foot') => {
    // While a photograph is open they fade where they were.
    if (document.body.classList.contains('paired')) return
    if (
      last === footing &&
      width === innerWidth &&
      height === innerHeight &&
      previous.equals(camera.matrixWorld) &&
      projection.equals(camera.projectionMatrix)
    )
      return
    const from = previous.elements
    last = footing
    const jump = Math.hypot(from[12] - camera.position.x, from[14] - camera.position.z) > 2
    previous.copy(camera.matrixWorld)
    projection.copy(camera.projectionMatrix)
    width = innerWidth
    height = innerHeight
    const now = performance.now()
    const eye = camera.position
    const reach = Math.min(150, 89 + 2 * eye.y)
    const focal = (height / 2) * camera.projectionMatrix.elements[5]
    for (const orb of orbs) orb.distance = orb.point.distanceTo(eye)
    // Of two that meet, the nearer one stays, but not by a hair: the one that is
    // already there has the advantage, unless the visitor is suddenly elsewhere.
    const rank = (o: Orb) => o.distance * (o.on && !jump ? 0.88 : 1)
    orbs.sort((a, b) => rank(a) - rank(b))
    visible.length = 0
    for (const orb of orbs) {
      const { button, point, distance } = orb
      if (!orb.on && now > orb.gone && (distance < 0.7 || distance > reach)) continue
      projected.copy(point).project(camera)
      const x = ((projected.x + 1) * width) / 2,
        y = ((1 - projected.y) * height) / 2
      const seen =
        Math.abs(projected.z) <= 1 &&
        x > -margin &&
        x < width + margin &&
        y > -margin &&
        y < height + margin
      if (!seen) {
        // Out of the picture nobody sees it go.
        if (orb.on) dismiss(orb, now)
        if (!button.hidden) button.hidden = true
        orb.gone = 0
        continue
      }
      // Faint on arrival, at the end of its reach, and below the tabs.
      const light = Math.min(
        0.85,
        clamp((distance - 0.7) / 1.3),
        clamp(((reach - distance) / reach) * 6),
        clamp((y - 48) / 40),
      )
      const apart = orb.on ? 42 : 48
      // From above a click goes to the ground, so nothing lies over it that would take the click. What is
      // no lower than the eye stands before the sky or far away. While one rises or flies there is none,
      // or one would open just because it came by under a hand at rest.
      const free = footing === 'foot' || (footing === 'air' && point.y > eye.y - 1)
      let on = free && light > 0.03 && !visible.some((o) => Math.hypot(x - o.x, y - o.y) < apart)
      // Rotation alone cannot change visibility from this eye position.
      if (on) {
        if (orb.checked.distanceToSquared(eye) > 0.04) {
          orb.checked.copy(eye)
          orb.blocked = blocked(point, eye)
        }
        on = !orb.blocked
      }
      if (on) {
        orb.x = x
        orb.y = y
        visible.push(orb)
        if (!orb.on) show(orb)
      } else if (orb.on) dismiss(orb, now)
      else if (now > orb.gone) continue
      // One that fades away keeps its place in the scene until it is gone.
      const px = Math.round(x),
        py = Math.round(y)
      button.style.transform = `translate3d(${px - 22}px,${py - 22}px,0)`
      // A circle of 30 cm, but never too small to find or large enough to block the way.
      const across = Math.max(20, Math.min((0.3 * focal) / distance, 42))
      button.style.setProperty('--size', (across / 40).toFixed(3))
      const step = light.toFixed(2)
      if (orb.light !== step) button.style.setProperty('--light', (orb.light = step))
      button.style.setProperty('--offset', Math.max(112 - px, Math.min(0, width - px - 112)) + 'px')
      button.classList.toggle('below', y < Math.min(264, height / 2))
      // Only those in the picture take the keyboard's focus.
      const inside = x > 0 && x < width && y > 0 && y < height
      if (orb.inside !== inside) button.tabIndex = (orb.inside = inside) ? 0 : -1
    }
  }
}
