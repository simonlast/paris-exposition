// Our pavilions of the Cours-la-Reine as an air photograph sees them, without trees, in
// about 15 seconds and without a browser. Lay the picture beside the same piece of the
// photograph to compare roofs, sizes and the sides that nobody photographed from the ground.
//
//   node --experimental-strip-types tools/airCast.mjs D-117_0024 1290 450 2000 1250 1.4 out.ppm
//
// The four numbers are the corners of the piece in pixels of the full photograph, then the
// scale. D-117_0024 looks from the west, D-117_0035 from the north, both 9 October 1925.
// A piece may sit up to 30 pixels off (2 m) while its own shape is right.
//
// The number of a photo comparison works too, in pixels of a plate 2000 wide: A45691
// shows a capital or an urn close up long before the whole scene has loaded.
import * as T from 'three'
import { readFileSync, writeFileSync } from 'node:fs'
import { castForm, coursFrames } from '../src/places/cours/index.ts'
import { coursHeight } from '../src/places/cours/plan.ts'
import { comparisonViews } from '../src/archive/matches.ts'

const [photo, ...rest] = process.argv.slice(2)
const [u0, v0, u1, v1, scale] = rest.map(Number)
const air = JSON.parse(readFileSync(new URL('airCameras.json', import.meta.url)))
const camera = air[photo] ?? plate(comparisonViews.find((view) => view.id === photo))
function plate(view) {
  const high = 2000 / view.aspect
  return {
    ...view,
    // The eye counts from the floor or step under it.
    y: view.eye + coursHeight(view.x, view.z),
    f: high / 2 / Math.tan((view.fov * Math.PI) / 360),
    cx: 1000,
    cy: high * (0.5 + view.shift),
    sun: [-0.3, 0.7, 0.6],
  }
}
const rad = Math.PI / 180
const [yaw, pitch, roll] = [camera.yaw * rad, camera.pitch * rad, camera.roll * rad]
const ahead = new T.Vector3(
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  -Math.cos(yaw) * Math.cos(pitch),
)
const level = ahead
    .clone()
    .cross(new T.Vector3(0, 1, 0))
    .normalize(),
  up = level.clone().cross(ahead)
const right = level.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll))
const down = level.clone().multiplyScalar(Math.sin(roll)).addScaledVector(up, -Math.cos(roll))
const sun = new T.Vector3(...camera.sun).normalize()
const width = Math.round((u1 - u0) * scale),
  height = Math.round((v1 - v0) * scale)
const depth = new Float32Array(width * height).fill(Infinity)
const image = new Uint8Array(width * height * 3).fill(70)

const frames = coursFrames()
const stands = {
  Poland: frames.poland,
  Sweden: frames.sweden,
  Czechoslovakia: frames.czech,
  Netherlands: frames.netherlands,
  Provence: frames.provence,
  'Library of Reims': frames.reims,
  'Franche-Comté': frames.franche,
  'Alpes-Maritimes': frames.alpes,
  Limoges: frames.limoges,
  Élégance: frames.elegance,
  Ringuet: frames.ringuet,
  'Clos-Normand': frames.clos,
  Japan: frames.japan,
  Monaco: frames.monaco,
  'Monaco roof glass': frames.monaco,
}

const p = new T.Vector3(),
  ab = new T.Vector3(),
  ac = new T.Vector3()
function draw({ geometry, matrix }) {
  const { position, color } = geometry.attributes
  const world = new Float32Array(position.count * 3),
    seen = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
      .applyMatrix4(matrix)
      .toArray(world, i * 3)
    p.sub(camera)
    // Whatever touches the lens would fill the picture, so nearer things are left out.
    const near = p.dot(ahead),
      z = near > 1.5 ? near : NaN
    seen[i * 3] = (camera.cx + (camera.f * p.dot(right)) / z - u0) * scale
    seen[i * 3 + 1] = (camera.cy + (camera.f * p.dot(down)) / z - v0) * scale
    seen[i * 3 + 2] = z
  }
  const { index } = geometry
  const corner = (i) => (index ? index.getX(i) : i)
  const count = index ? index.count : position.count
  for (let t = 0; t < count; t += 3) {
    const at = [corner(t), corner(t + 1), corner(t + 2)]
    const [ax, bx, cx] = at.map((i) => seen[i * 3]),
      [ay, by, cy] = at.map((i) => seen[i * 3 + 1])
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      last = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      foot = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
    const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (!(left <= last && top <= foot && area)) continue
    const [a, b, c] = at.map((i) => new T.Vector3().fromArray(world, i * 3))
    const normal = ab.subVectors(b, a).cross(ac.subVectors(c, a)).normalize()
    if (normal.dot(ahead) > 0) normal.negate()
    const light = 0.25 + 0.9 * Math.max(0, normal.dot(sun))
    const paint = [0, 1, 2].map(
      (k) => 255 * Math.min(1, (color ? color.getComponent(at[0], k) : 0.5) * light) ** (1 / 2.2),
    )
    for (let y = top; y <= foot; y++)
      for (let x = left; x <= last; x++) {
        const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy]
        const s = ((by - cy) * dx + (cx - bx) * dy) / area,
          r = ((cy - ay) * dx + (ax - cx) * dy) / area
        if (s < 0 || r < 0 || s + r > 1) continue
        // Across a long face only the inverse of the distance runs evenly over the picture.
        const z =
          1 / (s / seen[at[0] * 3 + 2] + r / seen[at[1] * 3 + 2] + (1 - s - r) / seen[at[2] * 3 + 2])
        const pixel = y * width + x
        if (z >= depth[pixel]) continue
        depth[pixel] = z
        image.set(paint, pixel * 3)
      }
  }
}
for (const [name, frame] of Object.entries(stands))
  for (const { geometry, matrix } of castForm(name))
    draw({ geometry, matrix: matrix.clone().premultiply(frame) })
writeFileSync(rest[5], Buffer.concat([Buffer.from(`P6 ${width} ${height} 255\n`), image]))
