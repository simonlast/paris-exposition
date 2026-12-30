// Sun through the roof of a room, for tests/marquetry/roofGlass.mjs: bars thinner than two dots of the
// shadow map cross the opening, and their shadows fall on a pier, on the wall behind it and into its corner.
// All of it is boxes, so what the disc of the sun leaves at each spot can be worked out beside it.
import * as T from 'three'
import grid from '/src/baked/bounceGrid.json'
import { airLight } from '/src/renderer/air.ts'
import { sunOnly } from '/src/renderer/cast.ts'
import { streetShadows } from '/src/renderer/shadow.ts'
import { parisLight } from '/src/light/parisLight.ts'

const [wide, high] = [420, 300]
// Half the width of the sun as an angle.
const disc = 0.00465

/** Boxes as middle and size, in metres from the middle of the floor. */
function boxesOf([w, h, d]) {
  const wall = 0.16
  const [l, r, n, s] = [-w / 2 + 2, -w / 2 + 5.8, -d / 2 + 0.4, -d / 2 + 3.9]
  const all = [
    [0, -0.1, 0, w + 0.4, 0.2, d + 0.4],
    [-w / 2 - wall / 2, h / 2, 0, wall, h, d + 0.4],
    [w / 2 + wall / 2, h / 2, 0, wall, h, d + 0.4],
    [0, h / 2, -d / 2 - wall / 2, w + 0.4, h, wall],
    [0, h / 2, d / 2 + wall / 2, w + 0.4, h, wall],
  ]
  const roof = (a, b, c, e) => all.push([(a + b) / 2, h + 0.1, (c + e) / 2, b - a, 0.2, e - c])
  roof(-w / 2 - 0.2, l, -d / 2 - 0.2, d / 2 + 0.2)
  roof(r, w / 2 + 0.2, -d / 2 - 0.2, d / 2 + 0.2)
  roof(l, r, -d / 2 - 0.2, n)
  roof(l, r, s, d / 2 + 0.2)
  for (let i = 1; i < 6; i++) all.push([l + ((r - l) * i) / 6, h + 0.1, (n + s) / 2, 0.035, 0.05, s - n])
  return { all, light: [(l + r) / 2, h, (n + s) / 2] }
}

/** The share of the sun that reaches a spot. */
function truth(p, sun, boxes) {
  const side = new T.Vector3(0, 1, 0).cross(sun).normalize(),
    up = new T.Vector3().crossVectors(sun, side)
  const at = new T.Vector3(),
    way = new T.Vector3()
  const many = 64
  let open = 0
  for (let i = 0; i < many; i++) {
    const r = disc * Math.sqrt((i + 0.5) / many),
      a = 2.39996 * i
    way
      .copy(sun)
      .addScaledVector(side, r * Math.cos(a))
      .addScaledVector(up, r * Math.sin(a))
    at.copy(p).addScaledVector(way, 0.002)
    const shut = boxes.some(([x, y, z, w, h, d]) => {
      let [near, far] = [0, Infinity]
      for (const [o, v, m, half] of [
        [at.x, way.x, x, w / 2],
        [at.y, way.y, y, h / 2],
        [at.z, way.z, z, d / 2],
      ]) {
        const [a, b] = [(m - half - o) / v, (m + half - o) / v]
        near = Math.max(near, Math.min(a, b))
        far = Math.min(far, Math.max(a, b))
      }
      return near < far
    })
    if (!shut) open++
  }
  return open / many
}

export async function drawRoofGlass(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  Object.assign(renderer.shadowMap, { enabled: true, type: T.PCFShadowMap, autoUpdate: false })
  // Any traced room that is large enough. Only there do the shadows know that they are indoors.
  const place = grid.rooms.find(({ size: [w, h, d] }) => w > 20 && h > 7 && d > 12)
  const { all, light } = boxesOf(place.size)
  const scene = new T.Scene()
  const room = new T.Group()
  room.position.set(...place.at)
  room.rotation.y = (place.turn * Math.PI) / 180
  scene.add(room)
  room.updateMatrixWorld()
  const back = room.matrixWorld.clone().invert()
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  const towards = parisLight().sun.clone().normalize()
  const inside = towards.clone().transformDirection(back)
  // Where the middle of the opening throws its light, 2.4 m above the floor.
  const spot = new T.Vector3(...light).addScaledVector(inside, (2.4 - light[1]) / inside.y)
  // The pier turns its broad side to the sun, and what passes it falls on the floor.
  const facing = Math.abs(inside.x) > Math.abs(inside.z) ? 'x' : 'z'
  const side = Math.sign(inside[facing])
  const half = 0.4
  const pier = [spot.x, 2.2, spot.z, 1.6, 4.4, 1.6]
  pier[facing === 'x' ? 0 : 2] -= side * half * 2
  all.push(pier)
  for (const [x, y, z, w, h, d] of all) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    )
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    room.add(mesh)
  }
  scene.updateMatrixWorld()
  sun.position.copy(towards).multiplyScalar(270)
  scene.add(sun, sun.target)
  scene.traverse((o) => o.layers.enable(sunOnly))
  const shadows = streetShadows(scene, sun)
  const air = airLight()
  const clear = new T.Data3DTexture(new Uint8Array(4).fill(255), 1, 1, 1)
  clear.needsUpdate = true
  air.uniforms.smoke.value = 0
  air.uniforms.solarDirection.value.copy(towards)
  air.bind(scene, clear)
  const views = {}
  const { x, z } = new T.Vector3(...place.at)
  const visitor = { x, y: place.at[1] + 1.6, z, yaw: 0, pitch: 0 }
  shadows.update(visitor)
  const look = (name, from, to) => {
    const eye = new T.PerspectiveCamera(40, wide / high, 0.05, 200)
    eye.position.copy(from).applyMatrix4(room.matrixWorld)
    eye.lookAt(to.clone().applyMatrix4(room.matrixWorld))
    eye.updateMatrixWorld()
    views[name] = eye
  }
  const off = new T.Vector3()
  off[facing] = side
  look(
    'pier',
    spot
      .clone()
      .addScaledVector(off, 3.2)
      .add(new T.Vector3(0.4, -0.5, 0.4)),
    spot.clone(),
  )
  // The corner behind the pier, where the wall ends 16 cm from the open sun.
  const [w, , d] = place.size
  const corner = new T.Vector3((w / 2) * Math.sign(spot.x), 1.5, (d / 2) * Math.sign(spot.z))
  look('corner', corner.clone().multiplyScalar(0.62).setY(1.7), corner)
  shadows.draw(renderer, views.pier)
  shadows.drawSite(renderer, true)
  const ray = new T.Raycaster()
  const out = {}
  for (const [name, eye] of Object.entries(views)) {
    renderer.render(scene, eye)
    const dots = await read(wide, high)
    const drawn = [],
      right = []
    for (let j = 0; j < high; j += 2)
      for (let i = 0; i < wide; i += 2) {
        ray.setFromCamera(new T.Vector2((2 * i + 1) / wide - 1, (2 * j + 1) / high - 1), eye)
        const hit = ray.intersectObjects(room.children, false)[0]
        const n = hit.face.normal
        const facingSun = n.dot(inside)
        const p = hit.point.applyMatrix4(back)
        right.push(facingSun > 0 ? truth(p.addScaledVector(n, 0.001), inside, all) * facingSun : 0)
        drawn.push(dots[4 * (j * wide + i)] / 255)
      }
    out[name] = { drawn, right, wide: wide / 2, high: high / 2 }
  }
  return out
}
