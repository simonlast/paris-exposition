import { Pictures } from '../renderer/pictures.ts'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as T from 'three'
import { again } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import { closeCity, reflectedCity } from '../kit/kit.ts'
import { lampShadow } from '../places/bridge/bridgeLights.ts'
import type { ForPool, PlantsFor } from '../renderer/around.ts'
import { staticBatches } from '../renderer/staticBatches.ts'
import { plantTextures } from './plantAtlas.ts'
import { loadTrees } from './trees.ts'
import { barkMaterial } from './treeMaterial.ts'
import { dug, plantGardens, topiary } from './gardens.ts'
import { opens } from './opening.ts'
import { treeFeet } from './treeFeet.ts'
import { growChains } from './crownChains.ts'
import { probe } from '../marquetry/switches.ts'
import { growLimbs } from './limbs.ts'
import { leafArea, speciesOf } from './crownNumbers.ts'
import { blockWithShare, coverOf, growth, showGrowth } from './neighbours.ts'
import { crowdingBeside } from './crowdingBeside.ts'
import { distantCrown, limbsOf, plantCrowns, served } from './treeCrown.ts'

// So near, in metres, the wood of trees out of the picture is kept ready for a turn of the head.
const around = 30

// The scan stores tangent XY, relative colour and roughness in one UASTC
// texture. Start the decoder alongside its data and release its worker
// even when a different asset fails to load.
async function loadBark(renderer: T.WebGLRenderer) {
  const loader = new KTX2Loader().detectSupport(renderer)
  try {
    const [init, scan] = await Promise.allSettled([
      loader.init(),
      again(() => loader.loadAsync(file('./bridge/bark.ktx2'))),
    ])
    if (init.status === 'rejected') throw init.reason
    if (scan.status === 'rejected') throw scan.reason
    const bark = scan.value
    bark.wrapS = bark.wrapT = T.RepeatWrapping
    return bark
  } finally {
    loader.dispose()
  }
}

/**
 * The trees as they were grown. `limbs` ends when workers have made their wood. A file that leaves it out
 * has it in `whole`, for a page to which nobody brings it.
 */
export async function grownTrees(url = new URL('./trees.bin', import.meta.url).href, whole?: string) {
  const trees = await loadTrees(url)
  if (probe?.chains ?? typeof Worker !== 'undefined') await growChains(trees)
  return { trees, limbs: growLimbs(trees, limbsOf, whole) }
}

export async function foliageTexture(renderer: T.WebGLRenderer, growing = grownTrees()) {
  const loader = new Pictures()
  // Trilinear filtering keeps narrow leaves stable at grazing angles.
  const [atlas, bark, slopes, plants, grown] = await Promise.all([
    loader.loadAsync('./bridge/foliage.png'),
    loadBark(renderer),
    loader.loadAsync(new URL('./sprays.png', import.meta.url).href),
    plantTextures(),
    growing,
  ])
  atlas.colorSpace = T.SRGBColorSpace
  return { atlas, bark, slopes, plants, ...grown }
}
export type FoliageTextures = Awaited<ReturnType<typeof foliageTexture>>
export type Planting = {
  x: number
  z: number
  height: number
  angle: number
  width: number
  garden?: boolean
  lean?: number
  // The outline is fitted to a photograph and must not vary.
  exact?: boolean
  // Sheared into a wall that runs along the local x axis.
  wall?: boolean
  // A thin crown of feathered leaves.
  airy?: boolean
  // Tall, loose and forked, with small leaves.
  elm?: boolean
  cedar?: boolean
  // A yew cut into a column, see `cone` in gardens.ts.
  clipped?: boolean
  // A small feathery conifer, see `conifer` in gardens.ts.
  fir?: boolean
  // A young poplar with boughs nearly to the ground, see `poplar` in gardens.ts.
  poplar?: boolean
  // The forked chestnut of the architects' club, grown limb by limb from A45607S.
  forked?: boolean
  // A chestnut traced limb by limb, in tools/plants/tracedTrees.mjs: before Monaco the left and
  // the right one of the front and the one by the fountain (A45403, A46149), and the one that
  // hangs in beside the Spanish pavilion (A45638S). The last is the elm of the garden of the
  // birds (A45409S), and then the three before the court of Provence (A46192S) and the
  // one before the Greek house (A45553). The young one stands before the house of Alsace (A48012),
  // the old one before the Alsatian oratory (A47139). Such a form faces true north.
  traced?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
  // A chestnut with room around it: a closed dome of round heads (A46137S).
  round?: boolean
  // A narrower chestnut in a closed row, built of upright tufts with dark between them (A45409S).
  tufted?: boolean
  // Limbed up, so its leaves begin at two fifths of its height: where a photograph taken from
  // beside the trunk shows no leaf, and for young trees by a walk.
  high?: boolean
  // Its local x (0) or -x (1) points to a street some 6 m above its foot. The boughs over the
  // footway are cut to walk under.
  street?: 0 | 1
  // A photograph shows its boughs over the house beside it, so nobody cuts it back.
  seen?: boolean
  // Stands in trodden gravel, without a ring of earth round its foot.
  bare?: boolean
  // Height of the crown's foot over a trunk modelled elsewhere.
  lift?: number
  // Inside closed canopy, where other crowns hide most of this one.
  within?: boolean | number
}
/** From this width down a chestnut is of a slim form, which is so much narrower as grown. */
const slim = 0.58,
  asSlim = 1.43
