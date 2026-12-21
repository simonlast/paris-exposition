import { shopPhotos } from './shopPhotos'
import { showSheet } from './references'
import { Box3, Matrix4, Ray, Vector3, type PerspectiveCamera } from 'three'
import { comparisonViews, departureHeight, type Match } from './matches'
import { groundHeight, honourGate, places, pylons, rad, landingAt } from './model'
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
  for (const { kind, x, z, w, d, h, rot } of places) {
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
          b = a + j * pitch
        walls.push(
          wall(a + j * 0.48, front, 2.28, 1.36, h, 0),
          wall(b - j * 0.48, front, 2.28, 1.36, h, 0),
          wall((a + b) / 2, front, pitch, 0.9, 7.39, 0, 4.575),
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
  action: string,
  previewUrl: string | undefined,
  open: () => void,
  normal?: { nx: number; nz: number },
) {
  const button = document.createElement('button')
  button.className = 'photo-orb'
  button.dataset.photo = id
  button.hidden = true
  button.setAttribute('aria-label', `${action} · ${name} · ${id}`)
  const preview = document.createElement('span')
  preview.className = 'orb-preview'
  preview.setAttribute('aria-hidden', 'true')
  if (previewUrl) {
    const image = new Image()
    image.alt = ''
    image.decoding = 'async'
    preview.append(image)
    const load = () => {
      if (!image.src) image.src = previewUrl
    }
    button.onpointerenter = (e) => {
      if (e.pointerType !== 'touch') load()
    }
    button.onfocus = load
  }
  const title = document.createElement('strong')
  title.textContent = name
  const label = document.createElement('small')
  label.textContent = '1925 · ' + action
  preview.append(title, label)
  button.append(preview)
  button.onclick = open
  return {
    button,
    point,
    normal,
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
  const orbs = comparisonViews.map((m) =>
    marker(
      m.id,
      m.name,
      new Vector3(m.x, groundHeight(m.x, m.z) + (m.flight ? departureHeight(m) : 1.55), m.z),
      'Compare photograph',
      './photos/' + m.id + '.jpg',
      () => open(m),
    ),
  )
  for (const { target: t, x, z, normal } of shopPhotos) {
    const action = t.full
      ? 'View photograph'
      : t.source.includes('#page=')
        ? 'Photograph · PDF ↗'
        : 'Museum photograph ↗'
    const visit = () => {
      if (t.full) showSheet(t)
      else window.open(t.source, '_blank', 'noopener,noreferrer')
    }
    orbs.push(
      marker(
        t.id,
        t.title,
        new Vector3(x, groundHeight(x, z) + 1.62, z),
        action,
        t.preview,
        visit,
        normal,
      ),
    )
  }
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
    const compact = width <= 760
    const top = compact && height > 530 ? 143 : 103
    const bottom = Math.min(height * 0.31, compact ? 215 : 164)
    for (const orb of orbs) orb.distance = orb.point.distanceTo(eye)
    orbs.sort((a, b) => a.distance - b.distance)
    visible.length = 0
    for (const orb of orbs) {
      const { button, point, distance } = orb
      const n = orb.normal
      const radius = n ? 12 : reach
      // Local sources disappear at grazing angles and through the back
      // of their shop. Keep the longer reach for measured cameras.
      if (
        distance < 0.7 ||
        distance > radius ||
        (n && (eye.x - point.x) * n.nx + (eye.z - point.z) * n.nz < 0.24 * distance)
      ) {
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
        y > height - bottom ||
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
      button.style.setProperty(
        '--light',
        String(Math.min(1, 0.3 + (distance - 0.7) / 1.8, 1.2 - distance / radius)),
      )
      button.style.setProperty('--offset', Math.max(112 - px, Math.min(0, width - px - 112)) + 'px')
      button.classList.toggle('below', y < Math.min(top + 190, height / 2))
    }
  }
}
