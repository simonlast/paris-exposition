import { leaveCloth, loadCloth } from './flags/cloth.ts'
import { aerialDetail, eyeDetail } from './renderer/detail.ts'
import { drawAlike } from './renderer/alike.ts'
import { eyeCover } from './renderer/cover.ts'
import { eyeOccluders, renderStatic } from './renderer/staticBatches.ts'
import { loadWalkLighting, type InstallLighting } from './walkLighting'
import { beginIron } from './ironTask'
import { openWorkshop } from './workshop/index.ts'
import { laterShapes, type Around } from './workshop/later.ts'
import { finishFinePlants, lateBeds, openWithoutFinePlants } from './bedding.ts'
import { loadForms } from './architectureForms'
import { pavilions, promenade } from './district'
import { passageLight } from './quay'
import { masonryLayer } from './renderer/sunlight'
import { loadGilding } from './gilding'
import { loadReliefs } from './italy/reliefs'
import lightStatues from 'virtual:statues'
import * as smallPictures from 'virtual:small-pictures'
import { lateStatues, loadSculpture, sculpture } from './sculpture'
import { loadBounce } from './renderer/bounce'
import { loadFloor } from './renderer/floor'
import bounceURL from './bounce.bin?url'
import { loadShelter } from './renderer/shelter'
import { foliageTexture } from './foliage'
import { underBridge, visibleIron } from './bridgeIron'
import { lampShadow } from './bridgeLights'
import { sunOnly } from './renderer/cast'
import { housed, prepareCasterPrograms, streetShadows } from './renderer/shadow'
import { closeGround, reflectedGround } from './ground'
import * as T from 'three'
import { again } from './arrive.ts'
import { shopWindows, windowMirrors } from './renderer/glass.ts'
import { glimpse } from './renderer/glimpse'
import { poolPictures } from './renderer/around.ts'
import { waterUniforms } from './renderer/water.ts'
import { fairJets } from './renderer/jets.ts'
import { riverSurface } from './renderer/river'
import {
  riverInView,
  reflectCamera,
  riverBehindBank,
  riverBehindDeck,
  riverFarFromDeck,
} from './renderer/riverCamera'
import { airLight } from './renderer/air'
import { finishReady, prepareLate, prepareSurfaces } from './renderer/prepare.ts'
import { skyDome } from './renderer/sky'
import { exposed, parisLight } from './parisLight'
import { daylight } from './daylight'
import { probe } from './renderer/profiling'
import shelterURL from './shelter.bin?url'
import transferURL from './delza-daylight.bin?url'
import { shopLighting } from './shopLighting'
import { shopField } from './shopField'
import { joinParts } from './renderer/joined'
import { cutters } from './renderer/refine'
import { keepPictures } from './renderer/keep'
import { lateShapes } from './renderer/late'
import { openSmall } from './renderer/pictures'
import { contactPass } from './renderer/contact'
import type { Match } from './matches'
import { streetMaterials } from './streetMaterials'
import { cityShade, closeCity, reflectedCity } from './kit'
import { skyline } from './backdrop/index'
import { leaveCity, loadCity } from './backdrop/paris'
import { eyeLevel, rad, groundHeight, type View } from './model'

// What the first view can show, whatever way it is drawn. `focal` is in pixels.
function around(view: View, canvas: HTMLCanvasElement, focal: number): Around {
  const { clientWidth: w, clientHeight: h } = canvas
  const eye = new T.PerspectiveCamera(w < h ? 70 : 55, w / h, 0.1, 5000)
  eye.position.set(view.x, eyeLevel(view), view.z)
  eye.rotation.set(view.pitch * rad, -view.yaw * rad, 0, 'YXZ')
  eye.updateMatrixWorld()
  const all = eye.projectionMatrix.clone().multiply(eye.matrixWorldInverse)
  return { eye: eye.position, view: new T.Frustum().setFromProjectionMatrix(all), focal }
}

