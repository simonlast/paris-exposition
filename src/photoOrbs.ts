import { Box3, Matrix4, Ray, Vector3, type PerspectiveCamera } from 'three'
import { coursWalls, fittedCours } from './cours/plan'
import { comparisonViews, departureHeight, photoPath, type Match } from './matches'
import { vestibule } from './italy/plan'
import {
  groundHeight,
  honourGate,
  honourWidth,
  italySteps,
  places,
  pylons,
  rad,
  landingAt,
} from './model'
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

function marker(id: string, name: string, point: Vector3, previewUrl: string, open: () => void) {
  const button = document.createElement('button')
  button.className = 'photo-orb'
  button.dataset.photo = id
  button.hidden = true
  button.setAttribute('aria-label', `Compare photograph · ${name} · ${id}`)
  const preview = document.createElement('span')
  preview.className = 'orb-preview'
  preview.setAttribute('aria-hidden', 'true')
  const image = new Image()
  image.alt = ''
  image.draggable = false
  image.decoding = 'async'
  preview.append(image)
  const load = () => {
    if (!image.src) image.src = previewUrl
  }
  button.onpointerenter = (e) => {
    if (e.pointerType !== 'touch') load()
  }
  button.onfocus = load
  button.append(preview)
  button.onclick = open
  return {
    button,
    point,
    checked: new Vector3(Infinity, 0, 0),
    blocked: false,
    distance: 0,
    x: 0,
    y: 0,
  }
}

export function photoOrbs(open: (m: Match) => void) {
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
        photoPath(m),
        () => open(m),
      ),
    )
  layer.append(...orbs.map((o) => o.button))
  document.querySelector('#explore')!.prepend(layer)
  const blocked = buildings()
  const projected = new Vector3()
  const visible: typeof orbs = []
  const previous = new Matrix4(),
    projection = new Matrix4()
  let width = 0,
    height = 0
  return (camera: PerspectiveCamera) => {
    if (
      width === innerWidth &&
      height === innerHeight &&
      previous.equals(camera.matrixWorld) &&
      projection.equals(camera.projectionMatrix)
    )
      return
    previous.copy(camera.matrixWorld)
    projection.copy(camera.projectionMatrix)
    width = innerWidth
    height = innerHeight
    const eye = camera.position
    const reach = Math.min(150, 89 + 2 * eye.y)
    // Keep clear of the tabs.
    const top = 74
    const focal = (height / 2) * camera.projectionMatrix.elements[5]
    for (const orb of orbs) orb.distance = orb.point.distanceTo(eye)
    orbs.sort((a, b) => a.distance - b.distance)
    visible.length = 0
    for (const orb of orbs) {
      const { button, point, distance } = orb
      if (distance < 0.7 || distance > reach) {
        if (!button.hidden) button.hidden = true
        continue
      }
      projected.copy(point).project(camera)
      // Test overlap before rounding. Independent pixel rounding can put a
      // separating pair back inside the threshold on the following frame.
      const x = ((projected.x + 1) * width) / 2,
        y = ((1 - projected.y) * height) / 2
      if (
        Math.abs(projected.z) > 1 ||
        x < 23 ||
        x > width - 23 ||
        y < top ||
        y > height - 23 ||
        visible.some((o) => Math.hypot(x - o.x, y - o.y) < 48)
      ) {
        if (!button.hidden) button.hidden = true
        continue
      }
      // Rotation alone cannot change visibility from this eye position.
      if (orb.checked.distanceToSquared(eye) > 0.04) {
        orb.checked.copy(eye)
        orb.blocked = blocked(point, eye)
      }
      if (button.hidden !== orb.blocked) button.hidden = orb.blocked
      if (orb.blocked) continue
      orb.x = x
      orb.y = y
      visible.push(orb)
      const px = Math.round(x),
        py = Math.round(y)
      button.style.transform = `translate3d(${px - 22}px,${py - 22}px,0)`
      // A circle of 30 cm, but never too small to find or large enough to block the way.
      const across = Math.max(20, Math.min((0.3 * focal) / distance, 42))
      button.style.setProperty('--size', (across / 40).toFixed(3))
      // The circle itself is faint. It fades further only on arrival and at the
      // end of its reach.
      button.style.setProperty(
        '--light',
        Math.max(0.12, Math.min(0.85, (distance - 0.7) / 1.3, ((reach - distance) / reach) * 6)).toFixed(
          3,
        ),
      )
      button.style.setProperty('--offset', Math.max(112 - px, Math.min(0, width - px - 112)) + 'px')
      button.classList.toggle('below', y < Math.min(top + 190, height / 2))
    }
  }
}
