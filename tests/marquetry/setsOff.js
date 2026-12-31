// Setting off after a rest, among grass and leaves. For tests/marquetry/setsOff.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'

/** Bushes of thousands of small leaves on open ground: of what is in view one leaf in ten shows. */
function hedges(rows) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.1, 400)
  scene.background = new T.Color(0xbcd4ea)
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.position.set(40, 60, 20)
  scene.add(sun, new T.HemisphereLight(0xcfe2ff, 0x776655, 1.5))
  const ground = new T.Mesh(
    new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xb8ab90 }),
  )
  scene.add(ground)
  let seed = 7
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const leaves = 30000,
    place = new Float32Array(9 * leaves)
  const at = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  for (let i = 0; i < leaves; i++) {
    at.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize()
    at.multiplyScalar(0.6 * Math.cbrt(roll()))
    a.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).setLength(0.03)
    b.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).setLength(0.02)
    ;[at, at.clone().add(a), at.clone().add(b)].forEach((p, k) => p.toArray(place, 9 * i + 3 * k))
  }
  const bush = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(place, 3))
  bush.computeVertexNormals()
  bush.userData.massed = true
  const green = new T.MeshStandardMaterial({ color: 0x5d7a3a, side: T.DoubleSide })
  for (let z = 0; z < rows; z++)
    for (let x = 0; x < 5; x++) {
      const one = new T.Mesh(bush, green)
      one.position.set(0.9 * (x - 2) + 0.2 * roll(), 0.55, -5 - 1.6 * z + 0.2 * roll())
      one.rotation.y = 6 * roll()
      scene.add(one)
    }
  scene.updateMatrixWorld(true)
  return { scene, camera, sun, moving: [] }
}

export async function run({ wide, high, few, walks, turns }) {
  // Undefined: as always.
  window.renderProbe.turns = turns
  const world = hedges(3)
  const { scene, camera } = world
  const { renderer, joined, over, ready, size } = await stage(document.createElement('canvas'), world, {
    show: false,
  })
  renderer.shadowMap.needsUpdate = false
  size(wide, high)
  camera.aspect = wide / high
  camera.updateProjectionMatrix()
  // Steps of one picture, on foot.
  const stand = (k) => {
    camera.position.set(0.03 * k, 1.62, 0)
    camera.rotation.set(-0.1, 0.004 * k, 0, 'YXZ')
    camera.updateMatrixWorld()
  }
  stand(0)
  await ready
  const targetOf = (dots) => new T.WebGLRenderTarget(...dots, { samples: 4, type: T.UnsignedByteType })
  const full = targetOf([wide, high]),
    target = targetOf(few)
  const draw = async (into, read) => {
    renderer.setRenderTarget(into)
    // Nothing throws a shadow here.
    joined.prepare(camera, () => false, false)
    renderer.render(scene, camera)
    joined.done()
    renderer.setRenderTarget(null)
    let picture
    if (read) {
      picture = new Uint8Array(4 * into.width * into.height)
      await renderer.readRenderTargetPixelsAsync(into, 0, 0, into.width, into.height, picture)
    }
    await over.idle()
    await new Promise((next) => setTimeout(next))
    return { picture, triangles: Math.round(joined.told().offered) }
  }
  // All of it has to be there, for the walk as for the rest.
  for (let i = 0; i < 24 || (i < 300 && joined.store().waits()); i++) await draw(i % 2 ? full : target)
  let rest
  for (let i = 0; i < 4; i++) rest = await draw(full)
  const all = []
  for (let k = 1; k <= walks; k++) {
    stand(k)
    all.push(await draw(target, true))
  }
  // It stops, as a page does: some pictures more of this size, and then with all dots.
  for (let i = 0; i < 3; i++) await draw(target)
  for (let i = 0; i < 6; i++) await draw(full)
  const again = []
  for (let k = walks + 1; k <= 2 * walks; k++) {
    stand(k)
    again.push(await draw(target, true))
  }
  all.push(...again)
  window.walked = { ...window.walked, [turns ?? 'usual']: all.map(({ picture }) => picture) }
  return {
    rest: rest.triangles,
    walk: all.slice(0, walks).map((one) => one.triangles),
    again: again.map((one) => one.triangles),
  }
}

/** The share of dots of each picture that are off by more than 40 of 255, in per mille. */
export const off = (a, b) =>
  window.walked[a].map((one, k) => {
    const other = window.walked[b][k]
    let wrong = 0
    for (let i = 0; i < one.length; i += 4)
      if ([0, 1, 2].some((c) => Math.abs(one[i + c] - other[i + c]) > 40)) wrong++
    return +((4000 * wrong) / one.length).toFixed(2)
  })