export async function world(
  canvas: HTMLCanvasElement,
  markers?: (camera: T.PerspectiveCamera) => void,
  loadLighting: () => Promise<InstallLighting> = loadWalkLighting,
  // Where the visitor starts. Without it, every shader is ready before the first view.
  opening?: View,
) {
  // Creating the renderer blocks this thread. Give the workers a head start.
  const iron = beginIron()
  // The sharpest that the first view can be, whatever the screen.
  const sharpest = (canvas.clientHeight * Math.min(devicePixelRatio, 1.5)) / 2 / Math.tan(27.5 * rad)
  // The new core cuts whole shapes, so it needs them all.
  const core = new URLSearchParams(location.search).get('core')
  const workshop = openWorkshop(opening && core === null ? around(opening, canvas, sharpest) : undefined)
  if (opening) {
    openWithoutFinePlants()
    openSmall(smallPictures.url, smallPictures.places)
  }
  probe?.begin('renderer')
  const reverse = import.meta.env.DEV && new URLSearchParams(location.search).has('reverseLight')
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  // Three counts the pictures of both stages together but warns by the limit of one. That
  // is a message for every draw with much light on it. Each stage has its own check.
  renderer.capabilities.maxTextures =
    renderer.capabilities.maxVertexTextures + renderer.capabilities.maxTextures
  probe?.end()
  probe?.begin('assets')
  const [finishes, visibility, leaves, shelter, bounce, gilding, install, , , , casts] =
    await Promise.all([
      streetMaterials(),
      again(() => new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL)),
      foliageTexture(renderer),
      loadShelter(shelterURL),
      loadBounce(bounceURL),
      loadGilding(),
      reverse ? null : loadLighting(),
      loadForms(),
      loadCity(),
      loadReliefs(),
      loadSculpture(opening, lightStatues),
      again(loadCloth),
      loadFloor(),
    ])
  probe?.end()
  probe?.begin('setup')
  const contact = contactPass()
  if (probe) renderer.info.autoReset = false
  const gl = renderer.getContext() as WebGL2RenderingContext
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.12, 20000)
  const air = airLight()
  const walkLight = parisLight('walk')
  const walkScale = new T.Vector4(1, 1, 0, 1),
    plainScale = new T.Vector4(1, 1, 0, 1)
  // The colour that the bounced light was baked with.
  const bakedSun = new T.Color(0xffefd9)
  const hazySun = new T.Color(0xfffaf2)
  const ahead = new T.Vector3()
  const { water, mirror, reflection } = riverSurface(scene, air)
  const sky = skyDome(scene, finishes.sky, air)
  // The dome draws last of all.
  for (const mesh of scene.children) if (mesh.renderOrder === 100) mesh.layers.enable(skyline)
  scene.environmentIntensity = 0.83
  finishes.pleats.envMap = finishes.gold.envMap = scene.environment
  camera.layers.enable(1)
  camera.layers.enable(2)
  camera.layers.enable(3)
  camera.layers.enable(closeGround)
  camera.layers.enable(closeCity)

  const creamSky = new T.Color(0xfff1dc)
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
  sun.layers.enable(skyline)
  sun.layers.enable(sunOnly)
  skyLight.layers.enable(skyline)
  sun.castShadow = true
  const shadowSize = innerWidth * innerHeight * devicePixelRatio ** 2 < 600000 ? 1024 : 4096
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
  sun.shadow.camera.layers.enable(cityShade)
  sun.shadow.camera.layers.enable(underBridge)
  sun.shadow.camera.layers.enable(lampShadow)
  scene.add(sun, sun.target)
  probe?.end()
  probe?.begin('unpacking')
  await workshop.unpacked
  probe?.end()
  const built = promenade(scene, finishes, gilding, iron.layers, iron.lamps)
  const { updateLamps, selectStreet, landing, capitalMeshes } = built
  probe?.begin('light data')
  const passageSun = passageLight(landing, capitalMeshes)
  const detailSun = shopLighting(scene, finishes, visibility as ArrayBuffer)
  probe?.end()
  probe?.begin('workshop wait')
  // Whoever has lost the line hears it now, not after the pavilions are built as well.
  await Promise.all([workshop.done, iron.arrived()])
  probe?.end()
  const advanceTrees = pavilions(scene, finishes, leaves, built)
  const statues = sculpture(scene, casts)
  probe?.begin('iron wait')
  await iron.finish()
  probe?.end()
  const reflectWindows = windowMirrors(
    shopWindows(scene, finishes.secondaryGlass, finishes.smudge, finishes.daylight),
  )
  const jets = fairJets()
  scene.add(...jets.meshes)
  const aroundPools = poolPictures(scene)
  drawAlike(scene)
  air.bind(scene, shelter, bounce)
  const previous = new T.Matrix4()
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  // Geometry is static. Wind and water use uniforms, and lamp selection
  // updates instance buffers. Mirrors share the same world transforms.
  // A moving scene node must update its own branch before the first pass.
  leaveCity()
  leaveCloth()
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const selectEyeDetail = eyeDetail(scene, closeCity)
  const selectAerialDetail = aerialDetail(scene)
  const { update: updateShadow, drawSite } = streetShadows(scene, sun)
  // From here on the parts are drawn together. They keep their own switches.
  eyeCover(scene, camera)
  // Still pictures are drawn at once, so there every picture stays whole.
  const kept = opening && keepPictures(renderer)
  probe?.begin('pictures')
  kept?.look(scene)
  probe?.end()
  probe?.begin('joining')
  // Ends when every shape is cut. The pieces then come in one set a frame.
  let refined = Promise.resolve()
  const joined = probe?.apart ? undefined : joinParts(renderer, scene, core !== null)
  if (joined) {
    // The new core: "new" cuts shapes while people walk, "ready" before the first view.
    for (const { items } of joined.groups)
      for (const { mesh } of items) for (const m of [mesh.material].flat()) kept?.leave(m)
    if (core) {
      const { cut, end } = cutters()
      refined = joined.refine(cut, core === 'ready').finally(end)
      if (core === 'ready') await refined
    }
  }
  // By now every finish has been looked at.
  const sharp = opening && kept?.open(new T.Vector3(opening.x, eyeLevel(opening), opening.z), sharpest)
  probe?.end()
  // A turn can expose a shop or tree material that was outside the initial
  // frustum. Compile all variants while loading, with the same linear output
  // and lights as the scene pass. The canvas has a different colour space.
  probe?.begin('shader preparation')
  renderer.setRenderTarget(mirror)
  const restoreLight = install?.(renderer, finishes.probes)
  restoreLight?.()
  const ready = Promise.all([
    prepareSurfaces(renderer, scene, camera, opening),
    prepareCasterPrograms(renderer, scene, camera),
  ])
  // The driver compiles on threads of its own. Send the shapes meanwhile, a part
  // at a time so that the poster keeps moving.
  if (joined) {
    probe?.begin('shapes to the card', gl)
    while (joined.send(48e6)) await new Promise((resolve) => setTimeout(resolve))
    probe?.end()
  }
  await sharp
  // The first garden reflection sees the shops even from a blank plaza.
  // Transfer their display maps while the driver compiles the shaders.
  for (const map of [finishes.paintedGlass.map, finishes.marble.map, finishes.satin, leaves.bark])
    if (map) renderer.initTexture(map)
  let [prepareRest]: [(() => Promise<void>) | undefined, unknown] = await ready
  // compileAsync waits for linking. The first uniform lookup also checks
  // the driver logs and resolves locations. Finish that work before the
  // user turns towards a material outside the initial camera frustum.
  finishReady(renderer)
  renderer.setRenderTarget(null)
  // What the first view does without.
  const late = lateShapes(camera)
  // Shadows that were drawn from light versions: those around the visitor, and all.
  let recast = false,
    complete = false
  let sendRest =
    opening &&
    (async () => {
      const prepare = (mesh: T.Mesh) => prepareLate(renderer, scene, camera, mirror, mesh)
      const plants = async () => {
        await workshop.grow()
        await finishFinePlants()
        late.add(...lateBeds(prepare))
        await late.start()
      }
      late.add(...lateStatues(statues, renderer, prepare, kept || undefined))
      if (joined)
        late.add(
          ...laterShapes(scene, joined, sharpest, (balls) => {
            recast ||= balls.some((ball) => ball.distanceToPoint(camera.position) < 70)
          }),
        )
      await Promise.all([late.start(), plants()])
      complete = true
      window.dispatchEvent(new Event('picture'))
    })
  probe?.end()
  let mirrorTime = -Infinity
  let unsharp = false
  const renewWindows = () => {
    reflectWindows.renew()
    for (const pane of Object.values(finishes.bent)) pane.renew()
    unsharp = true
  }
  // Whether shaders and pictures of the rest of the fair are still on their way.
  let arriving = !!opening
  // Whether the last frame went without a mirror for the river.
  let unmirrored = false
  // Whether a pool near the eye still waits for its picture.
  let poolsLeft = true
  const stepPools = (light: string, still: boolean, seconds: number, hidden: (box: T.Box3) => boolean) =>
    aroundPools.step({
      renderer,
      scene,
      eye: camera,
      frustum,
      light,
      still,
      busy: arriving,
      hidden,
      plant: (eye, all) => advanceTrees(seconds, eye, all),
    })
  const riverGlimpse = glimpse(renderer, [water, ...(water.children as T.Mesh[])])
  let previousHeight = 0
  let previousLight = ''

  type Crop = {
    width: number
    height: number
    x: number
    y: number
    w: number
    h: number
    nativePixels?: boolean
  }
  const draw = (v: View, time: number, lens?: Match, crop?: Crop, fov?: number) => {
    if (probe) {
      probe.frame(v)
      renderer.info.reset()
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // Fix the walking sample budget for the entire route. No resize while
    // moving. Allow extra pixel density for frozen comparisons and crops.
    const sweep = lens ? undefined : probe?.walkPixels
    // The offline measurement pass requests exactly one output sample
    // per CSS pixel. Rescaling a scan invalidates its landmark coordinates.
    const ratio =
      lens && crop?.nativePixels
        ? 1
        : Math.min(
            devicePixelRatio,
            sweep ? 2 : 1.5,
            Math.sqrt((lens ? 2600000 : (sweep ?? 2400000)) / (w * h)),
          )
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setDrawingBufferSize(w, h, ratio)
    camera.aspect = w / h
    // Restore walking clearance on the first frame out of any distant plate.
    // Aloft nothing stands close to the eye. Depth is shared out from the near
    // plane, so move it forward or distant surfaces flicker through each other.
    camera.near = lens?.near ?? Math.max(0.12, v.y * 0.01, (v.y - 50) * 0.1)
    camera.fov = lens?.fov ?? fov ?? (w < h ? 70 : 55)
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
    camera.position.set(
      v.x,
      lens?.eye === undefined ? eyeLevel(v) : lens.eye + groundHeight(v.x, v.z),
      v.z,
    )
    visibleIron(camera)
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, (lens?.roll ?? 0) * rad, 'YXZ')
    camera.updateMatrixWorld()
    kept?.step(camera, canvas.height)
    late.step()
    selectEyeDetail(camera, !!lens)
    selectAerialDetail(lens && lens.eye < 120 ? 0 : v.y)
    const nearStreet = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
    const light = lens?.id || 'walk'
    jets.show(lens?.id)
    const relit = previousLight !== light
    if (relit) {
      // Restore walk lighting before a surface can appear in a mirror.
      if (!lens && previousLight) restoreLight?.()
      previousLight = light
      const lighting = parisLight(lens?.id || 'walk', lens?.ev !== undefined)
      if (!lens?.id) {
        lighting.sky *= daylight.shade
        lighting.environment *= daylight.shade
      }
      if (reverse && !lens) lighting.sun.z *= -1
      skyLight.intensity = lighting.sky
      skyLight.color.set(0xd0e4ff).lerp(creamSky, (lighting.warm ?? 0) / 1.6)
      scene.environmentIntensity = lighting.environment
      sky.align(lighting.sun, lighting.haze)
      air.uniforms.smoke.value = lighting.smoke
      air.uniforms.mist.value = lighting.mist
      // Under haze a photograph's sky is printed to the tone of the plates, hardly
      // lighter than pale stone, whatever the exposure of the ground. On a clear day
      // its clouds are as white as the walls.
      const stops = lens ? T.MathUtils.clamp(exposed(lens.id, lens.ev), -1, 0.6) : 0
      const hazy = T.MathUtils.smoothstep(lighting.haze, 0, 0.1)
      // A sunny front may not stand before a leaden sky: judges marked that down
      // (A46206S, A47066). Where a strong sun comes through the haze the sky is brighter,
      // with some blue. Clear days need none.
      const fair = lens
        ? T.MathUtils.smoothstep(lighting.strength * lighting.sun.y, 1.6, 2.3) *
          T.MathUtils.smoothstep(lighting.haze, 0.3, 0.5)
        : 0
      air.uniforms.fairness.value = fair
      // A closed sky is darker still: 83 against our 91 in lightness on the plates that
      // have one (critique/tones/35.json).
      const closed = 1 - 0.27 * T.MathUtils.smoothstep(lighting.haze, 0.76, 0.92) * (1 - fair)
      // Towards the sun the sky is bright enough (A45514).
      camera.getWorldDirection(ahead)
      const lift = 0.35 * fair * (1 - T.MathUtils.smoothstep(ahead.dot(lighting.sun), 0, 0.6))
      sky.held.value = lens ? T.MathUtils.lerp(0.96, 1.07 * (1 + lift) * 2 ** -stops, hazy) * closed : 1
      // The bounce was traced for the walking sun. For a photograph keep
      // its colour and scale the total light reaching the ground, or the ground and
      // the walls together: a low sun leaves the ground dim and lights the fronts.
      const share = (l: typeof lighting, y: number) => 1.35 * y * l.strength + 1.6 * l.sky
      const both = (l: typeof lighting) => (l.sun.y + 0.45 * Math.hypot(l.sun.x, l.sun.z)) / 1.6
      const gain = Math.max(
        share(lighting, lighting.sun.y) / share(walkLight, walkLight.sun.y),
        share(lighting, both(lighting)) / share(walkLight, both(walkLight)),
      )
      // A sun from another side strikes the walls and paving that the picture is about,
      // where the traced one left them in shade. Exact light in such views gave about
      // half as much again. A plate with an `ev` of its own was judged without it.
      const aside = lighting.sun.angleTo(walkLight.sun) * T.MathUtils.RAD2DEG
      const turned =
        lighting.bounce === 1 && lens?.ev === undefined
          ? 1 + 0.5 * T.MathUtils.smoothstep(aside, 12, 32)
          : lighting.bounce
      air.indirectScale.value.set(
        (lighting.sky + lighting.environment) / (walkLight.sky + walkLight.environment),
        turned * gain,
        lighting.warm ?? (lens?.ev === undefined ? T.MathUtils.smoothstep(lighting.haze, 0.3, 0.9) : 0),
        1,
      )
      walkScale.set(air.indirectScale.value.x, gain * daylight.bounce, daylight.warm, 1)
      finishes.pleats.envMapRotation.copy(scene.environmentRotation)
      finishes.gold.envMapRotation.copy(scene.environmentRotation)
      sun.position.copy(sun.target.position).addScaledVector(lighting.sun, 270)
      sun.intensity = lighting.strength
      // Thin cloud mixes the sun with the white of the sky round it. The roads of A47920
      // and A45492, both under a haze, are an eighth cooler than under a clear sun.
      sun.color.set(daylight.colour)
      if (lens?.id) sun.color.lerp(hazySun, T.MathUtils.smoothstep(lighting.haze, 0.15, 0.4))
      // Most of the bounce began as sunlight, the rest as skylight.
      const tint = air.bounceTint.value.setRGB(
        ...((['r', 'g', 'b'] as const).map((c) => (sun.color[c] / bakedSun[c]) ** 0.75) as [
          number,
          number,
          number,
        ]),
      )
      tint.multiplyScalar(1 / (0.2126 * tint.r + 0.7152 * tint.g + 0.0722 * tint.b))
      probe?.begin('sun shadow', gl)
      detailSun.update(renderer, scene, sun)
      passageSun.update(renderer, scene, sun)
      drawSite(renderer)
      probe?.end()
    }
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !projection.equals(previous) || previousHeight !== canvas.height
    // Once everything is there, the shadows that are drawn once are drawn again,
    // while nobody moves.
    if (complete && !late.left() && !moved) {
      complete = false
      aroundPools.renew()
      // A mirror drawn before the trees were there would keep shining with open sky.
      renewWindows()
      poolsLeft = true
      detailSun.update(renderer, scene, sun)
      passageSun.update(renderer, scene, sun)
      drawSite(renderer)
      recast = true
    }
    if (updateShadow(v, lens) || recast) {
      recast = false
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate = true
    }
    // The chosen daylight belongs out of doors. A room keeps the light traced for it.
    if (!lens?.id) air.indirectScale.value.lerpVectors(walkScale, plainScale, housed.value)
    const seconds = lens ? 0 : time * 0.001
    sky.advance(seconds)
    water.material.uniforms.clock.value = seconds
    if (moved || relit) frustum.setFromProjectionMatrix(projection)
    // Now and then the water stirs. A comparison shows it at rest.
    waterUniforms.breeze.value = seconds
    const walls = eyeOccluders(scene, camera, frustum),
      cover = eyeCover(scene, camera)
    const hidden = (box: T.Box3) => cover.hidden(box) || !!walls?.hidden(box)
    // What stands round the nearest pools, for the water to mirror.
    if (moved || relit || poolsLeft) {
      probe?.begin('pools', gl)
      water.material.uniforms.indirect.value = true
      poolsLeft = stepPools(light, !!lens, seconds, hidden)
      // Asked for once this frame is over, or it would be taken as drawn already.
      if (aroundPools.waiting()) queueMicrotask(() => window.dispatchEvent(new Event('picture')))
      water.material.uniforms.indirect.value = false
      probe?.end()
    }
    const mirrors = {
      renderer,
      scene,
      eye: camera,
      frustum,
      light,
      still: !!lens,
      opening: arriving,
      hidden,
    }
    // What the windows drawn in this frame show from behind the visitor's back. The trees that
    // stand there are put out for them alone, and never for the main picture.
    const mirrored = moved || relit || unsharp ? reflectWindows.plan(mirrors) : undefined
    advanceTrees(seconds, camera.position, frustum, hidden, mirrored)
    if (moved || relit) {
      previousHeight = canvas.height
      updateLamps(camera.position, frustum)
      probe?.begin('street mirrors', gl)
      water.material.uniforms.indirect.value = true
      selectStreet(renderer, camera, !!lens)
      probe?.end()
      probe?.begin('windows', gl)
      for (const pane of Object.values(finishes.probes))
        pane.prepare(renderer, scene, camera, frustum, light)
      probe?.end()
      water.material.uniforms.indirect.value = false
      previous.copy(projection)
    }
    if (moved || relit || unsharp) {
      probe?.begin('shop windows', gl)
      water.material.uniforms.indirect.value = true
      unsharp = reflectWindows(mirrors)
      for (const pane of Object.values(finishes.bent)) {
        pane.prepare(mirrors)
        unsharp ||= pane.unfinished()
      }
      water.material.uniforms.indirect.value = false
      if (mirrored) advanceTrees(seconds, camera.position, frustum, hidden)
      probe?.end()
    }
    // The sky moves about a pixel per second in the reflection. Refresh it
    // even when the eye rests. A plate or reduced-motion view holds time at 0.
    const reflects = riverInView(frustum) && !riverBehindBank(camera) && !riverBehindDeck(camera, true)
    const hides = reflects && !lens && !riverGlimpse.likely(camera)
    water.material.uniforms.indirect.value = hides
    if (
      reflects &&
      !hides &&
      (moved || relit || unmirrored || Math.abs(seconds - mirrorTime) >= 0.5) &&
      reflectCamera(camera, reflection)
    ) {
      mirrorTime = seconds
      probe?.begin('river', gl)
      mirror.setSize(
        Math.min(1024, Math.ceil(canvas.width * 0.6)),
        Math.min(640, Math.ceil(canvas.height * 0.6)),
      )
      water.material.uniforms.mirrorFocal.value =
        mirror.height * 0.5 * reflection.projectionMatrix.elements[5]
      if (riverFarFromDeck(camera)) reflection.layers.set(skyline)
      else {
        reflection.layers.set(0)
        reflection.layers.enable(4)
        reflection.layers.enable(5)
        reflection.layers.enable(reflectedGround)
        reflection.layers.enable(reflectedCity)
      }
      water.material.uniforms.project.value.multiplyMatrices(
        reflection.projectionMatrix,
        reflection.matrixWorldInverse,
      )
      water.visible = false
      renderer.setRenderTarget(mirror)
      renderStatic(renderer, scene, reflection)
      renderer.setRenderTarget(null)
      water.visible = true
      probe?.end()
    }
    unmirrored = hides
    if (!lens) riverGlimpse.watch(camera)
    // Each camera uses one multisample target. The final screen quad
    // needs no second set of subsamples on the default framebuffer.
    contact(
      renderer,
      scene,
      camera,
      1,
      lens && exposed(lens.id, lens.ev),
      !lens,
      air.uniforms.solarDirection.value,
      1 - air.uniforms.cloudCover.value,
      time,
    )
    riverGlimpse.stop()
    markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
    if (prepareRest)
      void prepareRest()
        .catch((e) => console.warn(e))
        .finally(() => {
          arriving = false
          renewWindows()
          // A still view is drawn once, so ask for its small mirrors.
          window.dispatchEvent(new Event('picture'))
        })
    prepareRest = undefined
    if (sendRest) void sendRest()
    sendRest = undefined
  }
  return Object.assign(draw, { settled: () => refined, kept })
}
