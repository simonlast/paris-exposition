import { probeAtlas } from './renderer/probeAtlas.ts'
import delzaURL from './delza-probe.webp?url'
import beckerURL from './becker-probe.webp?url'
import { beginIron } from './ironTask'
import { district } from './district'
import { passageLight } from './quay'
import { masonryLayer } from './renderer/sunlight'
import { loadGilding } from './gilding'
import { loadShelter } from './renderer/shelter'
import { foliageTexture } from './foliage'
import { underBridge, visibleIron } from './bridgeIron'
import { lampShadow } from './bridgeLights'
import { streetShadows } from './renderer/shadow'
import { closeGround, reflectedGround } from './ground'
import * as T from 'three'
import { riverSurface } from './renderer/river'
import { reflectCamera, riverBehindDeck } from './renderer/riverCamera'
import { airLight } from './renderer/air'
import { skyDome } from './renderer/sky'
import { parisLight } from './parisLight'
import { probe } from './renderer/profiling'
import shelterURL from './shelter.bin?url'
import transferURL from './delza-daylight.bin?url'
import { shopLighting } from './shopLighting'
import { shopField } from './shopField'
import { contactPass } from './renderer/contact'
import type { Match } from './matches'
import { streetMaterials } from './streetMaterials'
import { closeCity, reflectedCity } from './kit'
import { rad, groundHeight, pavilionContact, type View } from './model'

