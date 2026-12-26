import '../geometry/measures.ts'
import { leaveCloth, loadCloth } from '../kit/flags/cloth.ts'
import { aerialDetail, eyeDetail } from '../renderer/detail.ts'
import { keepFinest } from '../renderer/finest.ts'
import { drawingAlike } from '../renderer/alike.ts'
import { eyeCover } from '../renderer/cover.ts'
import { eyeOccluders, renderStatic } from '../renderer/staticBatches.ts'
import { loadWalkLighting, type InstallLighting } from '../light/walkLighting'
import { beginIron } from '../loading/ironTask'
import { beginBeforehand } from '../loading/beforehand/index.ts'
import { expectShapes } from '../loading/workshop/arrivals.ts'
import { openWorkshop } from '../loading/workshop/index.ts'
import { finishFinePlants, lateBeds, openWithoutFinePlants } from '../plants/bedding.ts'
import { loadForms } from '../places/architectureForms'
import { pavilions, promenade } from '../places/district'
import { passageLight } from '../places/quays/quay'
import { masonryLayer } from '../renderer/sunlight'
import { loadGilding } from '../kit/gilding'
import { loadReliefs } from '../places/italy/reliefs'
import lightStatues from 'virtual:statues'
import * as smallPictures from 'virtual:small-pictures'
import { lateStatues, loadSculpture, sculpture } from '../kit/sculpture'
import { loadBounce, moreBounce } from '../renderer/bounce'
import { airWalk, expectAir, loadAir, walking } from '../light/air.ts'
import { truth } from '../light/name'
import { loadCrownLight } from '../light/crowns'
import { loadFloor } from '../renderer/floor'
import bounceParts from 'virtual:bounce'
import treesURL from 'virtual:trees'
import { loadShelter } from '../renderer/shelter'
import { foliageTexture, grownTrees } from '../plants/foliage'
import { underBridge, visibleIron } from '../places/bridge/bridgeIron'
import { lampShadow } from '../places/bridge/bridgeLights'
import { sunOnly } from '../renderer/cast'
import { housed, prepareCasterPrograms, streetShadows } from '../renderer/shadow'
import { closeGround, reflectedGround } from '../ground/ground'
import * as T from 'three'
import { shopWindows, windowMirrors } from '../renderer/glass.ts'
import { glimpse } from '../renderer/glimpse'
import { poolPictures } from '../renderer/around.ts'
import { poolsFrom } from '../renderer/poolFiles.ts'
import { waterUniforms } from '../renderer/water.ts'
import { fairJets } from '../renderer/jets.ts'
import { riverSurface } from '../renderer/river'
import {
  riverInView,
  reflectCamera,
  riverBehindBank,
  riverBehindDeck,
  riverFarFromDeck,
} from '../renderer/riverCamera'
import { airLight } from '../renderer/air'
import { ratioFor, restOf, stagesOf } from '../renderer/dots.ts'
import { sendBy } from '../renderer/pictures.ts'
import { finishReady, prepareLate, prepareSurfaces, sendAhead } from '../renderer/prepare.ts'
import { skyDome } from '../renderer/sky'
import { expectLight, lightComes, lightPlate, lightStored } from '../archive/surveys/lightPlates'
import { exposed, parisLight } from '../light/parisLight'
import { arrive } from '../loading/arrive.ts'
import { entrance } from './flight.ts'
import { daylight } from '../light/daylight'
import { probe } from '../renderer/profiling'
import shelterURL from '../baked/shelter.bin?url'
import transferURL from '../light/delza-daylight.bin?url'
import { shopLighting } from '../places/bridge/shops/shopLighting'
import { shopField } from '../places/bridge/shops/shopField'
import { joinInTurns } from '../renderer/joined'
import pieces, {
  shapes as lean,
  shade as shadeFiles,
  roughShade,
  first as firstView,
  outlines as outlineFile,
  pictures as firstPictures,
  places as knownPlaces,
  later as laterShaders,
  shaders,
} from 'virtual:library'
import { depthReader } from '../marquetry/depthPictures'
import { markOf, openLibrary } from '../marquetry/library'
import { readingApart } from '../marquetry/reading'
import type { Ready } from '../marquetry/ready'
import { cutters, type Cutter, type Job } from '../marquetry/shape'
import { again, unzip } from '../loading/arrive.ts'
import { unzipBeside } from '../loading/beside.ts'
import lightGrid from '../baked/bounceGrid.json' with { type: 'json' }
import pools from '../baked/pools.json' with { type: 'json' }
import streets from '../baked/streets.json' with { type: 'json' }
import { clearUp, owned } from '../marquetry/handed.ts'
import { keepPictures } from '../renderer/keep'
import { lateShapes } from '../renderer/late'
import type { Card } from '../marquetry/gl'
import { keepBlocks } from '../renderer/keptBlocks'
import { packAway } from '../renderer/packAway'
import { expectPictures, openSmall } from '../renderer/pictures'
import { contactPass, heldSky } from '../renderer/contact'
import { walkAir, walkBlue } from '../light/look.ts'
import type { Match } from '../archive/matches'
import { streetMaterials } from '../kit/streetMaterials'
import { cityShade, closeCity, reflectedCity } from '../kit/kit'
import { skyline } from '../places/city/index'
import { byWebGPU, core, cutting } from '../renderer/cutting'
import { sunCircle } from '../renderer/sunCircle'
import { shadeFromFiles, shadeNear } from '../renderer/farShade'
import { fairSquares, shadeAround, shadeInView } from '../renderer/shadeInView'
import { inTurns, turn } from '../marquetry/turns.ts'
import { needed, recall, remember } from '../marquetry/lately.ts'
import type { Known } from '../marquetry/first.ts'
import { likely, nearest, stepsAt } from '../marquetry/places.ts'
import { leaveCity, loadCity } from '../places/city/paris'
import { eyeLevel, rad, groundHeight, type View } from '../world/model'

// Draws with WebGPU. The file has the shaders that were translated when the site was built
// (tools/makeShade.mjs). Whatever it lacks is translated here.
async function openCard(canvas: HTMLCanvasElement) {
  const [{ openWebGPU }, kept] = await Promise.all([
    import('../marquetry/webgpu.ts'),
    shaders ? again(() => fetch(shaders).then((r) => r.json())) : undefined,
  ])
  return openWebGPU(canvas, { show: !probe?.unseen, kept })
}

// What is first needed farther on in the fair, or only by photographs. They would wait for up to a
// hundred programs, made one after the other while the page stands still. So the card makes them
// once the visitor walks, a few at a time.
async function prepareLater(over: Awaited<ReturnType<typeof openCard>>, most = 4) {
  if (!laterShaders) return
  const { readBeside } = await import('../marquetry/keptBeside.ts')
  const ways = await again(() => readBeside(laterShaders, over.shaders))
  if (ways) await over.makes.ahead(ways, (name) => over.shaders.get(name), most)
}