// A row is one species. Chestnuts line the Cours-la-Reine and the
// esplanade (A45403, A45415, A45677). Elms stand along the south quay.
export const treeForm = ({
  x,
  z,
  angle,
  wall,
  airy,
  cedar,
  clipped,
  fir,
  elm,
  poplar,
  forked,
  round,
  tufted,
  traced,
  high,
  street,
  width = 1,
}: Pick<
  Planting,
  | 'x'
  | 'z'
  | 'angle'
  | 'wall'
  | 'airy'
  | 'cedar'
  | 'clipped'
  | 'fir'
  | 'elm'
  | 'poplar'
  | 'forked'
  | 'round'
  | 'tufted'
  | 'traced'
  | 'high'
  | 'street'
> & { width?: number }) => {
  if (street !== undefined) return (elm ? 23 : 25) + street
  // The tufted chestnut has the number after the elm.
  if (traced === 9) return 27
  if (traced === 10) return 30
  if (traced !== undefined) return 11 + traced + Number(traced > 4)
  if (high) return 21 + T.MathUtils.euclideanModulo(Math.floor(angle / Math.PI), 2)
  if (forked) return 9
  if (round) return 10
  if (tufted) return 16
  if (poplar) return 8
  if (fir) return 7
  if (clipped) return 6
  if (cedar) return 5
  if (airy) return 4
  if (wall) return 3
  if (elm || (z > 0 && z + 0.1 * x < 75 && Math.abs(x) > 40)) return 2
  // A grown tree pressed that narrow is a column with a mast in it, so slim ones are grown apart.
  return (width < slim ? 28 : 0) + T.MathUtils.euclideanModulo(Math.floor(angle / Math.PI), 2)
}
/** How wide its crown is drawn, as a share of its form as grown. */
export const widthOf = (tree: Planting) => tree.width * ([28, 29].includes(treeForm(tree)) ? asSlim : 1)
// The surveyed heights were read against crowns whose leaves reach 0.89 of
// the nominal height. The grown forms stand 12.9 m, so this keeps every
// registered skyline.
export const treeScale = (height: number) => height / 14.5
// Every tree of the finished scene, without the plants of the gardens, for
// tests/treesClear.mjs.
export const standing: { tree: Planting; form: number; matrix: T.Matrix4 }[] = []
export const treeDepth = (angle: number) => 1 + 0.13 * Math.sin(angle * 5.8)
export function foliageMaterial(atlas: T.Texture, clock: { value: number }, slopes?: T.Texture) {
  const material = new T.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    roughness: 0.93,
    side: T.DoubleSide,
    alphaTest: 0.34,
    alphaToCoverage: true,
  })
  // Keep the silhouette at every distance. Only cameras drawing extra
  // twigs need the lighter, fixed coverage on their supporting sprays.
  const showTwigs = { value: 0 }
  material.onBeforeRender = (_renderer, _scene, camera) => {
    showTwigs.value = Number(camera.layers.isEnabled(closeCity))
  }
  // The shader sets the colour. The light bake reads this mean of leaves.
  material.userData.albedo = [0.06, 0.09, 0.035]
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sprayNormal = { value: slopes }
    shader.uniforms.showTwigs = showTwigs
    shader.uniforms.summerTime = clock
    shader.fragmentShader = 'varying float treeCover;\n' + shader.fragmentShader
    shader.fragmentShader = 'uniform sampler2D sprayNormal;\n' + shader.fragmentShader
    shader.vertexShader =
      'varying float treeCover;\n' +
      '#ifdef LOWER\nattribute vec3 fromStem; uniform float showTwigs;\n#endif\nattribute vec4 bend; uniform float summerTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    #ifdef LOWER
      // A full turn around the bole. V follows the length of the limb.
      vNormalMapUv = (uv - vec2(.515,.015)) * vec2(1.,8.2)/.47;
      vNormalMapUv += fract(instanceMatrix[3].xz*vec2(.349,.618));
      vNormalMapUv.x+=.065*sin(1.14*vNormalMapUv.y);
    #endif
    treeCover = 1.;
    #ifdef LOWER
      if (showTwigs>0. && any(notEqual(fromStem,vec3(0.)))) treeCover=.64;
    #elif !defined(DETAILS)
      if (any(notEqual(bend.xyz,vec3(0.))) && position.y-bend.y<2.2) treeCover=.77;
    #endif
    if(bend.w>0. && summerTime>0.) {
      vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
      float phase=dot(world.xz,vec2(.18,-.07))+.79*summerTime;
      float gust=.14+.86*smoothstep(.42,1.42,sin(phase)+.52*sin(phase*1.43+world.z*.08));
      // Keep the slow bend. Limit the rapid excursion at exposed tips
      // where a few millimetres can carry a whole leaf across the sky.
      float bendWave=.026+.009*sin(phase*3.8+world.y);
      float flutter=.003*sin(7.3*summerTime+world.z*4.2);
      float sway=.4*smoothstep(0.,.7,summerTime)*gust*(bendWave+flutter);
      vec3 drift=vec3(.93,.23*sin(world.x*3.+phase*5.),-.36)*sway*bend.w;
      mat3 m=mat3(instanceMatrix);
      #ifdef DETAILS
        // Rotating a shoot inside a non-uniformly scaled tree shears its basis.
        transformed += inverse(m)*drift;
      #else
      transformed += (drift*m)/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      #endif
    }`,
      )
    // At grazing angles, the texel footprint gets long enough to
    // fuse the leaves into a streak. Thin that coverage before the cutout.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `

      // Vertex alpha holds visibility. Only the scanned atlas controls coverage.
      #ifdef USE_COLOR_ALPHA
        diffuseColor.rgb *= vColor.rgb;
      #else
        #include <color_fragment>
      #endif`,
      )
      .replace(
        '#include <map_fragment>',
        `
      #ifdef LOWER
        // Crossfade offset patches along the grain to break up repeated knots.
        bool wood=vMapUv.y < .5 && vMapUv.x>.5;
        vec4 relief;
        if (wood) {
          float band=smoothstep(-.65,.65,sin(vNormalMapUv.y*2.89));
          relief=mix(texture2D(normalMap,vNormalMapUv),texture2D(normalMap,vNormalMapUv+vec2(.48,.23)),band);
          float tint=clamp(1.+(relief.b-.51)*2.1,.18,2.0);
          diffuseColor.rgb*=vec3(.111,.094,.069)*tint;
        } else {
          #include <map_fragment>
        }
      #elif defined(DETAILS)
        // The leaf-only atlas fills the texture. The lower right UV
        // quadrant still marks the fine woody stems of this layer.
        if(vMapUv.x<.5) diffuseColor*=texture2D(map,vMapUv*2.);
        else diffuseColor.rgb*=vec3(.095,.079,.054);
      #else
        // Average the fine cutouts a fraction of a mip earlier in motion.
        diffuseColor*=texture(map,vMapUv,.35);
      #endif`,
      )
      .replace(
        '#include <alphatest_fragment>',
        `
    bool leaf = vMapUv.y>.5 || vMapUv.x<.5;
    vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
    float ratio=abs(du.x*dv.y-du.y*dv.x)/max(1e-14,dot(du,du)+dot(dv,dv));
    // Weight the edges of a spray below the stalk. Keep coverage fixed
    // in leaf coordinates so no dithering pattern follows the viewer.
    #ifdef DETAILS
      // A solitary blade can turn almost edge-on. Thinning it as early
      // as a whole cluster erases the final leaf from its twig.
      if(leaf) diffuseColor.a*=smoothstep(.018,.065,ratio);
      diffuseColor.a = smoothstep(0.03,0.33,diffuseColor.a);
    #else
      if(leaf) diffuseColor.a*=smoothstep(.115,.286,ratio);
      float edge = diffuseColor.a;
      diffuseColor.a=smoothstep(0.11,0.42,edge);
      const float span=0.6;
      float order=.5*(1.-edge)+.5*fract(vMapUv.y*2.);
      if(leaf) diffuseColor.a*=smoothstep(order*(1.-span),order*(1.-span)+span,treeCover);
    #endif
    if(diffuseColor.a==0.) discard;`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `
    #include <normal_fragment_begin>
    if(leaf) normal*=faceDirection;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        #ifdef LOWER
          if(wood){
            normal=normalize(tbn*vec3((relief.rg-.5)*1.55,1.));
            roughnessFactor=clamp(.19+.78*relief.a,.62,.96);
          }
        #elif defined(DETAILS) && defined(USE_NORMALMAP)
          const float leafRoughening = 0.34;
          if(leaf){
            // The leaf keeps one oriented normal on both faces. Three's
            // two-sided tangent axes must follow the same convention.
            vec3 scan = texture2D(normalMap,vMapUv*2.).rgb;
            vec2 slope = 1.8*(scan.xy-.5);
            normal = normalize(normal + faceDirection*(tbn[0]*slope.x + tbn[1]*slope.y));
            roughnessFactor = clamp(scan.b+leafRoughening,.35,.95);
          }
        #endif
        #if !defined(DETAILS) && defined(USE_NORMALMAP)
          if(leaf) {
            vec3 tilt=texture2D(sprayNormal,vMapUv).rgb;
            // Filter the fine blade rolls once multiple texels fall in one pixel.
            float area2=.5*(dot(du,du)+dot(dv,dv));
            const float cutoff=1024./1.25;
            vec2 slope=(tilt.xy-.5)*1.95*inversesqrt(1.+area2*cutoff*cutoff);
            #ifdef LOWER
              mat3 stem = getTangentFrame(-vViewPosition, normal, vMapUv);
              normal = normalize(normal+stem[0]*slope.x+stem[1]*slope.y);
            #else
              normal = normalize(normal+faceDirection*(tbn[0]*slope.x+tbn[1]*slope.y));
            #endif
            roughnessFactor=clamp(.25+tilt.z,.49,.94);
          }
        #endif`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `
    #include <lights_fragment_end>
    #if NUM_DIR_LIGHTS == 1
      // The district has one sun. Three's directLight already includes
      // shadow visibility here. A backlit leaf transmits along the light
      // direction. An occluded one gets only the local diffuse sky.
      if (leaf){
        // Share energy between the waxy upper face and the transmitted lobe.
        reflectedLight.directDiffuse *= vec3(.72,.79,.89);
        float back = max(0., -dot(normal, directLight.direction));
        float view = max(0., -dot(geometryViewDir, directLight.direction));
        float lobe = back*(.064+.11*view*view);
        reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.32,1.,.38)*directLight.color*lobe;
        // Light through the blade from its far hemisphere, scaled by
        // leaf albedo. The sky volume attenuates both terms below.
        vec3 incoming = irradiance;
        #if NUM_HEMI_LIGHTS == 1
          vec3 through = getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal);
          reflectedLight.indirectDiffuse += through * diffuseColor.rgb * vec3(.59,.63,.42) * RECIPROCAL_PI;
          // Broaden the reflected direction towards the normal for a rough cuticle.
          vec3 ray = reflect(-geometryViewDir, geometryNormal);
          incoming = mix(irradiance, getHemisphereLightIrradiance(hemisphereLights[0], ray), .52);
        #endif
        float grazing = 1. - abs(dot(normal, geometryViewDir));
        float coat = (.036 + .098*grazing*grazing)*mix(.40,1.,vColor.g);
        #if defined(DETAILS) && defined(USE_NORMALMAP)
          coat *= 0.90*clamp(1. + 1.9*(.37 + leafRoughening - roughnessFactor),.65,1.35);
        #endif
        // Reuse the blurred sky environment, with no new lookup.
        incoming += .31 * iblIrradiance;
        #if NUM_HEMI_LIGHTS == 1
          // Spray normals point out of the crown on both sides. The
          // inner face sees the shaded underside of the canopy.
          // Blend over the estimated range of blade tilts while
          // keeping the finer cuticle response.
          float facing = dot(nonPerturbedNormal,geometryViewDir)*faceDirection;
          float open = smoothstep(-.40,.12,facing);
          reflectedLight.indirectSpecular *= mix(.32,1.,open);
          reflectedLight.indirectDiffuse *= mix(.50,1.,open);
        #endif
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, incoming*RECIPROCAL_PI, coat);
      }
    #endif
    #ifdef USE_COLOR_ALPHA
      // Keep a diffuse floor for interreflection and scattered light.
      // The exposed rim previously shared the same shade as the interior.
      float access = .43 + 1.03*vColor.a;
      reflectedLight.indirectDiffuse *= access;
      reflectedLight.indirectSpecular *= access;
    #endif`,
      )
  }
  return material
}

