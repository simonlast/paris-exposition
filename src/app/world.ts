import '../geometry/measures.ts'
import { leaveCloth, loadCloth } from '../kit/flags/cloth.ts'
import { drawingAlike } from '../renderer/alike.ts'
import { eyeCover } from '../renderer/cover.ts'
import { eyeOccluders, renderStatic, type Turn } from '../renderer/staticBatches.ts'
import { loadWalkLighting, type InstallLighting } from '../light/walkLighting'
import { lightingAfter } from '../light/laterLighting'
import { beginIron } from '../loading/ironTask'
import { beginBeforehand } from '../loading/beforehand/index.ts'
import { expectShapes } from '../loading/workshop/arrivals.ts'
import { openWorkshop } from '../loading/workshop/index.ts'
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
import { airWalk, expectAir, loadAir, softTone } from '../light/air.ts'
import { crownLight, loadCrownLight } from '../light/crowns'
import { loadFloor } from '../renderer/floor'
import bounceParts from 'virtual:bounce'
import crownParts from 'virtual:crowns'
import treesURL, { whole as wholeTrees } from 'virtual:trees'
import { withEarly } from '../loading/early'
import { loadShelter } from '../renderer/shelter'
import { foliageTexture, grownTrees, standing } from '../plants/foliage'
import { underBridge } from '../places/bridge/bridgeIron'
import { sunOnly } from '../renderer/cast'
import { fairBand, hazySun, housed, prepareCasterPrograms, streetShadows } from '../renderer/shadow'
import { closeGround } from '../ground/ground'
import * as T from 'three'
import { shopWindows, windowMirrors } from '../renderer/glass.ts'
import { joinSeeThrough } from '../renderer/seeThrough.ts'
import { glimpse } from '../renderer/glimpse'
import { poolPictures } from '../renderer/around.ts'
import { poolsFrom } from '../renderer/poolFiles.ts'
import { waterUniforms } from '../renderer/water.ts'
import { fairJets, runningWater } from '../renderer/jets.ts'
import { allPainted } from '../renderer/painted.ts'
import { riverSurface } from '../renderer/river'
import {
  riverFrom,
  riverInView,
  reflectCamera,
  riverBehindBank,
  riverBehindDeck,
  riverFarFromDeck,
  riverMirrorAhead,
  riverMirrorLasts,
  riseToRiver,
  waterPart,
} from '../renderer/riverCamera'
import { airLight } from '../renderer/air'
import { calm as calmFair } from '../renderer/calm.ts'
import { isLeap, lastPicture } from './lastPicture.ts'
import { overScene } from './overScene.ts'
import { drawnAt, ratioFor, paceOf, restOf } from '../renderer/dots.ts'
import { sendBy } from '../renderer/pictures.ts'
import { finishReady, prepareLate, prepareSurfaces, sendAhead } from '../renderer/prepare.ts'
import { skyDome } from '../renderer/sky'
import { tracedLight } from '../light/truth.ts'
import { parisLight } from '../light/parisLight'
import { dialled, plainDials, type Dials } from '../light/dials.ts'
import type { FinishLook } from '../renderer/finish/look.ts'
import { arrive } from '../loading/arrive.ts'
import { entrance } from './flight.ts'
import { edgeOf, movedOn, widen } from './moved.ts'
import { nearFrom } from './near.ts'
import { daylight } from '../light/daylight'
import { probe } from '../renderer/profiling'
import shelterURL from '../baked/shelter.bin?url'
import transferURL from '../light/delza-daylight.bin?url'
import { shopLighting } from '../places/bridge/shops/shopLighting'
import { shopField } from '../places/bridge/shops/shopField'
import { joinInTurns } from '../renderer/joined'
import { keepLooks } from '../renderer/looks.ts'
import pieces, {
  shapes as lean,
  shade as shadeFiles,
  roughShade,
  first as firstView,
  outlines as outlineFile,
  pictures as firstPictures,
  covered,
  half,
  places as knownPlaces,
  later as laterShaders,
  shaders,
} from 'virtual:library'
import { freely } from '../marquetry/allowance.ts'
import { depthReader } from '../marquetry/depthPictures'
import { markOf, openLibrary } from '../marquetry/library'
import { readingApart } from '../marquetry/reading'
import type { Ready } from '../marquetry/ready'
import { cutters, type Cutter, type Job } from '../marquetry/shape'
import { again, unzip } from '../loading/arrive.ts'
import { unzipBeside } from '../loading/beside.ts'
import { farFrom, litAround } from '../light/around.ts'
import lightGrid from '../baked/bounceGrid.json' with { type: 'json' }
import pools from '../baked/pools.json' with { type: 'json' }
import streets from '../baked/streets.json' with { type: 'json' }
import { clearUp, owned, search } from '../marquetry/handed.ts'
import { keepPictures } from '../renderer/keep'
import { lateShapes, type Late } from '../renderer/late'
import type { Card } from '../marquetry/gl'
import { keepBlocks } from '../renderer/keptBlocks'
import { packAway } from '../renderer/packAway'
import { bringMore, expectPictures, openSmall } from '../renderer/pictures'
import { contactPass, heldSky } from '../renderer/contact'
import { comers } from '../renderer/steady'
import { walkAir, walkBlue, walkSun } from '../light/look.ts'
import type { Match } from '../archive/matches'
import { streetMaterials } from '../kit/streetMaterials'
import { closeCity, reflectedCity } from '../kit/kit'
import { skyline } from '../places/city/index'
import { byWebGPU, core, cutting } from '../renderer/cutting'
import { aside } from './aside.ts'
import { cardThere } from '../marquetry/support.ts'
import { sunCircle } from '../renderer/sunCircle'
import { shadeFromFiles, shadeNear } from '../renderer/farShade'
import { shadeAround, shadeInView } from '../renderer/shadeInView'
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
  // In the calm fair the door waits for all ways of drawing (`ways` in calm.ts).
  if (calmFair?.ways && kept?.ahead) kept.ahead.door = undefined
  await cardThere()
  const small = calmFair?.small !== 0
  return openWebGPU(canvas, { show: !probe?.unseen, kept, small, worthCorners: probe?.worthCorners })
}

