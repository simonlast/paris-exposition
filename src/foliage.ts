import { Pictures } from './renderer/pictures.ts'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as T from 'three'
import { file } from './files.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import { plantTextures } from './plantAtlas.ts'
import { foliageGeometry, loadTrees, shootTexture, sprayGeometry, woodGeometry, type LeafDetail, type Tree } from './treeMesh.ts'
import { barkMaterial, leafMaterial } from './treeMaterial.ts'
import { plantGardens } from './gardens.ts'
import { chestnutGrove, loadChestnuts } from './chestnut.ts'

// Prototype A of the horse chestnuts: every leaf modelled. `?trees=old`
// shows the trees it replaces.
export const modelled = !(typeof location === 'object' && /[?&]trees=old/.test(location.search))

// The scan stores tangent XY, relative colour and roughness in one UASTC
// texture. Start the decoder alongside its data and release its worker
// even when a different asset fails to load.
async function loadBark(renderer: T.WebGLRenderer) {
  const loader = new KTX2Loader().detectSupport(renderer)
  try {
    const [init, scan] = await Promise.allSettled([
      loader.init(),
      loader.loadAsync(file('./bridge/bark.ktx2')),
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

export async function foliageTexture(renderer: T.WebGLRenderer) {
  const loader = new Pictures()
  // Trilinear filtering keeps narrow leaves stable at grazing angles.
  const [atlas, bark, slopes, plants, trees, chestnuts] = await Promise.all([
    loader.loadAsync('./bridge/foliage.png'),
    loadBark(renderer),
    loader.loadAsync(new URL('./sprays.png', import.meta.url).href),
    plantTextures(),
    loadTrees(new URL('./trees.bin', import.meta.url).href),
    loadChestnuts(),
  ])
  atlas.colorSpace = T.SRGBColorSpace
  return { atlas, bark, slopes, plants, trees, chestnuts }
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
  // Sheared into a wall that runs along the local x axis.
  wall?: boolean
}
// A row is one species. Chestnuts line the Cours-la-Reine and the
// esplanade (A45403, A45415, A45677). Elms stand along the south quay.
export const treeForm = ({ x, z, angle, wall }: Pick<Planting, 'x' | 'z' | 'angle' | 'wall'>) =>
  wall
    ? 3
    : z > 0 && z + 0.1 * x < 75 && Math.abs(x) > 40
    ? 2
    : T.MathUtils.euclideanModulo(Math.floor(angle / Math.PI), 2)
// The surveyed heights were read against crowns whose leaves reach 0.89 of
// the nominal height. The grown forms stand 12.9 m, so this keeps every
// registered skyline.
export const treeScale = (height: number) => height / 14.5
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
      float sway=smoothstep(0.,.7,summerTime)*gust*(bendWave+flutter);
      vec3 drift=vec3(-.93,.23*sin(world.x*3.+phase*5.),.36)*sway*bend.w;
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
        diffuseColor*=texture2D(map,vMapUv,.35);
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

// For belts of trees nobody walks up to. Under 300 triangles a tree, crown
// only. Scale an instance by treeScale(height). Instance matrices must be in
// world space, because the wind and the sun's path read them directly.
export function distantTree({ plants, trees }: FoliageTextures, form = 0) {
  const tree = trees[form]
  return {
    geometry: foliageGeometry(tree, form === 2 ? 1 : 0, 'belt'),
    material: leafMaterial({
      map: plants.trees,
      slope: plants.treeSlopes,
      clock: { value: 0 },
      crown: crownOf(tree),
      round: 0.62,
    }),
  }
}
const crownOf = (tree: Tree) => new T.Vector4(0.5 * (12 + tree.base), tree.radius, 0.5 * (12 - tree.base), 0)

// Eye distances where separate leaves give way to twigs and twigs to boughs,
// at the walking field of view.
const levels: { detail: LeafDetail | 'leaves'; wood: number; coarse: boolean; from: number; to: number }[] = [
  { detail: 'leaves', wood: 0.0125, coarse: false, from: -1, to: 15 },
  { detail: 'twigs', wood: 0.026, coarse: false, from: 15, to: 58 },
  { detail: 'boughs', wood: 0.055, coarse: true, from: 58, to: Infinity },
]
const overlap = 0.32

export function grove(
  scene: T.Scene,
  { atlas, bark, slopes, plants, trees: grown, chestnuts }: FoliageTextures,
  trees: Planting[],
  decorate?: (
    scene: T.Scene,
    material: T.MeshStandardMaterial,
    trunk: T.MeshStandardMaterial,
    clock: { value: number },
  ) => void,
) {
  const clock = { value: 0 }
  const material = foliageMaterial(atlas, clock, slopes)
  const trunk = foliageMaterial(atlas, clock, slopes)
  material.normalMap = slopes
  trunk.normalMap = bark
  trunk.defines = { ...trunk.defines, LOWER: 1 }
  decorate?.(scene, material, trunk, clock)

  const showGardens = plantGardens(scene, plants, clock)
  const bole = barkMaterial(plants.bark, plants.barkSlopes, clock)
  type Site = { matrix: T.Matrix4; box: T.Box3; centre: T.Vector3 }
  const matrixOf = ({ x, z, height, width, angle, lean, wall }: Planting) => {
    const h = treeScale(height)
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(h * width, h, h * width * (wall ? 1 : treeDepth(angle))))
    if (lean) matrix.premultiply(new T.Matrix4().makeRotationZ(lean))
    return matrix.setPosition(x, 0, z)
  }
  const old = barkMaterial(plants.bark, plants.barkSlopes, clock, 0.34)
  const showChestnuts =
    modelled && chestnutGrove(scene, chestnuts, chestnuts.map((_, form) => trees.filter((t) => treeForm(t) === form)), old, clock, matrixOf)
  type Batch = {
    leaves: T.InstancedMesh
    wood: T.InstancedMesh
    span: T.InstancedBufferAttribute
    slots: (T.Matrix4 | undefined)[]
  }
  const forms: { sites: Site[]; batches: Batch[] }[] = []
  for (const [form, tree] of grown.entries()) {
    const species = form === 2 ? 1 : 0
    const rows = trees.filter((t) => treeForm(t) === form)
    if (!rows.length || (modelled && form < 2)) continue
    const crown = crownOf(tree)
    const look = { map: plants.trees, slope: plants.treeSlopes, clock, crown }
    const sites = rows.map((t) => {
      const { x, z, height } = t
      return { matrix: matrixOf(t), centre: new T.Vector3(x, height * 0.55, z), box: new T.Box3() }
    })
    const twigs = foliageGeometry(tree, species, 'twigs')
    const reach = twigs.boundingBox!.clone().expandByScalar(0.15)
    for (const site of sites) site.box.copy(reach).applyMatrix4(site.matrix)
    const batches = levels.map(({ detail, wood, coarse }, i) => {
      // Leaves repeat one spray, so their matrix lasts for a whole crown.
      const shoots = detail === 'leaves' ? tree.shoots.length : 1
      const shape = detail === 'leaves' ? sprayGeometry(species) : detail === 'twigs' ? twigs : foliageGeometry(tree, species, detail)
      const limbs = woodGeometry(tree, wood, coarse, i + 1)
      const span = new T.InstancedBufferAttribute(new Float32Array(2 * sites.length), 2, false, shoots)
      span.setUsage(T.DynamicDrawUsage)
      shape.setAttribute('span', span)
      const extent = new T.Box3()
      for (const site of sites) extent.union(site.box)
      const leaves = new T.InstancedMesh(
        shape,
        leafMaterial({
          ...look,
          fade: true,
          round: [0.38, 0.5, 0.62][i],
          ...(detail === 'leaves' && { shoots: shootTexture(tree) }),
        }),
        sites.length,
      )
      const stems = new T.InstancedMesh(limbs, bole, sites.length)
      leaves.instanceMatrix.meshPerAttribute = shoots
      stems.instanceMatrix.array = leaves.instanceMatrix.array
      for (const mesh of [stems, leaves]) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.layers.set(closeCity)
        mesh.userData.customFinish = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.renderOrder = 1
        mesh.count = 0
        // Three sorts by this sphere. Take it from all sites, or the first
        // visible subset would decide the order of later photographs.
        mesh.boundingSphere = extent.getBoundingSphere(new T.Sphere())
        scene.add(mesh)
      }
      leaves.name = `Trees ${form} · ${detail}`
      stems.name = `Trees ${form} · wood`
      return { leaves, wood: stems, span, slots: new Array<T.Matrix4 | undefined>(sites.length) }
    })
    forms.push({ sites, batches })

    // Mirrors see boughs at every distance and the sun a lighter mesh. Split by district
    // so that a shadow or a window does not submit the whole plan.
    const blocks = new Map<string, Site[]>()
    for (const site of sites) {
      const key = Math.floor(site.centre.x / 96) + ',' + Math.floor(site.centre.z / 96)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(site)
    }
    const bounds = staticBatches()
    const shade = leafMaterial({ ...look, round: 0.62 })
    const shape = foliageGeometry(tree, species, 'boughs')
    const flecks = foliageGeometry(tree, species, 'shade')
    const limbs = woodGeometry(tree, 0.055, true)
    for (const group of blocks.values())
      for (const [g, m, layers] of [
        [limbs, bole, [reflectedCity, lampShadow]],
        [shape, shade, [reflectedCity]],
        [flecks, shade, [lampShadow]],
      ] as const) {
        const mesh = new T.InstancedMesh(g, m, group.length)
        group.forEach((site, i) => mesh.setMatrixAt(i, site.matrix))
        mesh.layers.disableAll()
        for (const layer of layers) mesh.layers.enable(layer)
        mesh.userData.customFinish = true
        mesh.castShadow = mesh.layers.isEnabled(lampShadow)
        mesh.receiveShadow = true
        mesh.renderOrder = 1
        mesh.name = 'Trees · mirror and shadow'
        bounds(mesh)
        scene.add(mesh)
      }
  }

  const advance = (
    seconds: number,
    eye: T.Vector3,
    frustum: T.Frustum,
    hidden?: (bounds: T.Box3) => boolean,
  ) => {
    clock.value = seconds
    showGardens(eye)
    // Judge distance by apparent size, so a long lens or an enlarged
    // plate gets the detail its magnification shows.
    const field = Math.PI - frustum.planes[2].normal.angleTo(frustum.planes[3].normal)
    const zoom = T.MathUtils.clamp(Math.tan(field / 2) / Math.tan((27.5 * Math.PI) / 180), 0.12, 1.4)
    const distanceTo = (box: T.Box3, centre: T.Vector3) => {
      if (!frustum.intersectsBox(box) || hidden?.(box)) return -1
      const reach = 0.5 * (box.max.x - box.min.x)
      const away = Math.hypot(eye.x - centre.x, eye.z - centre.z) - reach
      return Math.max(0, Math.hypot(Math.max(0, away), Math.max(0, eye.y - box.max.y))) * zoom
    }
    if (showChestnuts) showChestnuts(distanceTo)
    for (const { sites, batches } of forms) {
      const counts = [0, 0, 0]
      const moved = [false, false, false]
      for (const { matrix, box, centre } of sites) {
        if (!frustum.intersectsBox(box) || hidden?.(box)) continue
        // Measure to the edge of the crown, where its closest leaves are.
        const reach = 0.5 * (box.max.x - box.min.x)
        const away = Math.hypot(eye.x - centre.x, eye.z - centre.z) - reach
        const high = Math.max(0, eye.y - box.max.y)
        const distance = Math.max(0, Math.hypot(Math.max(0, away), high)) * zoom
        for (const [i, { from, to }] of levels.entries()) {
          // Every shoot has one place in the order. As the eye retreats,
          // this level closes from the start and the next one opens.
          const opened = i ? T.MathUtils.clamp((distance - from) / (from * overlap), 0, 1) : 1
          const closed = T.MathUtils.clamp((distance - to) / (to * overlap), 0, 1) || 0
          if (opened <= 0 || closed >= 1) continue
          const { leaves, span, slots } = batches[i]
          const slot = counts[i]++
          if (slots[slot] !== matrix) {
            slots[slot] = matrix
            leaves.setMatrixAt(slot, matrix)
            moved[i] = true
          }
          const a = Math.fround(closed > 0 ? closed : -1),
            b = Math.fround(opened < 1 ? opened : 2)
          if (span.getX(slot) !== a || span.getY(slot) !== b) {
            span.setXY(slot, a, b)
            span.needsUpdate = true
          }
        }
      }
      for (const [i, { leaves, wood }] of batches.entries()) {
        wood.count = counts[i]
        leaves.count = counts[i] * leaves.instanceMatrix.meshPerAttribute
        leaves.visible = wood.visible = counts[i] > 0
        if (moved[i]) leaves.instanceMatrix.needsUpdate = wood.instanceMatrix.needsUpdate = true
      }
    }
  }
  return Object.assign(advance, { material })
}