export const distantTree = ({ trees }: Pick<FoliageTextures, 'trees'>, form = 0) =>
  distantCrown(trees[form], form)

export function* grove(
  scene: T.Scene,
  { atlas, bark, slopes, plants, trees: grown }: FoliageTextures,
  trees: Planting[],
  decorate?: (
    scene: T.Scene,
    material: T.MeshStandardMaterial,
    trunk: T.MeshStandardMaterial,
    clock: { value: number },
    bole: T.MeshStandardMaterial,
  ) => void,
) {
  const clock = { value: 0 }
  const material = foliageMaterial(atlas, clock, slopes)
  const trunk = foliageMaterial(atlas, clock, slopes)
  material.normalMap = slopes
  trunk.normalMap = bark
  trunk.defines = { ...trunk.defines, LOWER: 1 }
  const bole = barkMaterial(plants.bark, plants.barkSlopes, clock)
  decorate?.(scene, material, trunk, clock, bole)

  const matrixOf = (tree: Planting) => {
    const { x, z, height, angle, lean, wall, forked, traced, lift = 0 } = tree,
      width = widthOf(tree)
    const h = treeScale(height)
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(
        new T.Vector3(
          h * width,
          h,
          h * width * (wall || forked || traced !== undefined ? 1 : treeDepth(angle)),
        ),
      )
    if (lean) matrix.premultiply(new T.Matrix4().makeRotationZ(lean))
    return matrix.setPosition(x, lift, z)
  }
  standing.length = 0
  for (const tree of trees) standing.push({ tree, form: treeForm(tree), matrix: matrixOf(tree) })
  // Neighbours share their room. What is clipped keeps the shape it was given, and what was grown
  // for a closed row, or bough by bough from a plate, its leaves.
  const free = standing.filter(
    ({ form, tree }) => grown[form] && !tree.clipped && !tree.fir && !tree.tufted && tree.traced !== 4,
  )
  const forms = grown.map((tree, form) => ({
    ...tree,
    cover: coverOf(tree, leafArea[speciesOf(form)]),
  }))
  const stands = free.map(({ form, matrix }) => ({ matrix, tree: forms[form] }))
  const beside = crowdingBeside(stands)
  // Where nobody else gets a turn, as in some tools, no worker could be heard either.
  let heard = false
  if (beside) setTimeout(() => (heard = true))
  // The sky and geometry tools plant no grown trees.
  yield
  if (grown.length) treeFeet(scene, trees, dug)
  yield
  const showGardens = yield* plantGardens(scene, plants, clock)
  yield
  const until = performance.now() + 2000
  while (heard && beside!.waits() && performance.now() < until) yield
  const left = beside?.told() ?? (yield* growth(stands))
  showGrowth(left)
  yield
  const showTrees = plantCrowns(
    scene,
    grown,
    grown.map((_, form) => trees.concat(topiary).filter((t) => treeForm(t) === form)),
    bole,
    clock,
    matrixOf,
    {
      blocks: left.blocks,
      of: new Map(free.map(({ tree }, i) => [tree, blockWithShare(left.of[i], left.share[i])])),
    },
  )
  yield

  let zoom = 0
  const view = new T.Frustum()
  const advance = (
    seconds: number,
    eye: T.Vector3,
    frustum: T.Frustum,
    hidden?: (bounds: T.Box3) => boolean,
    /** Whether the view is that of the last frame. */
    rests = false,
    /** The mirror this is for, so that all goes back to the visitor soon. */
    mirror?: PlantsFor,
    /** How much of the view's height the window shows. The rest makes nothing look smaller. */
    inner = 1,
  ) => {
    clock.value = seconds
    // Judge distance by apparent size, so a long lens or an enlarged
    // plate gets the detail its magnification shows.
    const glass = typeof mirror === 'object' ? mirror : undefined
    // A mirror in glass is cut to its panes, so its own width says nothing.
    const [, , under, over] = (glass?.viewer?.view ?? frustum).planes
    const now = opens(under, over, inner)
    // It comes from two slanted planes, so it differs by a hair whenever the eye turns, and
    // then every bed was looked at again.
    if (Math.abs(now - zoom) > 1e-6) zoom = now
    const by = zoom * (glass?.coarser ?? 1)
    // Beds in glass are those that the viewer has, so they are laid out once for both.
    const kind = glass ? glass.of : mirror
    if (!glass || typeof kind === 'string') showGardens(eye, zoom, kind as ForPool | undefined)
    else if (glass.viewer) showGardens(glass.viewer.place, zoom)
    else showGardens(eye, zoom, 'side')
    view.copy(frustum)
    if (eye.y >= served.up) for (const side of view.planes) side.constant += served.wider * eye.y
    // Measure to the edge of the crown, where its closest leaves are.
    const distanceTo = (box: T.Box3, centre: T.Vector3, reach: number, low: number) => {
      const away = Math.hypot(eye.x - centre.x, eye.z - centre.z) - reach
      if (!view.intersectsBox(box) || hidden?.(box)) return -1
      if (glass?.windows && !glass.windows.some((w) => w.intersectsBox(box))) return -1
      return Math.hypot(Math.max(0, away), Math.max(0, eye.y - box.max.y, low - eye.y)) * by
    }
    // Trees around the visitor that only a turn of the head keeps out of the picture.
    const besideAt = (box: T.Box3, centre: T.Vector3, reach: number) => {
      const away = Math.hypot(eye.x - centre.x, eye.z - centre.z) - reach
      return !glass && away < around && !view.intersectsBox(box) ? Math.max(0, away) * zoom : -1
    }
    if (rests && !showTrees.late()) return
    showTrees(distanceTo, besideAt, eye, frustum, by, mirror)
  }
  return Object.assign(advance, { material })
}
