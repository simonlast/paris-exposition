// The page behind studio.mjs. One sun, an open sky and dark soil.
import * as T from 'three'
import { grow, plantBedding } from '/src/plants/bedding.ts'
import { closeCity } from '/src/kit/kit.ts'

export async function draw(canvas, shot) {
  const [w, h] = shot.size ?? [1400, 900]
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(w, h)
  renderer.toneMapping = T.AgXToneMapping
  renderer.toneMappingExposure = shot.exposure ?? 1.5
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x9aa3a6)
  scene.add(new T.HemisphereLight(0xcfdcf0, 0x5a5240, 1.7))
  const sun = new T.DirectionalLight(0xfff0d8, 4.2)
  sun.position.set(...(shot.sun ?? [3, 6, 3.5]))
  sun.castShadow = true
  const r = shot.reach ?? 2
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: 20 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.004
  sun.shadow.bias = -0.0006
  scene.add(sun)
  const soil = new T.Mesh(
    new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x33291c, roughness: 1 }),
  )
  soil.receiveShadow = true
  scene.add(soil)
  if (shot.bed) {
    const beds = await import('/src/plants/flowerBeds.ts')
    beds[shot.bed](...(shot.args ?? []))
  }
  // `garden` (or several `gardens`) and `wood` name exported functions, as [module, name]:
  // those that grow plants and one that takes a Form.
  for (const [module, name] of shot.gardens ?? (shot.garden ? [shot.garden] : []))
    (await import(/* @vite-ignore */ module))[name]()
  if (shot.wood) {
    const { Form } = await import('/src/places/cours/form.ts')
    const form = new Form(80)
    ;(await import(/* @vite-ignore */ shot.wood[0]))[shot.wood[1]](form)
    for (const finish of form.parts.keys()) {
      const { geometry, matrix } = form.geometry(finish)
      // Colours are stored as square roots.
      const { color } = geometry.attributes
      color.array.forEach((v, i) => (color.array[i] = (v * v) / 255))
      const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
      mesh.applyMatrix4(matrix)
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
  }
  // Plain walls behind the plants, as [x, y, z, width, height, depth].
  for (const [x, y, z, w, h, d] of shot.walls ?? []) {
    const wall = new T.Mesh(
      new T.BoxGeometry(w, h, d).translate(x, y, z),
      new T.MeshStandardMaterial({ color: 0xcfc3ab, roughness: 1 }),
    )
    wall.castShadow = wall.receiveShadow = true
    scene.add(wall)
  }
  for (const [kind, plants] of Object.entries(shot.plants ?? {})) grow(kind, plants)
  const show = plantBedding(scene, { value: 0 })
  const camera = new T.PerspectiveCamera(shot.fov ?? 35, w / h, 0.03, 200)
  camera.position.set(...shot.eye)
  camera.lookAt(...shot.at)
  camera.layers.enable(closeCity)
  sun.shadow.camera.layers.enable(closeCity)
  show(camera.position)
  scene.traverse((o) => {
    if (!o.isInstancedMesh) return
    // The sketch for the view from the air stands in the same place.
    const names = ['fine', '', 'middle', 'distant', 'far', 'far from the air']
    const level = names.indexOf(o.name.split(' · ')[2] ?? '')
    if (shot.level !== undefined) {
      o.visible = level === shot.level || /within reach/.test(o.name)
      if (o.visible) o.layers.enable(closeCity)
    }
    o.castShadow = o.visible
  })
  renderer.render(scene, camera)
  return {
    picture: canvas.toDataURL('image/jpeg', 0.93),
    note: renderer.info.render.triangles + ' triangles',
  }
}
