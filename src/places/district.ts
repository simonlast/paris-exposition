import { atOnce, type Turns } from '../marquetry/turns.ts'
import { hoistFlags } from '../kit/flags/index.ts'
import { strayFlags } from '../kit/flags/stray.ts'
import { hangSigns } from '../kit/signs/relief.ts'
import { placeSigns } from '../kit/signs/places.ts'
import type { Gilding } from '../kit/gilding.ts'
import type { FoliageTextures } from '../plants/foliage.ts'
import type { ForPool } from '../renderer/around.ts'
import { britishLamp } from './britain/lamp.ts'
import { delicesFinish } from './quays/delices.ts'
import { carnationFinish } from '../plants/carnations.ts'
import { bowFinish } from './quays/bowSeat.ts'
import { canopyFinish } from '../renderer/canopy.ts'
import { wireMaterial } from '../kit/wire.ts'
import { britishBanners } from './britain/banners.ts'
import { britishCrown } from './britain/crown.ts'
import { britishSide } from './britain/side.ts'
import { britishLantern } from './britain/lantern.ts'
import * as T from 'three'
import { paleShadow } from './south/cathedralGlass.ts'
import { evenly as behindLight } from './south/diamantaires.ts'
import type { Finishes } from '../kit/streetMaterials'
import { bridgeLights } from './bridge/bridgeLights'
import { coursLaReine } from './cours/index.ts'
import { italianPavilion } from './italy/index.ts'
import { flushing } from '../kit/kit'
import { packScene } from '../renderer/packScene.ts'
import { hangPaintings } from '../kit/paintings.ts'
import { vitrailHall } from './vitrail/gallery.ts'
import { probe } from '../renderer/profiling'
import { paintedStone } from '../renderer/paintedStone.ts'
import { roomFinish } from '../renderer/roomFinish.ts'
import { drawTogether } from '../renderer/seeThrough.ts'
import { facadeFinish } from '../renderer/facade.ts'
import { pylon } from './bridge/pylon'
import { gantPanes } from './gant/gantDisplay'
import { quayHall } from './quays/quayHall'
import { quay } from './quays/quay'
import { street } from './bridge/street'
import { attachAllegories } from './bridge/bridgeKey'
import { assembleBridge } from './bridge/bridge'
import { eachPavilion } from './architecture'
import { shopPanes } from './bridge/shops/shopPanes'
import { pomone } from './pomone/pomone'
import { pomoneGarden } from './pomone/pomoneGarden'
import { landscape } from '../ground/landscape'
import { groundLitter } from '../ground/ground'
import { life } from '../kit/furniture/index.ts'

type Promenade = ReturnType<typeof promenade> extends Turns<infer R> ? R : never
// The bridge, its shops and the quays. They draw nothing from the seeded
// sequence and need no worker, so a walk builds them while the workers are busy.
export function* promenade(
  scene: T.Scene,
  finishes: Finishes,
  gilding: Gilding,
  iron: T.BufferGeometry[],
  lamps?: T.BufferGeometry[],
) {
  probe?.begin('street')
  const key = assembleBridge(scene, iron)
  attachAllegories(scene, key.material, gilding.nymphs)
  probe?.mark?.('bridge')
  yield
  const capitalMeshes: T.Mesh[] = []
  const updateLamps = bridgeLights(scene, capitalMeshes, lamps)
  probe?.mark?.('lamps')
  yield
  const first = scene.children.length
  pylon(scene, finishes.limestone, gilding)
  probe?.mark?.('pylon')
  yield
  const landing = quay(scene, finishes.limestone, finishes.landingSky)
  probe?.mark?.('quay')
  yield
  const selectStreet = yield* street(scene, finishes)
  probe?.mark?.('arcades')
  yield
  probe?.end()
  return { updateLamps, selectStreet, landing, capitalMeshes, first }
}

// The offline sky integrator needs the same seeded construction order as a walk.
export function district(
  scene: T.Scene,
  finishes: Finishes,
  leaves: FoliageTextures,
  gilding: Gilding,
  iron: T.BufferGeometry[],
  lamps?: T.BufferGeometry[],
) {
  const built = atOnce(promenade(scene, finishes, gilding, iron, lamps))
  const { shops } = atOnce(pavilions(scene, finishes, leaves.atlas, built))
  return { ...built, advanceTrees: atOnce(planted(scene, finishes, leaves, shops)) }
}

