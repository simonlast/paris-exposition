import sky from './treeSky.json' with { type: 'json' }
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as T from 'three'
import { branchGeometry, packCanopy } from './treeGeometry.ts'
import { treeTemplate, type Joint, terminalID, pinHeight } from './treeTemplate.ts'
import { shootGeometry, terminalGeometry } from './treeShoots.ts'
import { closeCity } from './kit.ts'
import { staticBatches } from './renderer/staticBatches.ts'

// The scan stores tangent XY, relative colour and roughness in one UASTC
// texture. Start the decoder alongside its data and release its worker
// even when a different asset fails to load.
async function loadBark(renderer: T.WebGLRenderer) {
  const loader = new KTX2Loader().detectSupport(renderer)
  try {
    const [init, scan] = await Promise.allSettled([
      loader.init(),
      loader.loadAsync('./bridge/bark.ktx2'),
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
  const loader = new T.TextureLoader()
  // Trilinear filtering keeps narrow leaves stable at grazing angles.
  const [atlas, blades, bark, slopes, surface] = await Promise.all([
    loader.loadAsync('./bridge/foliage.png?v=3'),
    loader.loadAsync('./bridge/blades.png'),
    loadBark(renderer),
    loader.loadAsync(new URL('./sprays.png', import.meta.url).href),
    loader.loadAsync(new URL('./leafSurface.png', import.meta.url).href),
  ])
  atlas.colorSpace = blades.colorSpace = T.SRGBColorSpace
  return { atlas, blades, bark, slopes, surface }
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
}
export const treeForm = (angle: number) =>
  T.MathUtils.euclideanModulo(Math.floor((angle * 3) / (2 * Math.PI)), 3)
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
      if (any(notEqual(bend.xyz,vec3(0.))) && position.y-bend.y<${pinHeight}) treeCover=.77;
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

// Extra drooping sprays on the massed plantings. A short terminal
// grows from the middle of the fine pin, the other sprays from the
// established end of each branch. Different planes avoid holes when
// looking along the face of the permanent leaf clusters.
function undersides(joints: Joint[]) {
  const { vertex, quad, count, finish, pin } = branchGeometry('fine')
  const up = new T.Vector3(0, 1, 0)
  for (const [i, { id, matrix }] of joints.entries()) {
    const tip = id === terminalID
    const root = new T.Vector3(0, 0, tip ? 0.57 : 0).applyMatrix4(matrix)
    if (root.y > 5.4) continue
    const forward = new T.Vector3(0, 0, 1).transformDirection(matrix)
    const tangent = new T.Vector3(1, 0, 0).transformDirection(matrix)
    const angle = 2.4 * i
    tangent.applyAxisAngle(forward, angle)
    const size = (tip ? 0.94 : 1.32) * 1.08 * (1 + 0.18 * Math.cos(angle))
    const side = tangent.clone().applyAxisAngle(forward, 1.12)
    const drift = Math.cos(2.7 * i)
    const axis = forward.clone().addScaledVector(side, 0.32 * drift)
    axis.y -= 0.25
    axis.normalize()
    const origin = i % 3 === 0 ? 0.5 : 0,
      v0 = i % 3 === 2 ? 0 : 0.5
    const start = count()
    for (const t of [0, 0.49, 1]) {
      const p = root.clone().addScaledVector(axis, t * size)
      p.addScaledVector(up, size * t * (0.8 - t) * 0.38)
      const spread = tangent.clone().applyAxisAngle(axis, 0.29 * t * drift)
      for (const sign of [-1, 1]) {
        const q = p.clone().addScaledVector(spread, sign * 0.39 * size)
        const n = q.clone().addScaledVector(up, -5.67).normalize().addScaledVector(axis, 0.35)
        n.addScaledVector(up, 0.26 + 0.4 * t).normalize()
        // No relative offset from a replacement shoot on this layer.
        pin.copy(q)
        vertex(
          q,
          n,
          origin + 0.2515 + 0.242 * sign,
          v0 + 0.0165 + 0.477 * t,
          0.43 + 0.24 * t + 0.08 * drift,
          t * 0.68,
        )
      }
    }
    for (const k of [start, start + 2]) quad(k, k + 2, k + 1, k + 3)
  }
  return finish()
}

export function grove(
  scene: T.Scene,
  { atlas, blades: bladeAtlas, bark, slopes, surface }: FoliageTextures,
  trees: Planting[],
  decorate?: (scene: T.Scene, material: T.MeshStandardMaterial, trunk: T.MeshStandardMaterial) => void,
) {
  const clock = { value: 0 }
  const material = foliageMaterial(atlas, clock, slopes)
  function batch(shape: T.BufferGeometry, count: number) {
    const mesh = new T.InstancedMesh(shape, material, count)
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.renderOrder = 1
    scene.add(mesh)
    return mesh
  }
  const trunk = foliageMaterial(atlas, clock, slopes)
  material.normalMap = slopes
  trunk.normalMap = bark
  trunk.defines = { ...trunk.defines, LOWER: 1 }
  decorate?.(scene, material, trunk)
  const blades = foliageMaterial(bladeAtlas, clock)
  blades.normalMap = surface
  blades.defines = { ...blades.defines, DETAILS: 1 }
  // These plantings carry individual leaves at every distance. Compose
  // the fixed branch transforms once and size each batch from its census.
  const size = new T.Vector3().setScalar(0.86)
  const sources = [0, 1, 2, terminalID].map((id) => ({
    shape: id === terminalID ? terminalGeometry() : shootGeometry(id),
    entries: [] as { matrix: T.Matrix4; box: T.Box3 }[],
    unders: undefined,
  }))
  const exposure = atob(sky.exposure)
  let offset = 0
  function light(g: T.BufferGeometry) {
    offset = packCanopy(g, exposure, offset)
    return g
  }
  const layers = [0, 1, 2].map((form) => {
    const rows = trees.filter((t) => treeForm(t.angle) === form)
    const joints: Joint[] = []
    const skeleton = light(treeTemplate(form, joints)),
      shoots = light(treeTemplate(form, joints, true))
    const unders = undersides(joints)
    const blocks = new Map<string, T.Matrix4[]>()
    const bounds = staticBatches()
    const sites = rows.map(({ x, z, height, width, angle, garden, lean }) => {
      const h = height / 12
      const m = new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(h * width, h, h * treeDepth(angle)))
      if (lean) m.premultiply(new T.Matrix4().makeRotationZ(lean))
      m.setPosition(x, 0, z)
      if (garden) {
        for (const { id, matrix: local } of joints) {
          const source = sources[id]
          const matrix = new T.Matrix4().multiplyMatrices(m, local).scale(size)
          const box = source.shape.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(0.1)
          source.entries.push({ matrix, box })
        }
      }
      const key = Math.floor(x / 224) + ',' + Math.floor(z / 224)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(m)
      return {
        matrix: m,
        box: shoots.boundingBox!.clone().union(unders.boundingBox!).applyMatrix4(m),
        garden,
      }
    })
    // Keep the core, including its cutout shadows, visible to every camera.
    for (const instances of blocks.values()) {
      const mesh = batch(skeleton, instances.length)
      instances.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.material = trunk
      mesh.castShadow = true
      bounds(mesh)
    }
    // Keep ordinary sites first so the side shoots can share this matrix buffer.
    return {
      shape: shoots,
      entries: sites.sort((a, b) => Number(!!a.garden) - Number(!!b.garden)),
      unders,
    }
  })
  if (offset !== exposure.length) throw Error('Rebake trees with node tools/crownSky.mjs')
  // Only the eye sees extra foliage. Cull shoots by their complete
  // wind-padded bounds, even when the parent branch is out of frame.
  const batches = [...layers, ...sources].map((layer, i) => {
    const { shape, entries } = layer
    const mesh = batch(shape, entries.length)
    if (i >= layers.length) mesh.material = blades
    if (i - layers.length === terminalID) mesh.name = 'Terminal leaves'
    mesh.layers.set(closeCity)
    mesh.frustumCulled = false
    // Three uses the sphere to sort opaque draws even with culling off.
    // A lazily computed sphere would remember only the first visible subset
    // and change which leaf wins a depth tie in later photographs.
    const extent = new T.Box3()
    for (const entry of entries) extent.union(entry.box)
    mesh.boundingSphere = extent.getBoundingSphere(new T.Sphere())
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    let extra: T.InstancedMesh | undefined
    if (layer.unders) {
      extra = batch(layer.unders, 0)
      extra.layers.set(closeCity)
      extra.name = 'Lower lateral sprays'
      extra.frustumCulled = false
      extra.instanceMatrix = mesh.instanceMatrix
      extra.boundingSphere = mesh.boundingSphere
    }
    // Wind moves vertices in the shader. Each planting transform is immutable,
    // so a slot still holds the right matrix even after a shorter draw.
    return { mesh, entries, extra, slots: new Array<T.Matrix4>(entries.length) }
  })
  const advance = (
    seconds: number,
    _eye: T.Vector3,
    frustum: T.Frustum,
    hidden?: (bounds: T.Box3) => boolean,
  ) => {
    clock.value = seconds
    for (const { mesh, entries, extra, slots } of batches) {
      let changed = false
      mesh.count = 0
      if (extra) extra.count = 0
      for (const entry of entries) {
        if (!frustum.intersectsBox(entry.box) || hidden?.(entry.box)) continue
        const slot = mesh.count++
        if (slots[slot] !== entry.matrix) {
          mesh.setMatrixAt(slot, entry.matrix)
          slots[slot] = entry.matrix
          changed = true
        }
        if (extra && !('garden' in entry && entry.garden)) extra.count++
      }
      if (extra) extra.visible = extra.count > 0
      mesh.visible = mesh.count > 0
      if (changed) mesh.instanceMatrix.needsUpdate = true
    }
  }
  return Object.assign(advance, { material })
}