export async function world(canvas: HTMLCanvasElement, markers?: (camera: T.PerspectiveCamera) => void) {
  probe?.begin('assets')
  const reverse = import.meta.env.DEV && new URLSearchParams(location.search).has('reverseLight')
  const delzaMap = reverse ? null : probeAtlas(delzaURL)
  const beckerMap = reverse ? null : probeAtlas(beckerURL)
  const iron = beginIron()
  const [finishes, visibility, leaves, shelter, gilding] = await Promise.all([
    streetMaterials(),
    new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL),
    foliageTexture(),
    loadShelter(shelterURL),
    loadGilding(),
  ])
  probe?.end()
  probe?.begin('setup')
  const contact = contactPass()
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  if (probe) renderer.info.autoReset = false
  const gl = renderer.getContext() as WebGL2RenderingContext
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.12, 2500)
  const air = airLight()
  const { water, mirror, reflection } = riverSurface(scene, air)
  const sky = skyDome(scene, finishes.sky, air)
  scene.environmentIntensity = 0.83
  finishes.pleats.envMap = finishes.gold.envMap = scene.environment
  camera.layers.enable(1)
  camera.layers.enable(2)
  camera.layers.enable(3)
  camera.layers.enable(closeGround)
  camera.layers.enable(closeCity)

  const skyLight = new T.HemisphereLight(0xd0e4ff, 0xffdec4, 0.94)
  scene.add(skyLight)
  const sun = new T.DirectionalLight(0xffe0b5, 4.34)
  // Three keys shadow programs with the preceding pass's light counts.
  // Keep the unlit shop depth pass consistent with the main view so the
  // first shadow refresh on a walk can reuse the startup programs.
  sun.layers.enable(shopField.layer)
  sun.layers.enable(masonryLayer)
  skyLight.layers.enable(masonryLayer)
  skyLight.layers.enable(shopField.layer)
  sun.castShadow = true
  const shadowSize = innerWidth * innerHeight * devicePixelRatio ** 2 < 600000 ? 1024 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -0.000046
  sun.shadow.normalBias = 0.022
  sun.shadow.camera.near = 5
  sun.shadow.camera.far = 540
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  sun.shadow.camera.layers.enable(1)
  sun.shadow.camera.layers.enable(2)
  sun.shadow.camera.layers.enable(closeCity)
  sun.shadow.camera.layers.enable(underBridge)
  sun.shadow.camera.layers.enable(lampShadow)
  scene.add(sun, sun.target)
  probe?.end()
  const { updateLamps, advanceTrees, reflectStreet, landing, capitalMeshes } = district(
    scene,
    finishes,
    leaves,
    gilding,
    iron.layers,
  )
  probe?.begin('iron wait')
  await iron.finish()
  probe?.end()
  probe?.begin('light data')
  const passageSun = passageLight(landing, capitalMeshes)
  const detailSun = shopLighting(scene, finishes, visibility as ArrayBuffer)
  probe?.end()
  air.bind(scene, shelter)
  const previous = new T.Matrix4()
  const river = new T.Box3(new T.Vector3(-900, -9, -100), new T.Vector3(415, -7, 146))
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  // Geometry is static. Wind and water use uniforms, and lamp selection
  // updates instance buffers. Mirrors share the same world transforms.
  // A moving scene node must update its own branch before the first pass.
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const updateShadow = streetShadows(scene, sun)
  // A turn can expose a shop or tree material that was outside the initial
  // frustum. Compile all variants while loading, with the same linear output
  // and lights as the scene pass. The canvas has a different colour space.
  probe?.begin('shader preparation')
  renderer.setRenderTarget(mirror)
  const delzaLight = await delzaMap
  if (delzaLight) {
    renderer.initTexture(delzaLight)
    finishes.glass.delza.walking(delzaLight)
  }
  const ready = renderer.compileAsync(scene, camera)
  // The first garden reflection sees the shops even from a blank plaza.
  // Transfer their display maps while the driver compiles the shaders.
  for (const map of [finishes.paintedGlass.map, finishes.marble.map, finishes.satin])
    if (map) renderer.initTexture(map)
  const beckerLight = await beckerMap
  if (beckerLight) renderer.initTexture(beckerLight)
  await ready
  // compileAsync waits for linking. The first uniform lookup also checks
  // the driver logs and resolves locations. Finish that work before the
  // user turns towards a material outside the initial camera frustum.
  for (const program of renderer.info.programs!) program.getUniforms()
  renderer.setRenderTarget(null)
  probe?.end()
  let mirrorTime = -Infinity
  let previousHeight = 0
  let previousLight = ''

  type Crop = { width: number; height: number; x: number; y: number; w: number; h: number }
  const draw = (v: View, time: number, lens?: Match, crop?: Crop) => {
    if (probe) {
      probe.frame(v)
      renderer.info.reset()
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // Fix the walking sample budget for the entire route. No resize while
    // moving. Allow extra pixel density for frozen comparisons and crops.
    const sweep = lens ? undefined : probe?.walkPixels
    const ratio = Math.min(
      devicePixelRatio,
      sweep ? 2 : 1.5,
      Math.sqrt((lens ? 2600000 : (sweep ?? 2400000)) / (w * h)),
    )
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setDrawingBufferSize(w, h, ratio)
    camera.aspect = w / h
    // Restore walking clearance on the first frame out of any distant plate.
    camera.near = lens?.near ?? 0.12
    camera.fov = lens?.fov ?? (w < h ? 70 : 55)
    if (lens && crop) {
      // A sub-frame on the same shifted plate, rendered at full resolution.
      camera.setViewOffset(
        crop.width,
        crop.height,
        crop.x,
        crop.y - lens.shift * crop.height,
        crop.w,
        crop.h,
      )
    } else {
      if (camera.view?.enabled) camera.clearViewOffset()
      camera.updateProjectionMatrix()
      if (lens) camera.projectionMatrix.elements[9] = lens.shift * 2
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(v.x, (lens?.eye ?? v.y) + groundHeight(v.x, v.z), v.z)
    visibleIron(camera)
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, (lens?.roll ?? 0) * rad, 'YXZ')
    const nearStreet = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
    const light = lens?.id || 'walk'
    const relit = previousLight !== light
    if (relit) {
      // A return from an archive must restore the sign before it can
      // appear in a street reflection, even with the window out of frame.
      if (!lens) {
        if (delzaLight) finishes.glass.delza.walking(delzaLight)
        if (beckerLight) finishes.glass.becker.walking(beckerLight)
      }
      previousLight = light
      const delza = light === 'A45530',
        clear = light === '751'
      skyLight.intensity = clear ? 0.62 : delza ? 0.82 : 1.04
      scene.environmentIntensity = clear ? 0.46 : delza ? 0.65 : 0.83
      const lighting = parisLight(light)
      if (reverse && !lens) lighting.sun.z *= -1
      // A clouded sky carries a larger share of the light.
      skyLight.intensity *= 1 + 0.48 * lighting.haze
      sky.align(lighting.sun, lighting.haze)
      finishes.pleats.envMapRotation.copy(scene.environmentRotation)
      finishes.gold.envMapRotation.copy(scene.environmentRotation)
      sun.position.copy(sun.target.position).addScaledVector(lighting.sun, 270)
      sun.intensity = lighting.strength
      sun.color.set(lens ? 0xffefd9 : 0xffdaa8)
      probe?.begin('sun shadow', gl)
      detailSun.update(renderer, scene, sun)
      passageSun.update(renderer, scene, sun)
      probe?.end()
    }
    if (updateShadow(v, lens)) {
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate = true
    }
    const seconds = lens ? 0 : time * 0.001
    sky.advance(seconds)
    water.material.uniforms.clock.value = seconds
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !projection.equals(previous) || previousHeight !== canvas.height
    if (moved || relit) frustum.setFromProjectionMatrix(projection)
    advanceTrees(seconds, camera.position, frustum)
    if (moved || relit) {
      previousHeight = canvas.height
      updateLamps(camera.position, frustum)
      probe?.begin('street mirrors', gl)
      water.material.uniforms.indirect.value = true
      reflectStreet(renderer, camera, frustum)
      probe?.end()
      probe?.begin('windows', gl)
      for (const pane of Object.values(finishes.glass))
        pane.prepare(renderer, scene, camera, frustum, light)
      probe?.end()
      water.material.uniforms.indirect.value = false
      previous.copy(projection)
    }
    // The sky moves about a pixel per second in the reflection. Refresh it
    // even when the eye rests. A plate or reduced-motion view holds time at 0.
    if (
      (moved || relit || Math.abs(seconds - mirrorTime) >= 0.5) &&
      frustum.intersectsBox(river) &&
      !riverBehindDeck(camera, true) &&
      reflectCamera(camera, reflection)
    ) {
      mirrorTime = seconds
      probe?.begin('river', gl)
      mirror.setSize(
        Math.min(640, Math.ceil(canvas.width * 0.45)),
        Math.min(384, Math.ceil(canvas.height * 0.45)),
      )
      water.material.uniforms.mirrorFocal.value =
        mirror.height * 0.5 * reflection.projectionMatrix.elements[5]
      reflection.layers.set(0)
      reflection.layers.enable(4)
      reflection.layers.enable(5)
      reflection.layers.enable(reflectedGround)
      reflection.layers.enable(reflectedCity)
      water.material.uniforms.project.value.multiplyMatrices(
        reflection.projectionMatrix,
        reflection.matrixWorldInverse,
      )
      water.visible = false
      renderer.setRenderTarget(mirror)
      renderer.render(scene, reflection)
      renderer.setRenderTarget(null)
      water.visible = true
      probe?.end()
    }
    // Each camera uses one multisample target. The final screen quad
    // needs no second set of subsamples on the default framebuffer.
    const margin = Math.min(21 - Math.abs(v.x), 80 - Math.abs(v.z), 14 - v.y)
    const quayDistance = Math.hypot(v.x + 22, v.z - 56)
    const strength = lens
      ? Number(nearStreet || lens.id === '751')
      : Math.max(T.MathUtils.smoothstep(margin, 0, 3), 1 - T.MathUtils.smoothstep(quayDistance, 21, 39))
    contact(renderer, scene, camera, Math.max(strength, pavilionContact(v.x, v.z, v.y)), lens?.ev)
    markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
  }
  return draw
}