// Everything else, in seeded order: first what needs no trees, so that it is built while they are on their way.
export function* pavilions(scene: T.Scene, finishes: Finishes, atlas: T.Texture, { first }: Promenade) {
  probe?.begin('city')
  // The shops stay last in the scene, out of reach of the shared finish below.
  const shops = scene.children.splice(first)
  yield* eachPavilion()
  scene.add(shopPanes())
  probe?.mark?.('architecture')
  yield
  britishLantern(scene)
  britishLamp(scene)
  britishBanners(scene, finishes.banner)
  britishSide(scene)
  britishCrown(scene)
  probe?.mark?.('Britain')
  yield
  yield* coursLaReine(scene, finishes)
  italianPavilion(scene, finishes)
  yield
  probe?.mark?.('Cours-la-Reine')
  yield
  pomoneGarden(scene, finishes.limestone, finishes.galerie)
  yield
  pomone(scene, { ...finishes, stucco: finishes.limestone }, atlas)
  probe?.mark?.('Pomone')
  yield
  life()
  yield
  placeSigns()
  strayFlags()
  probe?.mark?.('furniture')
  yield
  probe?.end()
  return { shops }
}

/** Trees, lawns and beds, the halls behind them, and the finishes. `shops` were set aside by `pavilions`. */
export function* planted(
  scene: T.Scene,
  finishes: Finishes,
  leaves: FoliageTextures,
  shops: T.Object3D[],
) {
  probe?.begin('gardens')
  const advanceGrove = yield* landscape(scene, leaves, finishes.bank, finishes.border)
  function advanceTrees(
    seconds: number,
    eye: T.Vector3,
    frustum: T.Frustum,
    hidden?: (bounds: T.Box3) => boolean,
    mirrored?: (bounds: T.Box3) => boolean,
    rests?: boolean,
    forPool?: ForPool,
  ) {
    wave(seconds, eye)
    advanceGrove(seconds, eye, frustum, hidden, mirrored, rests, forPool)
  }
  probe?.mark?.('landscape')
  yield
  quayHall(scene)
  gantPanes(scene)
  yield
  vitrailHall(scene)
  yield
  yield* flushing(scene, finishes.bank)
  yield
  hangPaintings(scene, finishes.limestone)
  yield
  hangSigns(scene, 3)
  yield
  const wave = hoistFlags(scene)
  probe?.mark?.('hall and instances')
  yield
  // Fine mineral grain breaks up large uninterrupted stone and paving surfaces.
  const wires = wireMaterial()
  // Both canvas and dished sheet seats are thinner than a shadow texel.
  const sheetDepth = new T.MeshDepthMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const amberShadow = paleShadow()
  // Matt panes that the day fills from behind.
  const frosted = new T.MeshStandardMaterial({ color: 0xcccccc, vertexColors: true, roughness: 0.7 })
  let canopy: ReturnType<typeof canopyFinish> | undefined
  const mapped = new Map<string, T.MeshStandardMaterial>()
  const processed = new Set<T.Material>([finishes.bank])
  scene.traverse((obj) => {
    if (!(obj instanceof T.InstancedMesh) || obj.userData.customFinish) return
    if (obj.geometry.hasAttribute('wire')) {
      obj.material = wires
      obj.userData.customFinish = true
      return
    }
    // Rooted sprays share the grove atlas, light response and clock.
    if (obj.geometry.hasAttribute('bend')) {
      obj.material = advanceGrove.material
      obj.userData.customFinish = true
      obj.renderOrder = 1
      return
    }
    if (obj.geometry.name === 'Poiret canopy') {
      canopy ??= canopyFinish(obj.material as T.MeshStandardMaterial)
      obj.material = canopy
      obj.customDepthMaterial = sheetDepth
      return
    }
    const name = obj.geometry.name
    if (name === 'Poiret upholstered seat') {
      obj.material = bowFinish(finishes.silk)
      return
    }
    if (name === 'Délices paint') {
      obj.material = delicesFinish(obj.material as T.MeshStandardMaterial)
      return
    }
    if (name === 'Carnation paint') {
      obj.material = carnationFinish(obj.material as T.MeshStandardMaterial)
      return
    }
    if (name === 'patterned brick') {
      obj.material = finishes.brick
      return
    }
    if (name === 'esplanade lifts') {
      obj.material = finishes.lifts
      return
    }
    if (name === 'Sèvres floor') {
      obj.material = finishes.sevresFloor
      return
    }
    if (name === 'Sèvres marble') {
      obj.material = finishes.sevres
      return
    }
    if (name === 'cathedral glass') {
      obj.material = finishes.amber
      obj.customDepthMaterial = amberShadow
      drawTogether(obj)
      obj.userData.customFinish = true
      return
    }
    if (name === behindLight) {
      obj.material = frosted
      obj.receiveShadow = false
      return
    }
    if (name === 'gallery marble') {
      obj.material = finishes.gallery
      return
    }
    if (name === 'Pomone · round seat') obj.customDepthMaterial = sheetDepth
    if (name === 'Amours arch' || name === 'Poiret deck' || name === 'Poiret bow') {
      const sky = name === 'Amours arch' ? finishes.fanSky : finishes.deckSky
      let material = mapped.get(name)
      if (!material) {
        material = (obj.material as T.MeshStandardMaterial).clone()
        material.aoMap = sky
        material.aoMapIntensity = 0.9
        material.vertexColors = obj.geometry.hasAttribute('color')
        mapped.set(name, material)
      }
      obj.material = material
    }
    // Shapes lit from behind keep the brightness of their paint.
    if (name.startsWith('lit')) return
    if (processed.has(obj.material)) return
    processed.add(obj.material)
    obj.material.color.setScalar(0.73)
    if (obj.material.userData.smooth) return
    if (obj.material.userData.room) {
      if (obj.material.userData.room === 'stone') obj.material.color.setScalar(1)
      roomFinish(obj.material, finishes.facade.stone, finishes.facade.wear)
      return
    }
    if (obj.material.userData.finishes) {
      facadeFinish(obj.material, finishes.facade)
      return
    }
    if (obj.material.vertexColors && obj.material.roughness > 0.6 && !obj.material.metalness) {
      paintedStone(obj.material, finishes.facade.stone, finishes.facade.wear)
      return
    }
    obj.material.onBeforeCompile = (s: T.WebGLProgramParametersWithUniforms) => {
      s.uniforms.lime = { value: finishes.stucco.map }
      s.uniforms.slope = { value: finishes.stucco.normalMap }
      s.uniforms.weather = { value: finishes.smudge }
      s.vertexShader =
        'varying vec3 vWorld;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
    vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`,
        )
      s.fragmentShader =
        'uniform sampler2D lime, slope, weather; varying vec3 vWorld;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
    #include <color_fragment>
    vec2 pt=vWorld.xz+vWorld.y*vec2(.723,1.);
    #ifndef USE_AOMAP
    vec2 uv=pt/vec2(1.25,.72);
    vec2 edge=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.0001));
    float seam=(1.-min(min(edge.x,edge.y),1.))*max(0.,1.-length(fwidth(uv))*5.);
    // The paving pattern belongs on upward faces. Below the upper
    // walk it used to draw diagonal mortar joints across timber.
    #ifndef FLAT_SHADED
      seam*=smoothstep(.8,.96,dot(vNormal,viewMatrix[1].xyz));
    #endif
    #endif
    vec2 st=vec2(vWorld.x+.83*vWorld.z, vWorld.y+.26*vWorld.z-.18*vWorld.x)*.71;
    float pigment=texture2D(lime,st).g-.245;
    float cloud=texture2D(lime,vec2(vWorld.x-.87*vWorld.z,vWorld.y-.13*pt.y)*.165,2.).g-.245;
    float stain=texture2D(weather,vec2(vWorld.x-vWorld.z*.69,vWorld.y+pt.x*.22)*vec2(.32,.137)).r;
    float splash=1.-smoothstep(.0,.64+stain,vWorld.y);
    float shade=mix(1.,.72-.23*stain,splash);
    // Preserve bright horizontal paving, but let splash reach grade
    // on upright masonry. Blend back out below the walking surface.
    float damp=vWorld.y>.07 ? 1. : 0.;
    #ifndef FLAT_SHADED
    float vertical=1.-smoothstep(.65,.8,abs(dot(vNormal,viewMatrix[1].xyz)));
    damp=max(damp,vertical*smoothstep(-.07,0.,vWorld.y));
    #endif
    diffuseColor.rgb*=mix(1.,shade,damp);
    float variation=clamp(1.06*pigment+.66*cloud+(.158-stain)*.205,-.37,.26);
    // Vertex paint with no alpha is a fresh lime coat. See gantTile.ts.
    float fresh=0.;
    #ifdef USE_COLOR_ALPHA
      fresh=1.-vColor.a;
    #endif
    diffuseColor.rgb*=(1.+variation*(1.-.65*fresh)*vec3(.90,1.,1.13))*(1.-.06*fresh);
    #ifndef USE_AOMAP
    diffuseColor.rgb*=1.-(vWorld.y<.08?.135*seam:0.);
    #endif`,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
    #include <normal_fragment_maps>
    vec2 gradient=texture2D(slope,st).rg-vec2(.508,.507);

    vec3 relief=vec3(gradient.x-.18*gradient.y,gradient.y,dot(gradient,vec2(.83,.26)));
    normal=normalize(normal+mat3(viewMatrix)*relief*.86);`,
          )
    }
  })
  scene.children.push(...shops)
  yield
  groundLitter(scene, finishes)
  probe?.mark?.('materials')
  yield
  packScene(scene)
  yield
  probe?.end()
  return advanceTrees
}