// Tell whoever times the opening when something it waits for has come.
const there = <R>(name: string, coming: Promise<R>) => {
  void coming.then(() => probe?.mark?.(name + ' there')).catch(() => {})
  return coming
}

// Whoever pays for each byte says so.
const thrifty =
  typeof navigator !== 'undefined' &&
  !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

export { expectLight }
export async function world(
  canvas: HTMLCanvasElement,
  markers?: (camera: T.PerspectiveCamera) => void,
  loadLighting: () => Promise<InstallLighting> = loadWalkLighting,
  // Where the visitor starts. Without it, every shader is ready before the first view.
  opening?: View,
  // Someone who looks about in pictures meanwhile: which way, and whether they want to go.
  meanwhile?: { view: () => View; goes: () => boolean },
) {
  // On a slow line it can take minutes until all is as fine as the eye can tell. Whoever stays looks
  // about in pictures of it meanwhile. Whoever wants to go further than they reach waits a moment for
  // full pictures, and what is still missing comes as they walk.
  const hurries = (since: number) => !!meanwhile?.goes() && performance.now() - since > 2500
  const unlessGone = async (coming: unknown) => {
    const begun = performance.now()
    let there = false
    const ends = Promise.resolve(coming).then(() => void (there = true))
    while (!there && !hurries(begun))
      await Promise.race([ends, new Promise((done) => setTimeout(done, 100))])
  }
  // Whoever has gone a step in the pictures from the entrance, or wants to, doesn't stay to look.
  const setsOut = () => {
    if (!opening || !meanwhile) return false
    const { x, z } = meanwhile.view()
    return meanwhile.goes() || Math.hypot(x - opening.x, z - opening.z) > 0.2
  }
  // Creating the renderer blocks this thread. Give the workers a head start.
  const iron = beginIron()
  beginBeforehand()
  // The sharpest that the first view can be, whatever the screen.
  const sharpest = (canvas.clientHeight * Math.min(devicePixelRatio, 1.5)) / 2 / Math.tan(27.5 * rad)
  // Pieces are cut from whole shapes, so it needs them all.
  const leanly = !!core && !!lean.length && !probe?.full
  const workshop = openWorkshop(undefined, leanly ? { files: lean } : {})
  if (leanly) expectShapes(workshop.unpacked)
  if (opening) {
    openWithoutFinePlants()
    openSmall(smallPictures.url, smallPictures.places)
  }
  // Building can't begin without what is in `begins`. Beside it comes only what is small or takes
  // long to prepare. The trees are large, so they come while the bridge is built, and what is
  // needed later comes behind them.
  let begun = () => {}
  const building = new Promise<void>((done) => (begun = done))
  const { plan, houses } = loadCity()
  void there('houses', houses)
  const begins = Promise.all([
    there('finishes', streetMaterials()),
    there('gilding', loadGilding()),
    there('forms', loadForms()),
    there('floor', loadFloor()),
    there('city plan', plan),
    // Without it the walk has live light.
    loadAir(opening).catch((error) => console.warn('No soft light', error)),
  ])
  begins.then(begun, begun)
  const growing = building.then(() => there('trees', grownTrees(treesURL)))
  const fair = Promise.all([
    again(() => new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL)),
    loadReliefs(),
    again(loadCloth),
  ])
  void there('reliefs and cloth', fair)
  const ground = begins.then(([finishes]) => there('ground', finishes.groundMaps.bring()))
  const carved = there('statues', loadSculpture(opening, lightStatues))
  const behind = <R>(get: () => Promise<R>) => growing.then(() => get())
  // What the view from the entrance needs is known, and comes in one file.
  const fromTheGate =
    opening && (['x', 'y', 'z', 'yaw', 'pitch'] as const).every((k) => opening[k] === entrance[k])
  // Shapes that were cut when the site was built. Whatever is missing there is cut here.
  const opened = behind(async () => {
    if (!core || !pieces.length) return
    const first = unzipBeside(pieces[0])
    // Some places have a file with all that is drawn there.
    const place = fromTheGate ? firstView : opening && nearest(knownPlaces, opening)?.[5]
    const apart = readingApart(pieces, first, byWebGPU && !probe?.lists)
    // Whoever comes back to where they stood last has a list of their own. The site has some for
    // where others often come.
    const go = async (place: string): Promise<Known> => {
      // Behind what the page can't begin without.
      if (fromTheGate) await Promise.all([first, fair, volumes])
      const known = await apart.goTo(place, fromTheGate)
      if (known.drawn) return known
      return { steps: (await stepsAt(knownPlaces, opening!)) ?? new Map() }
    }
    const expected = place ? go(place) : undefined
    if (opening && !place)
      void recall(pieces[0], opening)
        .catch(() => undefined)
        .then((steps) => steps ?? stepsAt(knownPlaces, opening))
        .then((steps) => steps && apart.expect(steps))
        .catch(() => {})
    const library = await openLibrary((i) => (i ? unzip(pieces[i]) : apart.opened), {
      reads: apart.reads,
    })
    return {
      ...library,
      known: expected ?? apart.known,
      came: Promise.resolve(expected).then(apart.complete),
      whole: Promise.resolve(expected).then(apart.free),
      ahead: apart.ahead,
      near: apart.near,
      goTo: apart.goTo,
      rest: apart.rest,
      rush: apart.rush,
      outlines: apart.outlines,
      allOutlines: apart.allOutlines,
      free: apart.free,
    }
  })
  // Anywhere else a room may be in view whose light comes last at the gate, so it comes with the rest.
  const [lightNear, lightFar] = bounceParts
  const loadLight = async () => {
    const near = loadBounce(lightNear)
    if (fromTheGate || !lightFar) return near
    const { url, runs = [] } = lightFar
    const [nx, ny, slices] = lightGrid.counts
    const [map, far] = await Promise.all([near, unzipBeside(url, { nx, ny, slices, runs })])
    const layer = 3 * nx * ny * 4
    let at = 0
    for (const [from, to] of runs)
      map.image.data!.set(far.subarray(at, (at += (to - from) * layer)), from * layer)
    return map
  }
  const volumes = behind(() => Promise.all([loadShelter(shelterURL), loadLight()]))
  // It comes after the shapes, and until it is there the leaves have live light.
  let leavesDark = true
  void opened
    .then((all) => all?.came)
    .then(loadCrownLight)
    .catch((error) => console.warn('No light on the leaves', error))
    .finally(() => (leavesDark = false))
  // The door waits for the shapes and for these. So they come as soon as the file of the shapes is on its
  // way: that alone leaves a quarter of a fast line idle, and they would only begin at its end.
  // While the first view's list is being made there is none to wait for.
  if (fromTheGate)
    expectPictures(
      firstPictures,
      Promise.all([
        opened.then((all): Promise<unknown> | undefined => (firstView ? all?.known : all?.came)),
        volumes,
      ]),
    )
  // Whoever waits for them hears what went wrong. Until then nobody else need complain.
  for (const one of [growing, begins, ground, fair, carved, opened, volumes]) one.catch(() => {})
  probe?.begin('renderer')
  const reverse = import.meta.env.DEV && new URLSearchParams(location.search).has('reverseLight')
  const over = byWebGPU ? await openCard(canvas) : undefined
  if (probe) probe.over = over
  sendBy(over?.idle)
  if ((over?.gl.getExtension('MARQUETRY_card') as Card | null)?.blocks) keepBlocks()
  const renderer = new T.WebGLRenderer({
    canvas,
    context: over?.gl,
    powerPreference: 'high-performance',
  })
  // Three counts the pictures of both stages together but warns by the limit of one. That
  // is a message for every draw with much light on it. Each stage has its own check.
  renderer.capabilities.maxTextures =
    renderer.capabilities.maxVertexTextures + renderer.capabilities.maxTextures
  probe?.end()
  probe?.begin('assets')
  const green = building.then(() => foliageTexture(renderer, growing))
  green.catch(() => {})
  const lighting = reverse ? undefined : there('lighting', behind(loadLighting))
  lighting?.catch(() => {})
  const [finishes, gilding] = await begins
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
  const { water, mirror, reflection, upstream } = riverSurface(scene, air)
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
  // The bridge needs nothing from the workshop. What the pavilions need comes meanwhile.
  const built = await inTurns(promenade(scene, finishes, gilding, iron.layers, iron.lamps))
  const { updateLamps, selectStreet, landing, capitalMeshes } = built
  probe?.begin('light data')
  const [visibility] = await fair
  const passageSun = passageLight(landing, capitalMeshes)
  const detailSun = shopLighting(scene, finishes, visibility as ArrayBuffer)
  probe?.end()
  probe?.begin('workshop wait')
  // Whoever has lost the line hears it now, not after the pavilions are built as well.
  const leaves = await green
  const [casts] = await Promise.all([carved, workshop.done, iron.arrived(), leaves.limbs, houses])
  probe?.end()
  upstream()
  const advanceTrees = await inTurns(pavilions(scene, finishes, leaves, built))
  const statues = sculpture(scene, casts)
  await turn()
  probe?.begin('iron wait')
  await iron.finish()
  probe?.end()
  const reflectWindows = windowMirrors(
    scene,
    shopWindows(
      scene,
      finishes.secondaryGlass,
      finishes.smudge,
      finishes.daylight,
      probe?.drawMirrors ? [] : streets.streets,
    ),
  )
  const jets = fairJets()
  scene.add(...jets.meshes)
  const aroundPools = poolPictures(scene, probe?.drawMirrors ? [] : poolsFrom(pools))
  await turn()
  await inTurns(drawingAlike(scene))
  probe?.begin('volumes wait')
  const [shelter, bounce] = await volumes
  const install = await lighting
  probe?.end()
  air.bind(scene, shelter, bounce)
  const previous = new T.Matrix4()
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  // Geometry is static. Wind and water use uniforms, and lamp selection
  // updates instance buffers. Mirrors share the same world transforms.
  // A moving scene node must update its own branch before the first pass.
  leaveCity()
  leaveCloth()
  if (cutting) keepFinest(scene)
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  await turn()
  const selectEyeDetail = eyeDetail(scene, closeCity)
  const selectAerialDetail = aerialDetail(scene)
  const madeShade = core && shadeFiles.length ? shadeFromFiles(shadeFiles, roughShade) : undefined
  const {
    update: updateShadow,
    draw: drawShadow,
    drawSite,
    crispness,
    renewSite,
    stepSite,
    site,
  } = streetShadows(
    scene,
    sun,
    madeShade && { sun: parisLight('walk').sun.clone().normalize(), tile: madeShade.tile },
  )
  // The shadows that are drawn once, and those of them that are to be drawn again.
  const keptShadows = [
    () => detailSun.update(renderer, scene, sun, true),
    () => passageSun.update(renderer, scene, sun, true),
  ]
  const stale: (() => void)[] = []
  let siteWaits = false
  // Whether anybody sees what is drawn. A photograph's view waits until it is complete.
  let shown = true
  // Goes on with the large shadow map where it falls into a photograph, and tells whether
  // something is left to do there. The city around the fair stays as it is until later.
  function stepShade() {
    const view = new T.Frustum().setFromProjectionMatrix(projection)
    const sunward = sun.position.clone().sub(sun.target.position).normalize()
    const left = () =>
      shadeInView(site.uniforms, sunward, view, camera.position).find(
        ({ i }) => i < fairSquares && !site.squares()[i].done,
      )
    const next = left()
    if (!next) return false
    // It takes the square nearest to the eye, as fine as that is far away. From right above
    // this one, as high as the camera is away, that is this one.
    const { middle } = next
    middle.y += middle.distanceTo(camera.position)
    return stepSite(renderer, scene, middle, joined?.partOf, true) && !!left()
  }
  // Set once the large shadow map has all that a photograph shows of it.
  let shaded = false
  // From here on the parts are drawn together. They keep their own switches.
  eyeCover(scene, camera)
  // Still pictures are drawn at once, so there every picture stays whole.
  const kept = opening && keepPictures(renderer)
  probe?.begin('pictures')
  await turn()
  if (kept) await inTurns(kept.looking(scene))
  await turn()
  probe?.end()
  probe?.begin('joining')
  const library = await opened
  // The page is built, so all that it is built from has come. Now the line is free for finer shapes.
  if (fromTheGate) library?.rest()
  // What gives large shapes their outline is asked for here. Whoever jumps as the door opens sees
  // houses as triangles if it isn't on the card by then. The rest waits for the first view, as the
  // line gives a share to whatever is on it.
  const outlining =
    library && opening && outlineFile && !thrifty ? library.outlines(outlineFile) : undefined
  const find =
    probe?.find ??
    (library && ((job: Job) => (job.where ? library.at(job.where) : library.find(markOf(job)))))
  // Ends when every shape is cut. The pieces then come in one set a frame.
  let refined = Promise.resolve()
  // Ends when the file of the first view is on the card.
  let filed: Promise<unknown> | undefined
  const joined = probe?.apart
    ? undefined
    : await inTurns(joinInTurns(renderer, scene, cutting, false, find))
  if (probe) probe.joined = joined
  // The light of the walk that was traced ahead comes and goes around the visitor.
  const soft = airWalk(renderer)
  if (joined) {
    // The new core: "new" cuts shapes while people walk, "ready" before the first view.
    for (const { items } of joined.groups)
      for (const { mesh } of items) for (const m of [mesh.material].flat()) kept?.leave(m)
    if (core) {
      const first = core === 'ready' || !!library
      let workers: ReturnType<typeof cutters> | undefined
      const cut: Cutter = async (job) => {
        // Some are known to stay whole.
        if (library?.has(markOf(job))) return
        probe?.missing?.(job)
        if (probe?.cut) return probe.cut(job)
        // Taken over here and not in shape.ts: a change to that file has all shapes cut anew.
        return owned(await (workers ??= cutters(first)).cut(job))
      }
      refined = joined.refine(cut, first).finally(() => workers?.end())
      if (first) await refined
      const store = joined.store()
      if (library && opening && store) store.mends = false
      // While shaders are made, the shapes of the first view go to the card.
      const brought = library?.known.then(joined.bring)
      void brought?.then(() => probe?.mark?.('shapes of the first view'))
      if (fromTheGate && firstView) filed = brought
    }
  }
  await turn()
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
    // What the card has not made by now it would make again, one after the other.
    over?.prepared,
  ])
  // The driver compiles on threads of its own. Send the shapes meanwhile, a part
  // at a time so that the poster keeps moving.
  if (joined) {
    probe?.begin('shapes to the card', gl)
    while (joined.send(48e6)) await new Promise((resolve) => setTimeout(resolve))
    probe?.end()
  }
  // What each part of the wait was for.
  void over?.prepared.then(() => probe?.mark?.('ways to draw made'))
  await ground
  if (sharp) void sharp.then(() => probe?.mark?.('sharp pictures there'))
  // Without its file the first picture would ask for all that it lacks, piece by piece, and take the
  // line from that very file.
  // Its first part has a complete picture, a few times rougher. For whoever sets out that is enough, as it
  // is after a leap: the rest comes as they walk.
  let stands = false,
    filled = false
  if (fromTheGate && firstView)
    void library?.known.then(async ({ drawn }) => {
      await library.came
      stands = !!drawn
    })
  const goesIn = () => stands && setsOut() && !joined?.store()?.begins()
  const full = unlessGone(Promise.all([sharp, filed])).then(() => void (filled = true))
  while (!filled && !goesIn()) await Promise.race([full, new Promise((done) => setTimeout(done, 50))])
  // The first garden reflection sees the shops even from a blank plaza.
  // Transfer their display maps while the driver compiles the shaders.
  for (const map of [finishes.paintedGlass.map, finishes.marble.map, finishes.satin, leaves.bark])
    if (map) renderer.initTexture(map)
  // The card gets all shapes together, so the first view asks for every picture there is.
  probe?.begin('pictures to the card', gl)
  if (over && joined) await sendAhead(renderer, scene)
  probe?.mark?.('first pictures sent')
  let [prepareRest]: [(() => Promise<void>) | undefined, ...unknown[]] = await ready
  probe?.mark?.('programs ready')
  // compileAsync waits for linking. The first uniform lookup also checks
  // the driver logs and resolves locations. Finish that work before the
  // user turns towards a material outside the initial camera frustum.
  finishReady(renderer)
  if (over && joined) await sendAhead(renderer, scene)
  probe?.end()
  // Every picture is on the card. From now on they shrink there.
  const packing = opening && over && !probe?.spread ? packAway(over.pack, over.idle) : undefined
  renderer.setRenderTarget(null)
  // What the first view does without.
  const late = lateShapes(camera, 4, library?.free)
  // Whether shadows still lack what came late.
  let complete = false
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
      await Promise.all([late.start(), plants()])
      complete = true
      window.dispatchEvent(new Event('picture'))
    })
  probe?.end()
  let mirrorTime = -Infinity
  // Whether a mirror was drawn before its shapes were there.
  let mirrorsWait = false
  let unsharp = false
  const renewWindows = () => {
    reflectWindows.renew()
    for (const pane of Object.values(finishes.bent)) pane.renew()
    unsharp = true
  }
  // Whether shaders and pictures of the rest of the fair are still on their way.
  let arriving = !!opening
  // Whether the card still makes what only photographs need. To draw one now would hold the page
  // for as long as that takes, so it waits, and the page stays alive.
  let unprepared = !!(over && opening)
  // While somebody waits for a photograph nothing else moves on the page, so more go at a time.
  let hurried: Promise<void> | undefined
  let behindDoor = !!opening && !!library
  // Whether that door is still shut, and whether something in view has no shade from far away yet.
  let doorShut = behindDoor,
    farShadeLacks = false
  // The crisp shadows around the visitor, and where they stood in the last picture.
  const circle = sunCircle()
  let circleShut = false,
    freshSince: number | undefined
  const stoodAt = new T.Vector3(Infinity, 0, 0)
  // The squares of the large shadow map that hold the shade as far as the crisp shadows go.
  const shadeClose = () => shadeAround(site.uniforms, camera.position, 48)
  // Whether it has all of that.
  const shadeStands = () => !!madeShade && site.fromFiles() && madeShade.has(shadeClose())
  // Nothing that can wait may slow the first view down.
  let rise = () => {}
  const risen = new Promise<void>((done) => (rise = done))
  // Where somebody is about to be, since when, and when they came there.
  let awaited: { view: View; since: number; there?: number } | undefined
  /**
   * Whoever has just jumped has the line for themselves until they see all of it, for 10 s at most.
   * Ends at once for everybody else.
   */
  const seesAll = async () => {
    const begun = performance.now()
    while ((awaited || joined?.landing()) && performance.now() - begun < 10_000)
      await new Promise((done) => setTimeout(done, 100))
  }
  // Ends soon after the door has opened, and later for whoever jumps in that moment.
  let setFree = () => {}
  const lineFree = new Promise<void>((done) => (setFree = done))
  // Ends once every shape has its outline. What is only finer waits for that.
  let outlined: Promise<unknown> = Promise.resolve()
  // The first pictures after it have enough to do as well.
  const allMade = risen.then(async () => {
    for (let i = 0; over && i < 10; i++) await new Promise((done) => requestAnimationFrame(done))
    await over?.makes.behind()
  })
  // Whether the last frame went without a mirror for the river.
  let unmirrored = false
  // Whether a pool near the eye still waits for its picture.
  let poolsLeft = true
  // Whether the plants are set out for a pool just now, and not for the visitor.
  let elsewhere = false
  let sent = 0
  const stepPools = (
    light: string,
    still: boolean,
    seconds: number,
    hidden: (box: T.Box3) => boolean,
  ) => {
    const before = sent
    sent = joined?.store()?.sent ?? 0
    return aroundPools.step({
      renderer,
      scene,
      eye: camera,
      frustum,
      light,
      still,
      busy: arriving || !!joined?.landing(),
      full: sent - before > 2e6,
      hidden,
      plant(eye, all, forPool) {
        elsewhere = true
        advanceTrees(seconds, eye, all, undefined, undefined, undefined, forPool)
      },
    })
  }
  if (probe) {
    const plant = (eye: T.Vector3, all: T.Frustum) => {
      elsewhere = true
      advanceTrees(0, eye, all, undefined, undefined, undefined, true)
    }
    probe.mirrors = {
      pools: aroundPools.pools,
      windows: reflectWindows.spots,
      renderer,
      takeWindow(half) {
        water.material.uniforms.indirect.value = true
        const picture = reflectWindows.take(renderer, plant, half)
        water.material.uniforms.indirect.value = false
        return picture
      },
      async takePool(pool, rest) {
        water.material.uniforms.indirect.value = true
        const picture = await aroundPools.take({ renderer, scene, plant }, pool, rest)
        water.material.uniforms.indirect.value = false
        return picture
      },
    }
  }
  const riverGlimpse = glimpse(renderer, [water, ...(water.children as T.Mesh[])])
  let previousHeight = 0
  // When the view last changed.
  let movedAt = 0
  let pushes = false
  const eyeRests = restOf(),
    stages = stagesOf()
  // Whether the last picture was one at rest, and when it was begun.
  let rested = true,
    before = 0
  let previousLight = '',
    // Whose sun the large shadow maps were drawn for.
    shadowsOf = ''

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
    const begun = performance.now()
    joined?.begin()
    if (probe) {
      probe.frame(v)
      renderer.info.reset()
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // The number of dots stays the same while one moves. At rest all of the screen's are drawn.
    // A page that is drawn only when asked has to come back for that.
    const { rests: calmly, soon } = eyeRests(
      [v.x, v.y, v.z, v.yaw, v.pitch, fov, lens?.id, crop?.x, crop?.y, crop?.w, w, h],
      begun,
      pushes && !lens,
    )
    // A photograph has them from the first. Nobody sees it while it is zoomed (src/archive/held.ts).
    const still = calmly || !!lens
    if (rested && !still) stages.setsOff(w, h, devicePixelRatio, begun)
    // Not while a place is still coming, as that takes time of its own.
    else if (!still && !lens && !joined?.landing()) stages.took(begun - before, begun)
    before = begun
    rested = still
    const stage = lens ? 0 : stages.stage()
    if (soon && ratioFor(w, h, devicePixelRatio, true) > ratioFor(w, h, devicePixelRatio, false, stage))
      queueMicrotask(() => window.dispatchEvent(new Event('picture')))
    const sweep = lens ? undefined : probe?.walkPixels
    // The offline measurement pass requests exactly one output sample
    // per CSS pixel. Rescaling a scan invalidates its landmark coordinates.
    const ratio =
      lens && crop?.nativePixels
        ? 1
        : sweep
          ? Math.min(devicePixelRatio, 2, Math.sqrt(sweep / (w * h)))
          : ratioFor(w, h, devicePixelRatio, still, stage)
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
    kept?.step(camera, canvas.height, performance.now(), !!lens && !shown)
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
      sky.held.value = lens
        ? T.MathUtils.lerp(0.96, 1.07 * (1 + lift) * 2 ** -stops, hazy) * closed
        : heldSky()
      air.uniforms.skyHeld.value = lens ? sky.held.value : heldSky(walkAir)
      sky.blue.value = lens ? 1 : heldSky(walkBlue)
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
    }
    // The light of nearly every photograph is stored, and the sun's shadows with it. Then the shadows
    // of the walk stay as they are, for the little that is still lit here, such as what stands in a
    // mirror. To draw the whole fair from another sun took seconds, and again on the way out.
    const stored = !!lens?.id && lightStored(lens.id)
    const casts = stored && shadowsOf ? shadowsOf : light
    if (casts !== shadowsOf) {
      probe?.begin('sun shadow', gl)
      shadowsOf = casts
      for (const draw of keptShadows) draw()
      drawSite(renderer)
      madeShade?.begin()
      shaded = false
      stale.length = 0
      probe?.end()
    }
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !projection.equals(previous) || previousHeight !== canvas.height
    if (moved) movedAt = performance.now()
    // Shapes that were on their way when a shadow was drawn, or late statues and plants once
    // all are there and nobody moves. The shadows that stay are drawn again one a frame, so
    // that no frame has to wait for all. A photograph holds still.
    if (!stored) stale.shift()?.()
    packing?.frame(arriving || !!joined?.landing(), !moved)
    const settled = complete && !late.left() && !moved && !stored
    if (settled) {
      complete = false
      aroundPools.renew()
      // A mirror drawn before the trees were there would keep shining with open sky.
      renewWindows()
      poolsLeft = true
      renewSite()
    }
    // Until every shape has its outline, only the shade that is seen comes from the files.
    if (behindDoor) {
      const seen = shadeInView(
        site.uniforms,
        sun.position.clone().sub(sun.target.position).normalize(),
        new T.Frustum().setFromProjectionMatrix(projection),
        camera.position,
      )
      // What is far away stays rough until the door opens, as each square takes a third of a megabyte.
      const first =
        doorShut && roughShade
          ? seen.filter(({ middle }) => middle.distanceTo(camera.position) < shadeNear)
          : seen
      site.only([...shadeClose(), ...first.map(({ i }) => i)])
      if (site.fromFiles())
        farShadeLacks = !!madeShade?.fill(
          renderer,
          site.map,
          site.squares(),
          seen.map(({ i }) => i),
          doorShut ? 4 : 1,
        )
    }
    // The large map gets its shapes a part at a time, once the view has its own.
    siteWaits =
      !stored &&
      !(lens && shaded) &&
      ((lens && !rough() && stepShade()) ||
        stepSite(renderer, scene, camera.position, joined?.partOf, !rough()))
    const recast = settled || (!stale.length && joined?.recast())
    if (recast) stale.push(...keptShadows)
    if (lens && !stored) for (const draw of stale.splice(0)) draw()
    walking.value = lens?.id ? 0 : 1
    if (!lens?.id) {
      const { x, y, z } = camera.position
      soft?.follow([x, y, z], !!probe && !probe.asVisited)
    }
    if (!lens && joined) {
      // Until all is there only at the entrance's own door. At the grove and in Moser's garden the large map
      // has the shade of the trees otherwise than the crisp one, and that change is plain to see seconds
      // later. After a leap it bridges the moment in which each tree throws the shadow of a block.
      const fresh = doorShut && !!fromTheGate
      const leaps = !doorShut && stoodAt.distanceTo(camera.position) >= 20
      stoodAt.copy(camera.position)
      if (leaps) joined.sunLeaps()
      const lacks = circle.leapt() ? joined.sunRough() : circle.moves() && joined.shadeLacks()
      const ready = !(fresh || leaps) || shadeStands()
      const share = circle.share(performance.now(), { fresh, leaps, ready, lacks })
      // The first pictures are drawn before the squares of the large map have come. What the sun asked for in
      // those went before what is in view. If they don't come it asks after all.
      if (fresh) freshSince ??= performance.now()
      const comes = fresh && !!madeShade && performance.now() - freshSince! < 2500
      // After a leap the sun's shapes keep their place on the line, as they are wanted soon.
      joined.shadeHeld((!share && !circle.leapt()) || comes)
      crispness(share)
      if (!share !== circleShut) {
        circleShut = !share
        probe?.mark?.(circleShut ? 'crisp shadows wait' : 'crisp shadows come')
      }
      if (circle.moves()) window.dispatchEvent(new Event('picture'))
    } else joined?.shadeHeld(false)
    updateShadow(v, lens)
    drawShadow(renderer, camera, recast)
    // Shapes that were on their way when a mirror was drawn.
    const again = (mirrorsWait = !!joined?.mirrorsLate(!!lens))
    if (again && !stale.length) stale.push(...keptShadows)
    // The chosen daylight belongs out of doors. A room keeps the light traced for it.
    if (!lens?.id) {
      air.indirectScale.value.lerpVectors(walkScale, plainScale, housed.value)
      sky.held.value = heldSky()
      sky.blue.value = heldSky(walkBlue)
      air.uniforms.skyHeld.value = heldSky(walkAir)
    }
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
    if (!probe?.withoutMirrors && (moved || relit || poolsLeft)) {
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
      anew: again,
      opening: arriving,
      landing: joined?.landing(),
      hidden,
    }
    // What the windows drawn in this frame show from behind the visitor's back. The trees that
    // stand there are put out for them alone, and never for the main picture.
    const mirroring = !probe?.withoutMirrors && (moved || relit || unsharp || again)
    const mirrored = mirroring ? reflectWindows.plan(mirrors) : undefined
    const rests = !moved && !relit && !again && !elsewhere && !mirrored
    elsewhere = false
    advanceTrees(seconds, camera.position, frustum, hidden, mirrored, rests)
    if (moved || relit || again) {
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
    if (mirroring) {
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
    // A photograph whose light was traced ahead for its own hour takes that instead.
    const plate = lens?.id ? lightPlate(lens.id) : truth ? lightPlate('walk') : undefined
    const { smoke, mist } = air.uniforms
    const thick = [smoke.value, mist.value]
    if (plate) smoke.value = mist.value = 0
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
      plate && {
        light: plate,
        window: crop
          ? new T.Vector4(
              crop.x / crop.width,
              1 - (crop.y + crop.h) / crop.height,
              crop.w / crop.width,
              crop.h / crop.height,
            )
          : new T.Vector4(0, 0, 1, 1),
        held: sky.held.value,
        paint: (paint) => {
          smoke.value = -1
          paint()
        },
      },
    )
    ;[smoke.value, mist.value] = thick
    riverGlimpse.stop()
    markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
    if (prepareRest)
      void prepareRest()
        .catch((e) => console.warn(e))
        .finally(() => {
          arriving = false
          renewWindows()
          if (over)
            void risen
              .then(() => behindTheDoor(over))
              .then(() => prepareLater(over))
              .catch((e) => console.warn(e))
              .then(() => hurried)
              .finally(() => {
                unprepared = false
                probe?.mark?.('photographs can be drawn')
                window.dispatchEvent(new Event('picture'))
              })
          // A still view is drawn once, so ask for its small mirrors.
          window.dispatchEvent(new Event('picture'))
        })
    prepareRest = undefined
    // Everybody's fine statues and plants are 30 MB, which would share the line with what the first
    // view still waits for.
    if (sendRest) void risen.then(() => outlined).then(sendRest)
    sendRest = undefined
  }
  // Programs that nothing showed with at the gate are made once the door is open. What needs one is
  // left out until then. The view asks again by itself, but shadows and mirrors that stay do not.
  const behindTheDoor = async ({ makes }: NonNullable<typeof over>) => {
    await allMade
    probe?.mark?.(`other ways to draw made: ${makes.told.left} draws left out`)
    if (!makes.told.left) return
    complete = true
    window.dispatchEvent(new Event('picture'))
  }
  // Whether the last picture still lacked pieces that anyone would miss.
  const rough = () => {
    const told = library && joined?.told()
    return !!told && told.rough > 0.002 * told.seen
  }
  // Whether anyone would see that it did. The last fine steps may come behind the open door.
  const plain = (most = 0.002) => {
    const told = library && joined?.told()
    return !!told && told.plain > most * told.seen
  }
  // Behind the first view's file only pieces of far things are missing. In a film of
  // everything behind the poster the picture looked the same without them, and they take seconds.
  const doorWaits = () => plain(0.01)
  // The card answers a few pictures later.
  const answers = 5
  // The light of rooms far from the gate comes last, and the door doesn't wait for it. Until it is
  // there, no photograph is shown, so one that is opened asks for it.
  let roomsLit = !fromTheGate || !lightFar
  const lightRooms = async () => {
    await again(() => moreBounce(renderer, bounce, lightFar))
    roomsLit = true
    window.dispatchEvent(new Event('picture'))
  }
  let askForLight = () => {}
  const lightAsked = new Promise<void>((done) => (askForLight = done))
  if (!roomsLit)
    risen
      .then(() => Promise.race([lightAsked, lineFree]))
      .then(lightRooms)
      .catch((error) => console.warn('Some rooms stay without their light', error))
  // Nobody sees the scene before the first view has its pieces, nor before what they see when
  // they turn round is there at least a little coarser.
  if (library && opening) {
    // Half a minute is enough for the last fine steps. On a slow line walls and towers may still be
    // missing then, and whoever looks about in the pictures of it meanwhile is better off there.
    const begun = performance.now()
    const broken = () => {
      const told = joined?.told()
      return !told || told.rough > 0.02 * told.seen
    }
    const late = () => performance.now() - begun > (meanwhile && broken() ? 300_000 : 30_000)
    const wait = async (stage: string, on: (n: number) => boolean, from = () => opening) => {
      probe?.begin(stage)
      let n = 0
      for (; on(n) && !late(); n++) {
        draw(from(), performance.now())
        // The card says what it lacks once it has drawn. Pictures that pile up only delay that.
        await Promise.all([over?.idle(), new Promise((done) => setTimeout(done, 8))])
      }
      probe?.end()
      probe?.mark?.(`${stage}: ${n} drawn`)
    }
    joined?.unseen(true, camera)
    // It lands beside what the first view needs, wherever that leaves room.
    void outlining?.then((known) => joined?.outline(known))
    await wait('first pictures', (n) => n < answers)
    await wait('first view', () => doorWaits() && !goesIn() && (broken() || !meanwhile?.goes()))
    // Outlines that the file didn't bring come next, one by one.
    library.allOutlines()
    const filed = async () => {
      await outlining
      return joined?.outlines()
    }
    if (!thrifty) outlined = filed().catch((error) => console.warn('Outlines come one by one', error))
    // Whoever wants to go need not wait for what is behind them. It comes as they walk.
    const all = () => !meanwhile?.goes() && !goesIn() && (doorWaits() || !joined?.surrounded())
    await wait('surroundings', all, meanwhile?.view)
    // One sees at once if a tree throws the shadow of a block, or if all crowns turn from pale to
    // green. A few pictures more, so that nothing of the change is left to see.
    const since = performance.now()
    let used = 0
    const dim = () => {
      used = leavesDark ? 0 : used + 1
      // What the large map shows is enough until the crisp shadows are whole.
      const lacks = farShadeLacks || (!(fromTheGate && shadeStands()) && !!joined?.shadeLacks())
      return performance.now() - since < 6000 && (used < 5 || lacks)
    }
    await wait('shade', dim, meanwhile?.view)
    await probe?.door?.(() => draw(opening, performance.now()))
    doorShut = false
    joined?.unseen(false)
    aroundPools.ready(renderer)
    // All that is wanted of the whole fair from some 130 m away lies in the first 600 MB. With that
    // on the disk of this machine, nobody who flies there waits for the line.
    // The outlines come before that.
    outlined = Promise.race([outlined, new Promise<void>((done) => setTimeout(done, 8000))]).then(
      async () => {
        await seesAll()
      },
    )
    void outlined.then(() => library.ahead(thrifty ? 150e6 : 600e6))
  }
  // Its colours take a third of a second. Whoever jumps meanwhile goes before all that comes then.
  void finishes.groundMaps
    .sharpen(() => seesAll().then(setFree))
    .then(() => window.dispatchEvent(new Event('picture')))
    .catch((error) => console.warn('The ground stays soft', error))
    .finally(setFree)
  // Until then only the shade in view is on the line, wherever that is, and no gaps are mended.
  void outlined.then(() => {
    kept?.walked()
    behindDoor = false
    site.only()
    const store = joined?.store()
    if (store) store.mends = true
    // What the opening leaves behind is as large as the scene itself. The end of the search holds up a
    // picture, which nobody sees while the view rests.
    const quiet = () => performance.now() - movedAt > 1000 && !joined?.landing()
    setTimeout(() => clearUp(quiet), 10_000)
  })
  rise()
  // What a photograph's view still waits for before it may be seen, if anything. It shows once it
  // stands and has its light, and what is only finer comes while one looks. Nothing holds it up
  // for good: each has its time.
  const lacking = (id: string) => {
    if (stills < (library ? answers : 1)) return 'first pictures'
    const told = library && joined?.told()
    const now = performance.now(),
      gone = now - since
    if (gone < 12_000) {
      if (told && told.rough > 0.02 * told.seen) return 'shapes'
      if (lightComes(id)) return 'its light'
      if (!roomsLit) {
        askForLight()
        return 'light of the rooms'
      }
    }
    if (gone < 1500 && plain()) return 'finer shapes'
    smooth ??= now
    // Without light of its own its shadows are drawn here, and one would see them come.
    const own = lightStored(id)
    if (now - smooth > (own ? 200 : 800)) return
    if (!own && siteWaits) return 'shadows'
    if (mirrorsWait || unsharp || poolsLeft) return 'mirrors'
    if (kept && !kept.sharpest()) return 'pictures'
  }
  // A view at rest is drawn seldom, a photograph only once. So ask for it again until all
  // of its pieces are there.
  let last = '',
    lastPart: string | undefined,
    stills = 0,
    since = 0,
    smooth: number | undefined,
    asked = false
  // What a visitor's view needs, once they have stood there for a moment.
  let noting = 0,
    noted = ''
  function note(v: View, here: string) {
    if (here === noted) return
    noted = here
    // The photographs close by are where most go next.
    if (!thrifty) library?.near(likely(knownPlaces, v))
    if (typeof caches === 'undefined') return
    clearTimeout(noting)
    noting = window.setTimeout(async () => {
      const store = joined?.store(),
        chooser = joined?.chooser()
      if (here !== last || !store || !chooser) return
      const steps = await inTurns(needed(store.present(), chooser.without), 4)
      if (here === last) await remember(pieces[0], v, steps).catch(() => {})
    }, 3000)
  }
  // For whoever times it (tools/proof/opened.mjs).
  let waited: string | undefined
  const waitsFor = (what: string | undefined) => {
    if (what !== waited) probe?.mark?.(what ? 'photograph waits: ' + what : 'photograph shows')
    waited = what
  }
  const drawn: typeof draw = (...now) => {
    const [v, , lens, crop] = now
    const here = [v.x, v.y, v.z, v.yaw, v.pitch, lens?.id].join()
    reached(v)
    if (here !== last) {
      stills = 0
      since = performance.now()
      smooth = undefined
      shown = !lens
    }
    last = here
    // Another part of a photograph lacks other shapes, but it has been shown already.
    const part = crop && [crop.x, crop.y, crop.width, crop.w].join()
    if (part !== lastPart) stills = 0
    lastPart = part
    if (lens && unprepared) {
      if (over && !hurried) hurried = risen.then(() => prepareLater(over, 12)).catch(() => {})
      waitsFor('ways to draw')
      since = performance.now()
      return
    }
    draw(...now)
    if (!shown) {
      joined?.store()?.load(64e6)
      const lacks = lacking(lens!.id)
      waitsFor(lacks)
      shown = !lacks
    }
    if (!library && shown) return
    if (asked || stills++ >= (siteWaits || !shown ? 3000 : 600)) return
    // The last fine steps come soon too, unless there is no room for them.
    const fine = stills >= 120 || (lens ? finished() : !joined?.told()?.missed)
    // What the large shadow map lacks far away comes from files and asks for itself.
    const waits = siteWaits && (!!lens || !site.fromFiles())
    if (stills >= answers && fine && !rough() && !waits && shown) {
      if (!lens && opening) note({ ...v }, here)
      return
    }
    asked = true
    const again = () => {
      asked = false
      window.dispatchEvent(new Event('picture'))
    }
    void Promise.all([over?.idle(), new Promise((done) => setTimeout(done))]).then(again, again)
  }
  let going: typeof awaited
  const expect = (v: View) => {
    expectAir(v)
    kept?.expect(v.x, v.y, v.z)
    const lacks = joined?.expect(v.x, eyeLevel(v), v.z)
    if (!joined?.store() || !library) return
    if (lacks) library.rush()
    const mine = (going = awaited = { view: { ...v }, since: performance.now() })
    // Where a list tells what the view there needs, that comes on the way. It is kept meanwhile, as
    // nothing on the way needs it. Some places have a file with the shapes too, in one go.
    const file = nearest(knownPlaces, v)?.[5]
    const known = file ? library.goTo(file) : Promise.resolve(undefined)
    known
      .then(async (known) => (known?.drawn ? known : { steps: await stepsAt(knownPlaces, v) }))
      .then(({ steps = new Map(), ...known }: Partial<Known>) => {
        if (going !== mine) return
        // Who has been there for a while asks for what is needed there, and may turn away.
        void joined.bring({ steps, ...known }, awaited === mine)
        if (!awaited || awaited.there) joined.store()?.arrive()
      })
      .catch(() => {})
  }
  /** Once the eye has been there for a second it asks for itself. Some never arrive. */
  function reached(v: View) {
    if (!awaited) return
    const { view, since } = awaited
    const now = performance.now()
    if (Math.hypot(v.x - view.x, v.y - view.y, v.z - view.z) < 2 && !awaited.there) {
      awaited.there = now
      joined?.store()?.arrive()
    }
    if (now - (awaited.there ?? now) < 1000 && now - since < 10_000) return
    awaited = undefined
    joined?.store()?.keepNone()
  }
  // Goes on while no picture is drawn, as in the archive or beside a photograph at rest.
  let fetching = 0
  /**
   * Fetch what a photograph needs that may be opened next, and the light of `others` too. A mere
   * guess waits until all is there of the place where somebody is.
   */
  async function foresee(next: Match, others: Match[] = [], guess = false) {
    expectLight([next, ...others].map((m) => m.id))
    if (!library) return
    const mine = ++fetching
    if (guess) {
      const here = going
      const on = () => mine === fetching && here === going
      await library.free()
      // What has come goes to the card first.
      for (let n = 0; n < 180 && on() && joined?.store()?.waits(); n++)
        await new Promise((done) => setTimeout(done, 16))
      if (!on()) return
    }
    const { x, y, z, yaw, pitch } = next
    expect({ x, y, z, yaw, pitch })
    for (let n = 0; n < 120 && mine === fetching && shown; n++) {
      joined?.fetchAhead()
      await Promise.all([over?.idle(), new Promise((done) => setTimeout(done, 16))])
    }
  }
  /** Whether the picture of a photograph drawn last has all there is room for. */
  const finished = () =>
    shown &&
    stills >= (library ? answers : 0) &&
    !rough() &&
    !(mirrorsWait || unsharp || poolsLeft) &&
    (!kept || kept.sharpest())
  /** Whether nothing in view and no shadow still waits for finer shapes. */
  const resting = () => !siteWaits && !rough()
  /** Whether nobody would see that anything in view is missing. */
  const clear = () => !!joined?.told() && !plain()
  /**
   * Whether all that is missing in view has been asked for. It may still be on its way, and what
   * is there by then is good enough to be seen (`plain`).
   */
  const calm = () => !siteWaits && !!joined?.told() && !joined.told()!.missed
  /**
   * Finishes the large shadow map where it falls into the photograph drawn last, without drawing
   * that again. In software each square takes ten seconds and more, and the fair has 64.
   */
  async function shades() {
    // One whose light is stored does without.
    if (shadowsOf !== previousLight) return
    const view = new T.Frustum().setFromProjectionMatrix(projection)
    const sunward = sun.position.clone().sub(sun.target.position).normalize()
    for (const { i, middle } of shadeInView(site.uniforms, sunward, view, camera.position))
      for (let n = 0; n < 400 && !site.squares()[i].done; n++) {
        stepSite(renderer, scene, middle, joined?.partOf, true)
        joined?.store()?.load(64e6)
        await Promise.all([over?.idle(), new Promise((done) => setTimeout(done, 8))])
      }
    shaded = true
  }
  /** Makes the large shadow map whole and hands it over, a square after the other. */
  async function shade(keep: (i: number, depths: Uint16Array) => Promise<unknown>) {
    const turn = () => Promise.all([over?.idle(), new Promise((done) => setTimeout(done))])
    // As a walker has it, and not one picture is drawn: without a graphics card the whole
    // fair takes minutes and more memory than there is.
    camera.position.set(0, 1.7, 0)
    camera.updateMatrixWorld()
    selectEyeDetail(camera, false)
    selectAerialDetail(1.7)
    sun.position.copy(sun.target.position).addScaledVector(walkLight.sun, 270)
    joined?.travel()
    drawSite(renderer, true)
    const read = depthReader(renderer, site.squares()[0].size)
    joined?.onlyParts()
    const kept = new Set<number>()
    // What nobody asks for again within some frames is no longer sent for, and only a part that is
    // drawn asks. So once nothing is on its way there is nothing left to wait for.
    const partOf =
      joined &&
      ((camera: T.Camera) => {
        const state = joined.partOf(camera)
        return state && { ...state, came: state.came || !joined.store()?.waits() }
      })
    for (let more = true; more;) {
      more = stepSite(renderer, scene, undefined, partOf, true)
      // Each load waits in the memory of the browser until the card has taken it.
      joined?.store()?.load(64e6)
      await turn()
      for (const [i, square] of site.squares().entries())
        if (square.done && !kept.has(i)) {
          kept.add(i)
          await keep(i, await read(site.map, square))
        }
    }
  }
  return Object.assign(drawn, {
    settled: () => refined,
    kept,
    expect,
    foresee,
    /** Whether somebody holds a key to go on. */
    push: (on: boolean) => void (pushes = on),
    /** Whether the photograph's view drawn last is ready to be seen. */
    shown: () => shown,
    finished,
    /** Whether nothing in the picture drawn last will get finer. */
    sharp: () => shown && !rough() && !joined?.told()?.missed && (!kept || kept.sharpest()),
    resting,
    clear,
    calm,
    shades,
    shade,
    traced: soft,
    /** Once the card has done all it was asked for so far. */
    idle: () => over?.idle(),
  })
}