// What is first needed farther on in the fair, or only by photographs. They would wait for up to a
// hundred programs, made one after the other while the page stands still. So the card makes them
// once the visitor walks, a few at a time. `waits` tells whether somebody waits for a photograph, `moves`
// whether they are on their way.
async function prepareLater(
  over: Awaited<ReturnType<typeof openCard>>,
  waits: () => boolean,
  moves: () => boolean,
  most = 4,
) {
  if (!laterShaders) return
  const { readBeside } = await import('../marquetry/keptBeside.ts')
  const ways = await again(() => readBeside(laterShaders, over.shaders))
  if (!ways) return
  const { ways: all, layouts, door = all.length } = ways
  const make = (some: typeof all) =>
    over.makes.ahead({ layouts, ways: some }, (name) => over.shaders.get(name), most)
  if (calmFair?.ways) return make(all)
  await make(all.slice(0, door))
  // Those only save time, so nobody waits for them. Made while somebody walks they held pictures up for
  // 150 ms, time and again in the first ten seconds.
  void aside(all.slice(door), 4, make, () => waits() || moves()).catch((e) => console.warn(e))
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

/**
 * The bytes that pictures of statues, walls and paintings may take on the card. The views at the
 * entrance and on the avenue need 750 MB each, and with less than both together whoever comes back
 * has them unpacked and sent anew. A computer with 8 GB of memory or less, or one that doesn't say,
 * keeps only what it needs where it is.
 */
function roomForPictures() {
  if (calmFair) return calmFair.pictures
  const { deviceMemory = 8 } = navigator as { deviceMemory?: number }
  return deviceMemory > 8 ? 1.5e9 : undefined
}

export async function world(
  canvas: HTMLCanvasElement,
  markers?: (camera: T.PerspectiveCamera) => void,
  loadLighting: () => Promise<InstallLighting> = loadWalkLighting,
  // Where the visitor starts. Without it, every shader is ready before the first view.
  opening?: View,
  // Someone who looks at a photograph or at pictures meanwhile: which way, whether they want to go, and whether the
  // pictures have held them back before.
  meanwhile?: { view: () => View; goes: () => boolean; held?: () => boolean },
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
  // Creating the renderer blocks this thread. Give the workers a head start.
  const iron = beginIron()
  beginBeforehand()
  // The sharpest that the first view can be, whatever the screen.
  const sharpest = (canvas.clientHeight * Math.min(devicePixelRatio, 1.5)) / 2 / Math.tan(27.5 * rad)
  // Pieces are cut from whole shapes, so it needs them all.
  const leanly = !!core && !!lean.length && !probe?.full
  const workshop = openWorkshop(undefined, leanly ? { files: lean } : {})
  if (leanly) expectShapes(workshop.unpacked)
  // What the view from the entrance needs is known, and comes first.
  const fromTheGate =
    !!opening && (['x', 'y', 'z', 'yaw', 'pitch'] as const).every((k) => opening[k] === entrance[k])
  if (opening) {
    openSmall(smallPictures.url, smallPictures.places, smallPictures.more, fromTheGate)
  }
  // Building can't begin without what is in `begins`. Beside it comes only what is small or takes
  // long to prepare. The trees are large, and what is needed later comes behind them. They wait for
  // all but the finishes, whose many small files leave most of the line free for seconds.
  let begun = () => {}
  const building = new Promise<void>((done) => (begun = done))
  const { plan, houses } = loadCity()
  void there('houses', houses)
  const surfaces = there('finishes', streetMaterials())
  const few = Promise.all([
    there('gilding', loadGilding()),
    there('forms', loadForms()),
    there('floor', loadFloor()),
    there('city plan', plan),
    // Without it the walk has live light.
    loadAir(opening).catch((error) => console.warn('No soft light', error)),
  ])
  const begins = Promise.all([surfaces, few])
  begins.then(begun, begun)
  // The head of the page asks for them too, and mostly they are here by then. What comes behind them needs
  // only the line, and doesn't wait until they are read.
  let brought = () => {}
  const behindTrees = new Promise<void>((done) => (brought = done))
  const growing = few.then(() =>
    there(
      'trees',
      withEarly(treesURL, (url) => {
        if (url !== treesURL) brought()
        return grownTrees(url, wholeTrees)
      }),
    ),
  )
  growing.then(brought, brought)
  const fair = Promise.all([
    again(() => new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL)),
    loadReliefs(),
    again(loadCloth),
  ])
  void there('reliefs and cloth', fair)
  const ground = begins.then(([finishes]) => there('ground', finishes.groundMaps.bring()))
  const carved = there('statues', loadSculpture(opening, lightStatues))
  const behind = <R>(get: () => Promise<R>) => behindTrees.then(() => get())
  // Shapes that were cut when the site was built. Whatever is missing there is cut here.
  const opened = behind(async () => {
    if (!core || !pieces.length) return
    const first = unzipBeside(pieces[0])
    // Some places have a file with all that is drawn there.
    const place = fromTheGate ? firstView : opening && nearest(knownPlaces, opening)?.[5]
    const apart = readingApart(pieces, first, byWebGPU && !probe?.lists, !!calmFair)
    // Whoever comes back to where they stood last has a list of their own. The site has some for
    // where others often come.
    const go = async (place: string): Promise<Known> => {
      // Behind most of what the page can't begin without, but beside the heads of all shapes: one file
      // alone comes at half the speed of the line while the page is busy.
      if (fromTheGate) await Promise.all([fair, volumes])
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
    const { all, late, room } = await apart.opened
    // What neither shows from the gate nor stands near it comes once the first view is there. Whoever
    // begins elsewhere, or draws without the card's lists, needs all of it now.
    const bringRest = () => again(() => unzipBeside(half)).then(apart.fill)
    const waits = late.length > 0 && fromTheGate && byWebGPU && !probe?.lists
    const start = late.length && !waits ? await bringRest() : all
    const library = await openLibrary((i) => (i ? unzip(pieces[i]) : Promise.resolve(start)), {
      ...{ reads: apart.reads, late: waits ? late : [] },
    })
    return {
      ...library,
      later: waits ? { room, bring: () => bringRest().then(library.refill) } : undefined,
      known: expected ?? apart.known,
      came: Promise.resolve(expected).then(apart.complete),
      whole: Promise.resolve(expected).then(apart.free),
      ahead: apart.ahead,
      near: apart.near,
      goTo: apart.goTo,
      rest: apart.rest,
      rush: apart.rush,
      pause: apart.pause,
      leave: apart.leave,
      outlines: apart.outlines,
      allOutlines: apart.allOutlines,
      alone: apart.alone,
      looks: apart.looks,
      free: apart.free,
    }
  })
  // Anywhere else a room may be in view whose light comes last at the gate, so it comes with the rest.
  const [lightNear, ...lightFar] = bounceParts
  const loadLight = async () => {
    const near = loadBounce(lightNear)
    if (fromTheGate) return near
    const [nx, ny, slices] = lightGrid.counts
    const layer = 3 * nx * ny * 4
    const far = lightFar.map(({ url, runs }) => unzipBeside(url, { nx, ny, slices, runs }))
    const [map, ...texels] = await Promise.all([near, ...far])
    for (const [i, { runs }] of lightFar.entries()) {
      let at = 0
      for (const [from, to] of runs)
        map.image.data!.set(texels[i].subarray(at, (at += (to - from) * layer)), from * layer)
    }
    return map
  }
  const volumes = behind(() => Promise.all([loadShelter(shelterURL), loadLight()]))
  // It comes after the shapes of the first picture, and until it is there the leaves have live light. The
  // door waits for that of all trees in view, so at the gate it goes before the last touch of the shapes.
  // Trees behind the visitor and far to the sides get theirs once the door is open, while the pictures of
  // the way in fade.
  let leavesDark = true
  let entered = () => {}
  const inside = new Promise<void>((done) => (entered = done))
  const leavesLit = opened
    .then((all) => all?.came)
    .then(() => loadCrownLight(crownParts, fromTheGate ? inside : undefined))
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
  // The shade of the whole fair, asked for early: the first pictures need it, and the line is half empty now.
  const madeShade = core && shadeFiles.length ? shadeFromFiles(shadeFiles, roughShade) : undefined
  probe?.begin('renderer')
  const reverse = import.meta.env.DEV && new URLSearchParams(location.search).has('reverseLight')
  const over = byWebGPU ? await openCard(canvas) : undefined
  if (probe) probe.over = over
  // Made while somebody rises they held single pictures up for a tenth of a second.
  const allWays =
    over && calmFair?.ways
      ? prepareLater(
          over,
          () => false,
          () => false,
          8,
        ).catch((e) => console.warn(e))
      : undefined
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
  const green = building.then(() => foliageTexture(growing))
  green.catch(() => {})
  // The two shops with a light of their own stand far from the gate.
  const later = fromTheGate && loadLighting === loadWalkLighting
  const lighting = reverse
    ? undefined
    : there('lighting', later ? Promise.resolve(lightingAfter(inside)) : behind(loadLighting))
  lighting?.catch(() => {})
  const [finishes, [gilding]] = await begins
  probe?.end()
  probe?.begin('setup')
  const contact = contactPass()
  if (probe) renderer.info.autoReset = false
  const gl = renderer.getContext() as WebGL2RenderingContext
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.12, 20000)
  const air = airLight()
  const walkLight = parisLight()
  const walkScale = new T.Vector4(1, 1, 0, 1),
    plainScale = new T.Vector4(1, 1, 0, 1)
  // The colour that the bounced light was baked with.
  const bakedSun = new T.Color(0xffefd9)
  const { water, pictures: riverPictures, upstream } = riverSurface(scene, air)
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
  sun.shadow.camera.layers.enable(underBridge)
  scene.add(sun, sun.target)
  probe?.end()
  // The bridge needs nothing from the workshop. What the pavilions need comes meanwhile.
  const built = await inTurns(promenade(scene, finishes, gilding, iron.layers, iron.lamps))
  const { landing, capitalMeshes } = built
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
  scene.add(...fairJets())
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
  scene.updateMatrixWorld(true)
  joinSeeThrough(scene)
  scene.matrixWorldAutoUpdate = false
  await turn()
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
    madeShade && { sun: parisLight().sun.clone().normalize(), tile: madeShade.tile },
  )
  // The squares close by, which the door waits for in full, come meanwhile too. For that the map has to know
  // how it lies. The first picture lays it out anew.
  if (madeShade && opening) {
    sun.position.copy(sun.target.position).addScaledVector(walkLight.sun, 270)
    drawSite(renderer, true)
    const eye = new T.Vector3(opening.x, eyeLevel(opening), opening.z)
    madeShade.expect(shadeAround(site.uniforms, eye, 48))
  }
  // The shadows that are drawn once, and those of them that are to be drawn again.
  const keptMaps = [detailSun, passageSun].map(({ update, camera, centre }) => ({
    draw: () => update(renderer, scene, sun, true),
    /** Whether shapes that it lacked have come, and it is near enough for anybody to see that. */
    late: (eye: T.Vector3, far: boolean) =>
      (far || centre.distanceTo(eye) < 120) && !!joined?.mapLate(camera),
  }))
  const keptShadows = keptMaps.map(({ draw }) => draw)
  const stale: (() => void)[] = []
  let siteWaits = false,
    shadeComes = false
  // Whether anybody sees what is drawn. A photograph's view waits until it is complete.
  let shown = true
  // Who may not ask for shapes just now, see `hush`.
  let hushed: string[] = []
  /** Ends at once if nobody waits for a photograph, and otherwise when it shows, after 12 s at the most. */
  const photographShown = async () => {
    for (let n = 0; n < 120 && !shown; n++) await new Promise((done) => setTimeout(done, 100))
  }
  // Set once the large shadow map has all that a photograph shows of it.
  let shaded = false
  // From here on the parts are drawn together. They keep their own switches.
  eyeCover(scene, camera)
  // Still pictures are drawn at once, so there every picture stays whole.
  const kept = opening && keepPictures(renderer, roomForPictures(), !!calmFair)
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
  // line gives a share to whatever is on it. So at the gate the first part waits as well, until all
  // that is in view and that the door waits for has come.
  // Nor does it come beside a photograph that somebody waits for.
  const mayOutline = fromTheGate
    ? Promise.all([library?.whole, leavesLit]).then(() => photographShown())
    : undefined
  // Who walks on from the gate gets near what only had to be tiny from there.
  void mayOutline?.then(bringMore)
  const outlining =
    library && opening && outlineFile && !thrifty
      ? Promise.resolve(mayOutline).then(() => library.outlines(outlineFile))
      : undefined
  const find =
    probe?.find ??
    (library && ((job: Job) => (job.where ? library.at(job.where) : library.find(markOf(job)))))
  // Ends when every shape is cut. The pieces then come in one set a frame.
  let refined = Promise.resolve()
  // Ends when shapes that don't show from the gate are there as well.
  let filledIn = Promise.resolve(),
    gaps = !!library?.later
  // Ends when the file of the first view is on the card.
  let filed: Promise<unknown> | undefined
  keepLooks(scene)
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
      refined = joined.refine(cut, first, library?.later?.room).finally(() => workers?.end())
      if (first) await refined
      const store = joined.store()
      if (library && opening && store) store.mends = false
      // While shaders are made, the shapes of the first view go to the card.
      const brought = library?.known.then(joined.bring)
      void brought?.then(() => probe?.mark?.('shapes of the first view'))
      if (fromTheGate && firstView) filed = brought
      if (library?.later)
        filledIn = Promise.resolve(brought)
          .then(library.later.bring)
          .then(joined.fillIn)
          .then(() => {
            gaps = false
            stale.push(...keptShadows)
            probe?.mark?.('shapes out of sight there')
          })
          .catch((error) => console.warn('What is out of sight from the gate did not come', error))
    }
  }
  // Until thin things leave no echo behind when one walks past them, what comes late comes at once.
  if (probe?.dissolves) comers.ask = (eye, time) => joined?.arriving(eye, time, shadeComes)
  await turn()
  // By now every finish has been looked at.
  const sharp =
    opening &&
    kept?.open(
      new T.Vector3(opening.x, eyeLevel(opening), opening.z),
      sharpest,
      new T.Vector3(0, 0, -1).applyEuler(new T.Euler(opening.pitch * rad, -opening.yaw * rad, 0, 'YXZ')),
      new Set(fromTheGate ? covered : []),
    )
  probe?.end()
  // A turn can expose a shop or tree material that was outside the initial
  // frustum. Compile all variants while loading, with the same linear output
  // and lights as the scene pass. The canvas has a different colour space.
  probe?.begin('shader preparation')
  renderer.setRenderTarget(riverPictures[0].target)
  const restoreLight = install?.(renderer, finishes.probes)
  restoreLight?.()
  const ready = Promise.all([
    prepareSurfaces(renderer, scene, camera, opening),
    prepareCasterPrograms(renderer, scene, camera),
    // What the card has not made by now it would make again, one after the other.
    over?.prepared,
    allWays,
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
  await Promise.all([ground, allPainted()])
  if (sharp) void sharp.then(() => probe?.mark?.('sharp pictures there'))
  // Without its file the first picture would ask for all that it lacks, piece by piece, and take the
  // line from that very file.
  // Its first part has a complete picture, a few times rougher. For whoever is held back that is enough, as
  // it is after a leap: the rest comes as they walk.
  let stands = false,
    filled = false
  if (fromTheGate && firstView)
    void library?.known.then(async ({ drawn }) => {
      await library.came
      stands = !!drawn
    })
  const goesIn = () => !!meanwhile?.held?.() && stands && !joined?.store()?.begins()
  const full = unlessGone(Promise.all([sharp, filed])).then(() => void (filled = true))
  while (!filled && !goesIn()) await Promise.race([full, new Promise((done) => setTimeout(done, 50))])
  // The first garden reflection sees the shops even from a blank plaza.
  // Transfer their display maps while the driver compiles the shaders.
  for (const map of [finishes.paintedGlass.map, finishes.marble.map, finishes.satin, leaves.plants.bark])
    if (map) renderer.initTexture(map)
  // The card gets all shapes together, so the first view asks for every picture there is.
  probe?.begin('pictures to the card', gl)
  if (over && joined) await sendAhead(renderer, scene)
  probe?.mark?.('first pictures sent')
  let [prepareRest]: [((made?: () => void) => Promise<void>) | undefined, ...unknown[]] = await ready
  probe?.mark?.('programs ready')
  // compileAsync waits for linking. The first uniform lookup also checks
  // the driver logs and resolves locations. Finish that work before the
  // user turns towards a material outside the initial camera frustum.
  finishReady(renderer)
  if (over && joined) await sendAhead(renderer, scene)
  probe?.end()
  // Every picture is on the card. From now on they shrink there.
  const packing =
    opening && over && !probe?.spread
      ? packAway(over.pack, over.idle, undefined, calmFair?.unpacked, calmFair?.rests)
      : undefined
  renderer.setRenderTarget(null)
  // What the first view does without. While somebody waits for a photograph only what is close enough
  // to show in it is fetched. The photograph waits for that, and nobody sees it take its place.
  const unfetched = new Set<Late>(),
    unplaced = new Set<Late>()
  const closeBy = ({ balls, reach }: Late) =>
    balls.some((ball) => ball.distanceToPoint(camera.position) / camera.zoom <= reach)
  // Whether the first view has all that it waits for, so that the others may come too.
  let allLate = false
  const late = lateShapes(camera, 4, async () => {
    await library?.free()
    // Until a photograph's first picture is drawn the camera still stands where it was.
    const wanted = () => (shown && allLate) || (!!stills && [...unfetched].some(closeBy))
    while (!wanted()) await new Promise((done) => setTimeout(done, 100))
  })
  const inTurn = (list: Late[]) => {
    for (const ready of new Set(list.map(({ ready }) => ready))) {
      const all = list.filter((one) => one.ready === ready)
      const mine = async () => {
        for (const one of all) unfetched.delete(one)
        try {
          return await ready()
        } catch (error) {
          for (const one of all) unplaced.delete(one)
          throw error
        }
      }
      for (const one of all) {
        const { show, patience } = one
        unfetched.add(one)
        unplaced.add(one)
        // Whoever stands and looks sees the change in any case, so it comes at once and not two seconds later.
        Object.defineProperty(one, 'patience', {
          get: () => (shown && patience === undefined ? undefined : 0),
        })
        one.show = () => {
          unplaced.delete(one)
          show()
        }
        one.ready = mine
      }
    }
    return list
  }
  const inSight = new T.Frustum()
  /** Whether something in the photograph is still the light shape that stands in for it. */
  const placing = () => {
    if (!unplaced.size) return false
    inSight.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    return [...unplaced].some(
      (one) => closeBy(one) && one.balls.some((ball) => inSight.intersectsSphere(ball)),
    )
  }
  // Whether shadows still lack what came late.
  let complete = false
  const prepare = (mesh: T.Mesh) => prepareLate(renderer, scene, camera, riverPictures[0].target, mesh)
  let statuesSet: Promise<void> | undefined
  // A photograph opened right behind the door asks for its own before the others may come.
  const setStatues = () =>
    (statuesSet ??= (async () => {
      late.add(...inTurn(lateStatues(statues, renderer, prepare, kept || undefined)))
      await late.start()
    })())
  let sendRest =
    opening &&
    (async () => {
      allLate = true
      await setStatues()
      complete = true
      window.dispatchEvent(new Event('picture'))
    })
  probe?.end()
  let mirrorTime = -Infinity
  const riverLasts = riverMirrorLasts()
  const riverAhead = riverMirrorAhead()
  // Whether the river's mirror was ever drawn.
  let riverMet = false
  // How much of the river's next mirror is drawn.
  let nextMirror: Turn | undefined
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
  // Whether its shaders are. Pictures follow one a frame, two hundred of them for whoever comes back and
  // has all shapes at once. A pool doesn't wait for those with its true mirror, or it shows stripes for 8 s.
  let making = arriving
  // Whether the card still makes what only photographs need. To draw one now would hold the page
  // for as long as that takes, so it waits, and the page stays alive.
  let unprepared = !!(over && opening)
  // While somebody waits for a photograph nothing else moves on the page, so more go at a time.
  let hurried: Promise<void> | undefined
  let behindDoor = !!opening && !!library
  // Whether that door is still shut, and whether something in view has no shade from far away yet.
  let doorShut = behindDoor,
    farShadeLacks = false
  // The crisp shadows around the visitor.
  const circle = sunCircle()
  // Whether the picture of another place stands before the scene (`stays`).
  let stillLast = () => false
  // The eye's turn on the line (`alone`), and whether the crisp shadows come before the door opens.
  let eyesTurn = 0,
    crispBefore = false
  let circleShut = false,
    freshSince: number | undefined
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
   * Whoever has just jumped or opened a photograph has the line for themselves until they see all
   * of it, for 10 s at most.
   * Ends at once for everybody else.
   */
  const seesAll = async () => {
    const begun = performance.now()
    // Whoever went in before the file of the place was whole sees that sharpen first.
    await Promise.race([library?.whole, new Promise((done) => setTimeout(done, 10_000))])
    while ((awaited || joined?.landing() || !shown) && performance.now() - begun < 10_000)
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
    const came = () => {
      complete = true
      window.dispatchEvent(new Event('picture'))
    }
    // Each takes time from the pictures of whoever moves, and nothing from whoever looks at one that is whole.
    // Even one that shows comes alone then: four at a time held up seven pictures of the first walk. The first
    // steps have all of them for themselves.
    const from = performance.now() + 500
    await over?.makes.behind(
      came,
      calmFair ? () => (performance.now() < from ? 0 : moves() ? 1 : 4) : undefined,
    )
  })
  // Whether the last frame went without a mirror for the river.
  let unmirrored = false
  // Whether a pool near the eye still waits for its picture.
  let poolsLeft = true
  // In how many goes mirrors are drawn for one picture, as long as something is left to do for them.
  let goes = 1
  /** What asks whether something may come in this picture. All but `pictures` draw a part of the fair. */
  const laterOf = (name: string, draws = true) => joined?.allowance.of(name, draws) ?? freely
  const stepPools = (light: string, hidden: (box: T.Box3) => boolean, further = false) => {
    return aroundPools.step({
      further,
      renderer,
      scene,
      eye: camera,
      frustum,
      light,
      busy: making,
      landing: joined?.landing(),
      hidden,
      allowance: laterOf('pools'),
    })
  }
  if (probe) {
    probe.mirrors = {
      pools: aroundPools.pools,
      windows: reflectWindows.spots,
      renderer,
      takeWindow(half) {
        water.material.uniforms.indirect.value = true
        const picture = reflectWindows.take(renderer, half)
        water.material.uniforms.indirect.value = false
        return picture
      },
      async takePool(pool, rest) {
        water.material.uniforms.indirect.value = true
        const picture = await aroundPools.take({ renderer, scene }, pool, rest)
        water.material.uniforms.indirect.value = false
        return picture
      },
    }
  }
  const riverGlimpse = glimpse(renderer, [water, ...(water.children as T.Mesh[])])
  let previousHeight = 0
  // When the view last changed.
  let movedAt = 0
  const moves = () => performance.now() - movedAt < 500
  // While the pictures of the way in still fade before it, nobody sees what the scene lacks behind them.
  let shows: (() => void) | undefined
  // Pictures of what was made after the first look stay small as long, so that the line is free for shapes.
  let shapesFirst = false
  let pushes = false
  // Whether pictures are moved in between now.
  let turned = false,
    // What the last turn showed was asked for from here.
    went: View | undefined
  const eyeRests = restOf(),
    // Only a trial says how many turns of the screen a picture gets.
    // Moving pictures in between is off unless a trial asks for it (docs/rendering.md): on a card that needs
    // longer than its turns they stood still and jumped, and what water mirrors went along with its surface.
    stages = paceOf(() => !!mover && probe?.every === 0)
  // Whether the last picture was one at rest, and when it was begun.
  let rested = true,
    // Of the picture's dots, how large a share the scene was last drawn with.
    part = 1,
    before = 0
  // How the light and the air are turned away from how they were made, for whoever tunes the look, and what is
  // done to the picture after them. Nobody else has any of it.
  let dials = plainDials,
    domeLight = 1,
    finish: ReturnType<typeof import('../renderer/finish/index.ts').finishing> | undefined,
    finishOn = false,
    asks = 0
  const airTone = new T.Vector3(1, 1, 1),
    sunDrawn = new T.Vector3()
  /** Turns the look, or without one puts it back to how it is for everybody. */
  async function tune(next?: { dials: Dials; finish?: FinishLook }) {
    const mine = ++asks
    if (next?.finish && !finish) {
      const { finishing } = await again(() => import('../renderer/finish/index.ts'))
      const light = new T.Color()
      const { siteMap, siteMatrix } = site.uniforms
      finish ??= finishing({
        map: siteMap,
        matrix: siteMatrix,
        band: fairBand,
        direction: air.uniforms.solarDirection,
        light: () => light.copy(sun.color).multiplyScalar(sun.intensity / Math.PI),
      })
      // Meanwhile somebody turned on.
      if (mine !== asks) return
    }
    if (next?.finish) finish!.set(next.finish)
    if (!next?.finish) contact.finishWith()
    else if (!finishOn) contact.finishWith(finish!.finisher)
    finishOn = !!next?.finish
    const turned = next?.dials ?? plainDials
    if (JSON.stringify(turned) !== JSON.stringify(dials)) {
      dials = turned
      if (lit) lit = false
    }
    window.dispatchEvent(new Event('picture'))
  }
  // Whether the one light of the fair is set, which happens with the first picture.
  // Undefined until that happens for the first time, and false when it is to be set anew.
  let lit: boolean | undefined,
    // The clouds and the water. They stand still beside a photograph and go on from there.
    seconds = 0,
    // The photograph for whose whole frame the eye has opened. A part of it keeps that.
    metered: string | undefined

  type Crop = {
    width: number
    height: number
    x: number
    y: number
    w: number
    h: number
    nativePixels?: boolean
  }
  // A photograph, `lens`, gives nothing but its camera. All that is seen through it is the walk.
  /** Draws the river's mirror for an eye, or a part of the things in it. */
  function drawRiverMirror(
    { target, eye: reflection, part }: (typeof riverPictures)[number],
    eye: T.PerspectiveCamera,
    turn?: Turn,
  ) {
    probe?.begin('river', gl)
    if (!turn?.part) {
      // In steps, or each turn of the head would ask the card for a new picture.
      const steps = (most: number, share: number) => 64 * Math.ceil((most * share) / 64)
      // The calm fair always has as many, and no more than its pools.
      if (calmFair) target.setSize(Math.round(1.6 * calmFair.mirrors), calmFair.mirrors >> 1)
      else
        target.setSize(
          steps(Math.min(1280, canvas.width * 0.72), part.w),
          steps(Math.min(800, canvas.height * 0.72), part.h),
        )
      if (riverFarFromDeck(eye)) reflection.layers.set(skyline)
      else {
        reflection.layers.set(0)
        reflection.layers.enable(reflectedCity)
      }
    }
    const clears = renderer.autoClear
    water.visible = false
    renderer.autoClear = !turn?.part
    renderer.setRenderTarget(target)
    renderStatic(renderer, scene, reflection, turn)
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    water.visible = true
    probe?.end()
  }
  /** Sets a mirror up for an eye, with no more of its picture than the water gives back. */
  function aimRiverMirror(picture: (typeof riverPictures)[number], eye: T.PerspectiveCamera) {
    picture.part = waterPart(eye)
    return reflectCamera(eye, picture.eye, picture.part)
  }
  /** The first mirror shows, now that it is drawn. */
  function showRiverMirror(eye: T.PerspectiveCamera) {
    const [{ target, eye: reflection }] = riverPictures
    const { uniforms } = water.material
    uniforms.mirror.value = target.texture
    uniforms.reflectedDepth.value = target.depthTexture
    uniforms.mirrorFocal.value = target.height * 0.5 * reflection.projectionMatrix.elements[5]
    uniforms.project.value.multiplyMatrices(reflection.projectionMatrix, reflection.matrixWorldInverse)
    mirrorTime = seconds
    riverLasts.drawn(eye)
  }
  const card = over?.gl.getExtension('MARQUETRY_card') as Card | null | undefined
  /** How many dots the page has, and of these so many at each edge that it doesn't show (moved.ts). */
  function fits(w: number, h: number, ratio: number, edge: number, only = false) {
    const [wide, high] = [w, h].map((n) => Math.floor(n * ratio) + 2 * edge)
    if (canvas.width === wide && canvas.height === high) return true
    if (only) return false
    // It rounds down.
    renderer.setDrawingBufferSize((wide + 0.01) / ratio, (high + 0.01) / ratio, ratio)
    canvas.style.setProperty(
      'object-view-box',
      edge ? `inset(${(100 * edge) / high}% ${(100 * edge) / wide}%)` : 'none',
    )
    return false
  }
  const mover =
    card &&
    movedOn(card, (to, v, fov, edge) => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      to.near = nearFrom(v.y)
      to.far = camera.far
      to.fov = fov ?? (w < h ? 70 : 55)
      to.aspect = w / h
      widen(to, canvas, edge)
      to.updateProjectionMatrix()
      to.position.set(v.x, eyeLevel(v), v.z)
      to.rotation.set(v.pitch * rad, -v.yaw * rad, 0, 'YXZ')
      to.updateMatrixWorld()
    })
  const textureOf = (picture: T.Texture) =>
    card!.textureOf(
      (renderer.properties.get(picture) as { __webglTexture: WebGLTexture }).__webglTexture,
    )
  const draw = (
    v: View,
    time: number,
    lens?: Match,
    crop?: Crop,
    fov?: number,
    /** A walk behind a postcard keeps its horizon where the photograph has it (src/archive/postcard). */
    framed?: { rise: number; roll: number },
    // In how many turns of the screen, if it is moved in between.
    every = 1,
  ) => {
    if (lens) {
      if (crop && metered !== lens.id) draw(v, time, lens)
      v = { ...v, y: lens.eye }
    }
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
      [
        v.x,
        v.y,
        v.z,
        v.yaw,
        v.pitch,
        fov,
        lens?.id,
        crop?.x,
        crop?.y,
        crop?.w,
        w,
        h,
        framed?.rise,
        framed?.roll,
      ],
      begun,
      pushes && !lens,
    )
    // A photograph has them from the first. Nobody sees it while it is zoomed (src/archive/held.ts).
    const still = calmly || !!lens
    if (rested && !still) stages.setsOff(w, h, devicePixelRatio, begun, v)
    // Not while a place is still coming, as that takes time of its own.
    else if (!still && !lens && !joined?.landing()) stages.took(begun - before, every, begun, v)
    before = begun
    rested = still
    const stage = lens ? undefined : stages.stage()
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
          : ratioFor(w, h, devicePixelRatio, true)
    const drawn =
      still || sweep || stage === undefined
        ? 1
        : (probe?.drawn ?? drawnAt(stage, w, h, devicePixelRatio))
    part = drawn
    const edge = every > 1 ? edgeOf(w * ratio, ratio) : 0
    fits(w, h, ratio, edge)
    camera.aspect = w / h
    // Restore walking clearance on the first frame out of any distant plate.
    // Aloft nothing stands close to the eye. Depth is shared out from the near
    // plane, so move it forward or distant surfaces flicker through each other.
    camera.near = lens?.near ?? nearFrom(v.y)
    camera.fov = lens?.fov ?? fov ?? (w < h ? 70 : 55)
    const inner = widen(camera, canvas, edge)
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
      if (lens || framed) camera.projectionMatrix.elements[9] = lens ? lens.shift * 2 : framed!.rise
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(
      v.x,
      lens?.eye === undefined ? eyeLevel(v) : lens.eye + groundHeight(v.x, v.z),
      v.z,
    )
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, (lens?.roll ?? framed?.roll ?? 0) * rad, 'YXZ')
    camera.updateMatrixWorld()
    if (!shapesFirst)
      laterOf('pictures', false).run(() =>
        kept?.step(camera, canvas.height, performance.now(), !!lens && !shown),
      )
    late.step()
    const nearStreet = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
    const light = 'walk'
    const relit = !lit
    if (relit) {
      const again = lit !== undefined
      lit = true
      const light = dialled(dials)
      const lighting = parisLight()
      lighting.sun = light.towards
      lighting.strength *= light.sun[1]
      lighting.sky *= daylight.shade * light.sky
      lighting.environment *= daylight.shade * light.sky
      if (reverse) lighting.sun.z *= -1
      skyLight.intensity = lighting.sky * dials.shade
      skyLight.color.set(0xd0e4ff)
      scene.environmentIntensity = lighting.environment
      sky.align(lighting.sun, Math.max(lighting.haze, dials.clouds))
      // The bounce was traced for the walking sun. Scale it with the light that reaches the
      // ground, or the ground and the walls together.
      const share = (l: typeof lighting, y: number) => 1.35 * y * l.strength + 1.6 * l.sky
      const both = (l: typeof lighting) => (l.sun.y + 0.45 * Math.hypot(l.sun.x, l.sun.z)) / 1.6
      const gain = Math.max(
        share(lighting, lighting.sun.y) / share(walkLight, walkLight.sun.y),
        share(lighting, both(lighting)) / share(walkLight, both(walkLight)),
      )
      walkScale.set(
        daylight.shade * light.sky * dials.shade,
        gain * daylight.bounce * dials.shade,
        daylight.warm,
        1,
      )
      // In a room there is as much more or less of it as outside its windows.
      plainScale.set(light.sky, light.sun[1] * (0.5 + (0.5 * lighting.sun.y) / walkLight.sun.y), 0, 1)
      finishes.pleats.envMapRotation.copy(scene.environmentRotation)
      finishes.gold.envMapRotation.copy(scene.environmentRotation)
      sun.position.copy(sun.target.position).addScaledVector(lighting.sun, 270)
      sun.intensity = lighting.strength
      const colour = walkSun.map((v, i) => (v * light.sun[i]) / Math.max(1e-6, light.sun[1]))
      sun.color.setRGB(colour[0], colour[1], colour[2])
      // Most of the bounce began as sunlight, the rest as skylight.
      const tint = air.bounceTint.value.setRGB(
        ...((['r', 'g', 'b'] as const).map((c) => (sun.color[c] / bakedSun[c]) ** 0.75) as [
          number,
          number,
          number,
        ]),
      )
      tint.multiplyScalar(1 / (0.2126 * tint.r + 0.7152 * tint.g + 0.0722 * tint.b))
      softTone.value.set(...light.shade)
      hazySun.value = dials.soft
      airTone.set(...light.air)
      domeLight = dials.sky * light.sky
      air.uniforms.clearFor.value = dials.hazeFrom
      // At nought the page would ask for bare paint.
      air.uniforms.smoke.value = Math.max(0.002, dials.haze)
      air.uniforms.mist.value = dials.mist
      if (!sunDrawn.equals(lighting.sun)) {
        sunDrawn.copy(lighting.sun)
        const made = lighting.sun.angleTo(walkLight.sun) < 1e-4
        // The leaves know what the crowns around take of the sun only where it stood for that.
        crownLight.crownSun.value = Number(made)
        probe?.begin('sun shadow', gl)
        for (const draw of keptShadows) draw()
        // Without files for this sun the large map is drawn a square at a time, or the page would stand still.
        drawSite(renderer, again && !made && !!joined)
        madeShade?.begin()
        stale.length = 0
        probe?.end()
      }
      if (again) {
        aroundPools.renew()
        renewWindows()
        poolsLeft = true
      }
    }
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !projection.equals(previous) || previousHeight !== canvas.height
    if (moved) {
      movedAt = performance.now()
      shows?.()
    }
    // Shapes that were on their way when a shadow was drawn, or late statues and plants once
    // all are there and nobody moves. The shadows that stay are drawn again one a frame, so
    // that no frame has to wait for all.
    stale.shift()?.()
    packing?.frame(arriving || !!joined?.landing(), !moved)
    const settled = complete && !late.left() && !moved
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
      site.only([...shadeClose(), ...first.map(({ i }) => i)], doorShut ? Infinity : 1)
      if (site.fromFiles())
        farShadeLacks = !!madeShade?.fill(
          renderer,
          site.map,
          site.squares(),
          seen.map(({ i }) => i),
          doorShut ? Infinity : 1,
        )
    }
    if (!lens) seconds = time * 0.001
    if (moved || relit) frustum.setFromProjectionMatrix(projection)
    // Before any map of the sun, or that has every leaf on a page that chooses no pieces.
    advanceTrees(seconds, camera.position, frustum, inner)
    // The large map gets its shapes a part at a time, once the view has its own.
    if (!lens) shaded = false
    siteWaits = !shaded && stepSite(renderer, scene, camera.position, joined?.partOf, !rough())
    const recast = settled || (!stale.length && joined?.recast())
    shadeComes = siteWaits || !!recast
    if (settled) stale.push(...keptShadows)
    else if (!stale.length)
      for (const { late, draw } of keptMaps) if (late(camera.position, !!lens)) stale.push(draw)
    // Nobody sees a photograph's view before it is shown, so there all may come at once.
    if (!shown) for (const draw of stale.splice(0)) draw()
    const { x, y, z } = camera.position
    soft?.follow([x, y, z], !shown || (!!probe && !probe.asVisited))
    if (joined) {
      // What one sees here and now comes before all else, whatever that is.
      const turn = joined.alone()
      if (turn !== eyesTurn) {
        eyesTurn = turn
        library?.alone(!!turn)
        kept?.alone(!!turn)
        probe?.mark?.(turn ? 'the eye alone' : 'all may come')
      }
      // Only at the entrance's own door. At the grove and in Moser's garden the large map has the shade of
      // the trees otherwise than the crisp one, and the change is plain to see.
      const fresh = doorShut && !!fromTheGate && !crispBefore
      const lacks = circle.moves() && (joined.shadeLacks() || joined.shadeUntold())
      const stands = shadeStands()
      // Whoever walks has all outlines long since. Only behind the door and after a leap some are missing.
      // After a leap only what throws its shade into the picture counts, as all else comes later.
      const crude =
        joined.shadeCrude() ??
        ((fresh || circle.moves() || doorShut || joined.landing()) &&
          joined.shapeless(x, y, z, doorShut && stands))
      // Under the last picture the sun asks beside the eye, or its shade would come once that has gone.
      const covered = stillLast()
      joined.covered(covered)
      const share = circle.share(performance.now(), {
        fresh,
        ready: stands,
        lacks,
        crude,
        covered: covered || doorShut,
      })
      // The first pictures are drawn before the squares of the large map have come. What the sun asked for in
      // those went before what is in view. If they don't come it asks after all.
      if (fresh) freshSince ??= performance.now()
      const comes = fresh && !!madeShade && performance.now() - freshSince! < 2500
      // With nothing on the large map either, the sun has to ask.
      joined.shadeHeld(
        !covered && !(doorShut && crispBefore) && ((!share && !(crude && !stands)) || comes),
      )
      hush(hushed)
      crispness(share)
      if (!share !== circleShut) {
        circleShut = !share
        probe?.mark?.(circleShut ? 'crisp shadows wait' : 'crisp shadows come')
      }
      if (circle.moves()) window.dispatchEvent(new Event('picture'))
    }
    updateShadow(v, lens?.fov ?? fov)
    drawShadow(renderer, camera, recast, moved && !lens ? laterOf('shade') : undefined)
    // Shapes that were on their way when a mirror was drawn.
    const again = (mirrorsWait = !!joined?.mirrorsLate())
    // The chosen daylight belongs out of doors. A room keeps the light traced for it.
    air.indirectScale.value.lerpVectors(walkScale, plainScale, housed.value)
    sky.held.value = heldSky() * domeLight
    sky.blue.value = heldSky(walkBlue) * dials.skyBlue
    const tone = air.uniforms.skyHeld.value.copy(airTone).multiplyScalar(heldSky(walkAir))
    sky.advance(seconds)
    water.material.uniforms.clock.value = seconds
    // Now and then the water stirs. A comparison shows it at rest.
    waterUniforms.breeze.value = seconds
    const walls = eyeOccluders(scene, camera, frustum),
      cover = eyeCover(scene, camera)
    const hidden = (box: T.Box3) => cover.hidden(box) || !!walls?.hidden(box)
    // What stands round the nearest pools, for the water to mirror.
    if (!probe?.withoutMirrors && (calmFair || moved || relit || poolsLeft)) {
      probe?.begin('pools', gl)
      water.material.uniforms.indirect.value = true
      for (let n = 0; n < goes && (!n || poolsLeft); n++) poolsLeft = stepPools(light, hidden, n > 0)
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
      anew: again,
      opening: arriving,
      landing: joined?.landing(),
      hidden,
      allowance: laterOf('windows'),
    }
    const mirroring = !probe?.withoutMirrors && (moved || relit || unsharp || again)
    const mirrored = mirroring && reflectWindows.plan(mirrors)
    if (moved || relit || again) {
      previousHeight = canvas.height
      probe?.begin('street mirrors', gl)
      water.material.uniforms.indirect.value = true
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
      const reflect = (draws: boolean) => {
        unsharp = draws ? laterOf('windows').run(() => reflectWindows(mirrors)) : reflectWindows(mirrors)
        for (const pane of Object.values(finishes.bent)) {
          pane.prepare(mirrors)
          unsharp ||= pane.unfinished()
        }
      }
      reflect(mirrored)
      for (let n = 1; n < goes && unsharp && !calmFair; n++)
        reflect(reflectWindows.plan({ ...mirrors, anew: false }))
      water.material.uniforms.indirect.value = false
      probe?.end()
    }
    // The sky moves about a pixel per second in the reflection. Refresh it
    // even when the eye rests. Beside a photograph, and with reduced motion, time stands still.
    const reflects =
      riverInView(frustum) && !riverBehindBank(camera, frustum) && !riverBehindDeck(camera, true)
    const asks = !lens && !calmFair && riverGlimpse.awaited(camera)
    // Whether any of it shows is only known a few pictures later. The calm fair doesn't ask and draws it always.
    const hides = reflects && !calmFair && !lens && (asks || !riverGlimpse.likely(camera))
    if (reflects && asks) queueMicrotask(() => window.dispatchEvent(new Event('picture')))
    water.material.uniforms.indirect.value = hides
    if (!calmFair) riverAhead.follow(camera)
    const waterFrom = reflects && !hides ? riverFrom(frustum, camera.position) : 0
    const mirrorServes = () => !moved || riverLasts.serves(camera, waterFrom)
    // The calm fair's river is drawn for every picture, and for just this eye.
    const mirrorStale =
      !!calmFair || relit || again || unmirrored || Math.abs(seconds - mirrorTime) >= 0.5
    if (!reflects || hides || mirrorStale || !moved) nextMirror = undefined
    if (reflects && !hides) {
      if (!nextMirror && moved && !mirrorStale && mirrorServes()) {
        const of = riverAhead.begin(camera, waterFrom, riverLasts)
        if (of > 1 && aimRiverMirror(riverPictures[1], riverAhead.eye)) nextMirror = { part: 0, of }
      }
      if (nextMirror) {
        const next = nextMirror
        laterOf('river').run(() => drawRiverMirror(riverPictures[1], riverAhead.eye, next))
        if (++nextMirror.part === nextMirror.of) {
          nextMirror = undefined
          riverPictures.reverse()
          showRiverMirror(riverAhead.eye)
        }
      }
      if (mirrorStale || !mirrorServes()) {
        nextMirror = undefined
        if (aimRiverMirror(riverPictures[0], camera)) {
          laterOf('river').run(() => drawRiverMirror(riverPictures[0], camera))
          showRiverMirror(camera)
        }
      }
    }
    if (calmFair && reflects) riverMet = true
    // Its first picture takes the page three times as long as any other, and comes just as somebody rises.
    // So one that nobody sees is drawn behind the door.
    else if (calmFair?.ready && doorShut && !riverMet && !joined?.landing()) {
      riverMet = true
      const above = camera.clone()
      riseToRiver(above)
      if (aimRiverMirror(riverPictures[0], above)) drawRiverMirror(riverPictures[0], above)
    }
    unmirrored = hides
    if (!lens && !calmFair) riverGlimpse.watch(camera)
    // For trials, light that was traced for every dot of this view.
    const plate = tracedLight()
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
      !lens ? 'eases' : crop && metered === lens.id ? 'stays' : 'at once',
      air.uniforms.solarDirection.value,
      1 - air.uniforms.cloudCover.value,
      time,
      crop
        ? new T.Vector4(
            crop.x / crop.width,
            1 - (crop.y + crop.h) / crop.height,
            crop.w / crop.width,
            crop.h / crop.height,
          )
        : edge
          ? new T.Vector4(
              ...[canvas.width, canvas.height].map((n) => -edge / (n - 2 * edge)),
              ...[canvas.width, canvas.height].map((n) => n / (n - 2 * edge)),
            )
          : undefined,
      plate && {
        light: plate,
        held: sky.held.value,
        paint: (paint) => {
          smoke.value = -1
          paint()
        },
      },
      Math.sqrt(drawn),
      every > 1
        ? {
            parts: every,
            keep: (depth) => mover!.keep(textureOf(depth), camera, v),
          }
        : undefined,
      tone,
    )
    // What floats in the air moves on while nobody does.
    if (finish?.lives() && time) queueMicrotask(() => window.dispatchEvent(new Event('picture')))
    ;[smoke.value, mist.value] = thick
    if (!lens) metered = undefined
    else if (!crop && !rough()) metered = lens.id
    riverGlimpse.stop()
    if (every === 1) markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
    if (prepareRest)
      void prepareRest(() => {
        making = false
        probe?.mark?.('other programs ready')
      })
        .catch((e) => console.warn(e))
        .finally(() => {
          arriving = making = false
          probe?.mark?.('other pictures sent')
          renewWindows()
          if (over)
            void risen
              .then(() => behindTheDoor(over))
              .then(() => allWays ?? prepareLater(over, () => !shown, moves))
              .catch((e) => console.warn(e))
              .then(() => hurried)
              .finally(() => {
                unprepared = false
                probe?.mark?.('photographs can be drawn')
                window.dispatchEvent(new Event('picture'))
              })
          window.dispatchEvent(new Event('picture'))
        })
    prepareRest = undefined
    // Everybody's fine statues and plants are 30 MB, which would share the line with what the first
    // view still waits for.
    if (sendRest) void risen.then(() => outlined).then(sendRest)
    sendRest = undefined
  }
  /**
   * One turn of the screen in which the newest picture is moved to where the eye is by now. With `news` a new
   * one is begun if the card is free for it, and that is told. `handed` hears that the card got something.
   */
  const step = (
    v: View,
    /** That of leaves and water, which may stand still, and that of the turn. */
    time: number,
    now: number,
    fov: number | undefined,
    every: number,
    news: boolean,
    full: boolean,
    handed: (drew: boolean) => void,
  ) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = ratioFor(w, h, devicePixelRatio, true),
      edge = edgeOf(w * ratio, ratio)
    const whole = !fits(w, h, ratio, edge, true) || !turned || mover!.leaps(v)
    const draws = news && !full && (whole || mover!.free())
    if (whole && !draws) return false
    turned = true
    // Only a row of turns in which one moves tells whether the screen missed any.
    const moves = !!went && (['x', 'y', 'z', 'yaw', 'pitch'] as const).some((k) => went![k] !== v[k])
    went = { ...v }
    stages.turned(moves && !joined?.landing() ? now : undefined, full)
    const camera = mover!.turn(v, now, fov, edge, every, {
      draw: draws
        ? (v, ms) => drawn(v, time + ms, undefined, undefined, fov, undefined, every)
        : undefined,
      whole,
      full,
      handed,
    })
    markers?.(camera)
    return draws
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
  // The gate's file has first what would be off by more than three dots (`shown` in tools/makeFirst.mjs).
  // With that there a few pieces are off by two to three, and the last touch, a quarter of the file,
  // held the door for 2.7 s more. It comes while the pictures of the way in fade and just after.
  // At the gate they were 15 of 100 triangles, and at that very limit the door waited up to 0.7 s for a few
  // small ones. Before the card has told anything all count as rough, so it doesn't open unasked.
  const touched = () => fromTheGate && !!firstView && stands && filled
  // In the calm fair nothing may sharpen behind the open door. There the file has no last touch, and what else is
  // missing are mostly leaves, which the page writes in a moment. Both may hold the door for so long at the most.
  const calmly = 3000
  let passable: number | undefined
  const doorWaits = () => {
    if (!touched()) return plain(0.01)
    if (plain(0.4)) return true
    if (!calmFair) return false
    passable ??= performance.now()
    return performance.now() - passable < calmly && (plain(0.01) || !!joined?.store()?.writes())
  }
  // The card answers a few pictures later.
  const answers = 5
  // The light of rooms far from the gate comes last, with the open air far off as fine as it is
  // stored, and the door doesn't wait for it. Until that around a photograph is there it isn't shown,
  // so one that is opened asks for its own, and nothing else comes before it shows.
  const unlit = new Set(fromTheGate ? lightFar : [])
  let litFor: { x: number; z: number } | undefined
  const unlitAt = () =>
    litFor ? [...unlit].filter((part) => farFrom(part.around, litFor!) < litAround) : []
  const lightRooms = async () => {
    while (unlit.size) {
      const now = unlitAt()
      if (!now.length && !shown) await new Promise((done) => setTimeout(done, 50))
      else {
        const here = camera.position
        const next = [...unlit].sort((a, b) => farFrom(a.around, here) - farFrom(b.around, here))
        const some = now.length ? now : next.slice(0, 2)
        await Promise.all(
          some.map((part) =>
            again(() => moreBounce(renderer, bounce, part, () => !shown))
              .catch((error) => console.warn('Some rooms stay without their light', error))
              .then(() => unlit.delete(part)),
          ),
        )
        window.dispatchEvent(new Event('picture'))
      }
    }
  }
  let askForLight = (_: { x: number; z: number }) => {}
  const lightAsked = new Promise<void>(
    (done) =>
      (askForLight = (v) => {
        litFor = v
        done()
      }),
  )
  if (unlit.size) void risen.then(() => Promise.race([lightAsked, lineFree])).then(lightRooms)
  // Nobody sees the scene before the first view has its pieces, nor before what they see when
  // they turn round is there at least a little coarser.
  if (library && opening) {
    // Half a minute is enough for the last fine steps. On a slow line walls and towers may still be
    // missing then, and nobody should see them come. A file that never comes holds the door for two minutes.
    const begun = performance.now()
    // For how many pictures the leaves have had their own light.
    let leafy = 0
    const broken = () => {
      const told = joined?.told()
      return !told || told.rough > 0.02 * told.seen
    }
    const late = () => performance.now() - begun > (broken() ? (meanwhile ? 300_000 : 120_000) : 30_000)
    const wait = async (stage: string, on: (n: number) => boolean, from = () => opening) => {
      probe?.begin(stage)
      let n = 0
      for (; on(n) && !late(); n++) {
        draw(from(), performance.now())
        leafy = leavesDark ? 0 : leafy + 1
        // The card says what it lacks once it has drawn. Pictures that pile up only delay that.
        await Promise.all([over?.idle(), new Promise((done) => setTimeout(done, 8))])
      }
      probe?.end()
      probe?.mark?.(`${stage}: ${n} drawn`)
    }
    joined?.unseen(true, camera)
    shapesFirst = true
    // It lands beside what the first view needs, wherever that leaves room.
    void outlining?.then((known) => filledIn.then(() => joined?.outline(known)))
    await wait('first pictures', (n) => n < answers)
    // Much of what the opening made is done with by now. The page takes most memory in the seconds after the
    // door, so that has to be gone before, and behind the poster nobody sees the page stand still for it.
    search()
    await wait('first view', () => doorWaits() && !goesIn() && (broken() || !meanwhile?.goes()))
    // Outlines that the file didn't bring come next, one by one.
    void Promise.resolve(mayOutline).then(library.allOutlines)
    const filed = async () => {
      await outlining
      return joined?.outlines()
    }
    if (!thrifty) outlined = filed().catch((error) => console.warn('Outlines come one by one', error))
    // The shade of leaves would else come a second after the leaves.
    crispBefore = !!calmFair
    const crispSince = performance.now()
    // Whoever wants to go need not wait for what is behind them. It comes as they walk.
    const all = () =>
      !meanwhile?.goes() && !goesIn() && (doorWaits() || !(touched() || joined?.surrounded()))
    await wait('surroundings', all, meanwhile?.view)
    // While nobody looks.
    water.material.uniforms.indirect.value = true
    aroundPools.ready(renderer)
    water.material.uniforms.indirect.value = false
    // One sees at once if a tree throws the shadow of a block, or if all crowns turn from pale to
    // green. A few pictures more, so that nothing of the change is left to see.
    const since = performance.now()
    const dim = () => {
      // What the large map shows is enough until the crisp shadows are whole.
      const lacks = farShadeLacks || (!(fromTheGate && shadeStands()) && !!joined?.shadeLacks())
      const crisp = crispBefore && circle.moves() && performance.now() - crispSince < calmly
      return performance.now() - since < 6000 && (leafy < 5 || lacks || crisp)
    }
    await wait('shade', dim, meanwhile?.view)
    await probe?.door?.(() => draw(opening, performance.now()))
    doorShut = false
    entered()
    // Now mirrors, shadows out of view and all that is behind one ask at once, 5 MB on the line. That can
    // wait a moment, unless somebody moves: the door opens on even pictures (evenly.ts).
    shows = () => {
      shows = undefined
      shapesFirst = false
      joined?.unseen(false)
      void library.whole.then(library.looks)
      window.dispatchEvent(new Event('picture'))
    }
    if (meanwhile?.goes()) shows()
    else setTimeout(() => shows?.(), 400)
    // All that is wanted of the whole fair from some 130 m away lies in the first 600 MB. With that
    // on the disk of this machine, nobody who flies there waits for the line.
    // The outlines come before that.
    outlined = Promise.race([outlined, new Promise<void>((done) => setTimeout(done, 8000))]).then(
      async () => {
        await seesAll()
      },
    )
    // In the calm fair all of it goes to the card instead and stays there (`stays`).
    if (!calmFair) void outlined.then(() => library.ahead(thrifty ? 150e6 : 600e6))
  }
  // Its colours take a third of a second. Whoever jumps meanwhile goes before all that comes then.
  // The relief of the ground is a third of the picture for whoever has just come in, so it waits only for the
  // shapes in view and not for all that could still get finer, which took up to ten seconds.
  const inView = () => Promise.race([library?.whole, new Promise((done) => setTimeout(done, 3000))])
  void finishes.groundMaps
    .sharpen(() => {
      void seesAll().then(setFree)
      return inView()
    })
    .then(() => window.dispatchEvent(new Event('picture')))
    .catch((error) => console.warn('The ground stays soft', error))
    .finally(setFree)
  // Until then only the shade in view is on the line, wherever that is, and no gaps are mended.
  void outlined.then(() => {
    entered()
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
  // The statues close by come as soon as the shapes in view are there. The others wait for `sendRest`.
  if (opening) void inView().then(setStatues)
  rise()
  // What a photograph's view still waits for before it may be seen, if anything. It shows once it
  // stands and has its light, and what is only finer comes while one looks. Nothing holds it up
  // for good: each has its time.
  const lacking = () => {
    if (stills < (library ? answers : 1)) return 'first pictures'
    const told = library && joined?.told()
    const now = performance.now(),
      gone = now - since
    if (gone < 12_000) {
      if (gaps || (told && told.rough > 0.02 * told.seen)) return 'shapes'
      if (placing()) return 'statues and plants'
      if (soft?.lacks()) return 'its light'
      if (unlitAt().length) return 'light of the rooms'
    }
    if (gone < 1500 && plain()) return 'finer shapes'
    smooth ??= now
    if (now - smooth > 800) return
    // One would see a tree's shadow turn from that of a block into its own.
    if (joined?.shadeLacks() || (siteWaits && !site.fromFiles())) return 'shadows'
    if (now - smooth > 200) return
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
  // While somebody waits for a photograph only what is in it asks for shapes. The gaps that the line would
  // have without what stands around the camera are worth less than what that held up: of 150 MB that came
  // before a photograph showed, some 50 were in it.
  const besides = ['around', 'ahead', 'close', 'mirror', 'sun']
  function hush(which: string[]) {
    const deaf = joined?.store()?.deaf
    if (!deaf) return
    for (const one of hushed) if (!which.includes(one)) deaf.delete(one)
    for (const one of (hushed = which)) deaf.add(one)
  }
  // For whoever times it (tools/proof/opened.mjs).
  let waited: string | undefined
  const waitsFor = (what: string | undefined) => {
    if (what !== waited) probe?.mark?.(what ? 'photograph waits: ' + what : 'photograph shows')
    waited = what
  }
  // In the calm fair nobody sees how a place comes together after a jump.
  const stays = calmFair?.cover
    ? lastPicture(overScene(canvas, calmFair.cover), calmFair.cover)
    : undefined
  if (stays) stillLast = stays.holds
  let coveredFor: string | undefined
  const placeLacks = () => {
    if (joined?.landing()) return 'shapes'
    if (circleShut) return 'shade'
  }
  let earlier: Parameters<typeof draw> | undefined
  const drawn: typeof draw = (...now) => {
    const [v, , lens, crop] = now
    if (stays) {
      if (lens) stays.drop()
      else if (earlier && !earlier[2] && !stays.holds() && isLeap(earlier[0], v)) {
        // A picture can only be copied in the breath in which it is drawn, so the old place is drawn once more.
        draw(...earlier)
        earlier = undefined
        stays.stay()
        coveredFor = ''
        window.dispatchEvent(new Event('picture'))
        return
      }
      earlier = [{ ...v }, ...now.slice(1)] as Parameters<typeof draw>
    }
    const here = [v.x, v.y, v.z, v.yaw, v.pitch, lens?.id].join()
    reached(v)
    if (here !== last) {
      stills = 0
      since = performance.now()
      smooth = undefined
      shown = !lens
      if (shown) hush([])
      // Its light comes beside its shapes, and not only once these stand.
      if (lens) {
        askForLight(v)
        letGo(v)
        if (opening) void risen.then(setStatues)
      }
    }
    last = here
    // Another part of a photograph lacks other shapes, but it has been shown already.
    const part = crop && [crop.x, crop.y, crop.width, crop.w].join()
    if (part !== lastPart) stills = 0
    lastPart = part
    if (lens && unprepared) {
      if (over && !hurried)
        hurried = risen
          .then(() => allWays ?? prepareLater(over, () => !shown, moves, 12))
          .catch(() => {})
      waitsFor('ways to draw')
      hush(besides)
      since = performance.now()
      return
    }
    draw(...now)
    if (stays?.holds()) {
      const what = placeLacks()
      if (what !== coveredFor) probe?.mark?.(what ? 'jump waits: ' + what : 'jump shows')
      coveredFor = what
      stays.drawn(!what)
      if (what && !stays.holds()) probe?.mark?.('jump shows, time ran out: ' + what)
      window.dispatchEvent(new Event('picture'))
    }
    if (!shown) {
      joined?.store()?.load(64e6)
      const lacks = lacking()
      waitsFor(lacks)
      shown = !lacks
      // Mirrors and the shade that isn't in view come once its own shapes stand.
      hush(shown ? [] : lacks === 'first pictures' || lacks === 'shapes' ? besides : besides.slice(0, 3))
    }
    if (!library && shown) return
    // What comes with the file of the place goes to the card with the pictures, so they go on until it is in.
    // What the card then still finds missing is asked for piece by piece, so only from there on they count.
    if (!lens && joined?.store()?.arrives()) stills = 0
    if (asked || stills++ >= (siteWaits || !shown ? 3000 : 600)) return
    // The last fine steps come soon too, unless there is no room for them.
    const fine = stills >= 120 || (lens ? finished() : !joined?.told()?.missed)
    // What the large shadow map lacks far away comes from files and asks for itself.
    const waits = siteWaits && !site.fromFiles()
    // On a slow line that takes longer than so many pictures. Where there is no room they end all the same.
    const lacks = lens ? rough() : rough() || plain()
    if (stills >= answers && fine && !lacks && !waits && shown) {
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
  // Where the file of a place was last fetched for, and from how many metres on it is of no more use.
  let broughtFor: View | undefined = opening
  const farOff = 60
  /** The rest of that file would only hold up what is seen elsewhere, so whoever is there lets it go. */
  function letGo(v: View) {
    if (!broughtFor || Math.hypot(v.x - broughtFor.x, v.z - broughtFor.z) < farOff) return
    broughtFor = undefined
    library?.leave()
  }
  const turnedTo = ({ pitch, yaw }: View) =>
    new T.Quaternion().setFromEuler(new T.Euler(pitch * rad, -yaw * rad, 0, 'YXZ'))
  const expect = (v: View) => {
    expectAir(v)
    kept?.expect(v.x, v.y, v.z)
    const lacks = joined?.expect(v.x, eyeLevel(v), v.z, turnedTo(v))
    if (!joined?.store() || !library) return
    if (lacks) library.rush()
    const mine = (going = awaited = { view: { ...v }, since: performance.now() })
    // Where a list tells what the view there needs, that comes on the way. It is kept meanwhile, as
    // nothing on the way needs it. Some places have a file with the shapes too, in one go.
    const file = nearest(knownPlaces, v)?.[5]
    if (file) broughtFor = v
    const known = file ? library.goTo(file) : Promise.resolve(undefined)
    known
      .then(async (known) => (known?.drawn ? known : { steps: await stepsAt(knownPlaces, v) }))
      .then(async ({ steps = new Map(), ...known }: Partial<Known>) => {
        // What it names has to be there.
        await filledIn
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
   * Fetch what a photograph needs that may be opened next. A mere guess waits until all is there of
   * the place where somebody is.
   */
  async function foresee(next: Match, guess = false) {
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
    } else askForLight(next)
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
    !over?.makes.lacks() &&
    stills >= (library ? answers : 0) &&
    !rough() &&
    !soft?.lacks() &&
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
    part: () => part,
    /** In how many turns of the screen a picture of the walk is drawn, or undefined if none is moved in between. */
    turns: () => {
      const every = Math.min(3, Math.floor(probe?.every || stages.every()))
      return mover && every > 1 && !probe?.walkPixels ? every : undefined
    },
    step,
    /** From now on each picture waits for all of its mirrors, for tools that draw only a few. */
    mirrorsAtOnce: () => void (goes = 400),
    /** Whether something is still on its way to the screen. */
    turning: () => turned && mover!.owes(),
    /** Each picture is shown as it was drawn again. */
    still() {
      if (!turned) return
      turned = false
      mover!.stop()
    },
    kept,
    expect(v: View) {
      letGo(v)
      expect(v)
    },
    foresee,
    /** Nothing goes on that nobody asked for. What is on its way still arrives. */
    pause: (on: boolean) => library?.pause(on),
    /** Whether somebody holds a key to go on. */
    push: (on: boolean) => void (pushes = on),
    /** Whether the photograph's view drawn last is ready to be seen. */
    shown: () => shown,
    finished,
    /** Whether nothing in the picture drawn last will get finer. */
    sharp: () =>
      shown && !over?.makes.lacks() && !rough() && !joined?.told()?.missed && (!kept || kept.sharpest()),
    resting,
    clear,
    calm,
    shades,
    shade,
    traced: soft,
    /** Once the card has done all it was asked for so far. */
    idle: () => over?.idle(),
    water: runningWater(),
    tune,
    /** What a pass of the look costs is told by leaving it out for some pictures. */
    rests: () => finish?.rests,
    trees: standing.map(({ tree: { x, z, height } }) => ({ x, z, height })),
  })
}
