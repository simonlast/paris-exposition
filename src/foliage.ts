import sky from './treeSky.json' with { type: 'json' }
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as T from 'three'
import { packCanopy } from './treeGeometry.ts'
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
export type Planting = { x: number; z: number; height: number; angle: number; width: number }
export const treeForm = (angle: number) =>
  T.MathUtils.euclideanModulo(Math.floor((angle * 3) / (2 * Math.PI)), 3)
export const treeDepth = (angle: number) => 1 + 0.13 * Math.sin(angle * 5.8)
const reach = 48
const terminalReach = 10
const terminalRange = '5.6,' + terminalReach.toFixed(1)
export function foliageMaterial(atlas: T.Texture, clock: { value: number }, slopes?: T.Texture) {
  const material = new T.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    roughness: 0.93,
    side: T.DoubleSide,
    alphaTest: 0.34,
    alphaToCoverage: true,
  })
  // Only a camera that receives the new twig layer can release its
  // matching full crown. Preserve all mirror and baked probe branches.
  const showTwigs = { value: 0 }
  material.onBeforeRender = (_renderer, _scene, camera) => {
    showTwigs.value = Number(camera.layers.isEnabled(closeCity))
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sprayNormal = { value: slopes }
    shader.uniforms.showTwigs = showTwigs
    shader.uniforms.summerTime = clock
    shader.fragmentShader = 'varying float treeCover; varying float farCover;\n' + shader.fragmentShader
    shader.fragmentShader = 'uniform sampler2D sprayNormal;\n' + shader.fragmentShader
    shader.vertexShader =
      'varying float treeCover; varying float farCover;\n' +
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
    vec3 root=instanceMatrix[3].xyz;

    farCover = 1.;
    treeCover = 1.;
    #ifdef LOWER
      if (showTwigs>0.) {
        if (any(notEqual(fromStem, vec3(0.)))) {
          vec3 point=(instanceMatrix * vec4(position-fromStem,1.)).xyz;
          treeCover=smoothstep(7.8,15.,distance(cameraPosition,point));
        }
      }
    #elif defined(DETAILS)
      #ifdef TERMINAL
        treeCover=1.-smoothstep(${terminalRange},distance(cameraPosition,root));
      #else
        treeCover=1.-smoothstep(9.4,16.,distance(cameraPosition,root));
      #endif
      // Each scanned blade retires as a unit. Order blades by stem and
      // atlas cell. Their common support remains until the last blades go.
      vec2 cell=floor(uv*6.);
      float order=uv.x<.5 ? fract(dot(cell,vec2(.281,.597))+dot(root.xz,vec2(.391,.473))) : 0.;
      const float span=0.6;
      float start=order*(1.-span);
      treeCover=smoothstep(start,start+span,treeCover);
    #else
      if(any(notEqual(bend.xyz,vec3(0.)))){
        farCover=1.-smoothstep(23.,${reach.toFixed(1)},distance(cameraPosition,root));
        vec3 pin=position-bend.xyz;
        if (pin.y<${pinHeight}) {
          float d=distance(cameraPosition,(instanceMatrix*vec4(pin,1.)).xyz);
          treeCover*=smoothstep(${terminalRange},d);
        }
      }
    #endif
    if(bend.w>0. && summerTime>0.) {
      vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
      float phase=dot(world.xz,vec2(.18,-.07))+.79*summerTime;
      float gust=.14+.86*smoothstep(.42,1.42,sin(phase)+.52*sin(phase*1.43+world.z*.08));
      float sway=smoothstep(0.,.7,summerTime)*gust*(.043+.018*sin(phase*3.8+world.y)+.009*sin(7.3*summerTime+world.z*4.2));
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
      if (treeCover * farCover <= 0.) discard;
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
        #include <map_fragment>
      #endif`,
      )
      .replace(
        '#include <alphatest_fragment>',
        `
    bool leaf = vMapUv.y>.5 || vMapUv.x<.5;
    vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
    float ratio=abs(du.x*dv.y-du.y*dv.x)/max(1e-14,dot(du,du)+dot(dv,dv));
    // Retire the edges of a spray before the stalk. Keep coverage fixed
    // in leaf coordinates so no dithering pattern follows the viewer.
    float treeFactor=treeCover;
    const float span=0.6;
    #ifdef DETAILS
      // A solitary blade can turn almost edge-on. Thinning it as early
      // as a whole cluster erases the final leaf from its twig.
      if(leaf) diffuseColor.a*=smoothstep(.018,.065,ratio);
      diffuseColor.a = smoothstep(0.03,0.33,diffuseColor.a);
    #else
      if(leaf) diffuseColor.a*=smoothstep(.115,.286,ratio);
      float edge = diffuseColor.a;
      diffuseColor.a=smoothstep(0.11,0.42,edge);
      float order=.5*(1.-edge)+.5*fract(vMapUv.y*2.);
      if(leaf) treeFactor=smoothstep(order*(1.-span),order*(1.-span)+span,treeCover);
    #endif
    diffuseColor.a *= treeFactor*farCover*(1.+(1.-farCover)*(1.-2.*vMapUv.y));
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
  const terminal = foliageMaterial(bladeAtlas, clock)
  terminal.normalMap = surface
  terminal.defines = { ...terminal.defines, DETAILS: 1, TERMINAL: 1 }
  // One extra draw for all terminal forks within 10 m. The three
  // larger templates retain their existing 16 m radius and capacity.
  const templates = [0, 1, 2, terminalID].map((f) => {
    const tip = f === terminalID
    const mesh = batch(tip ? terminalGeometry() : shootGeometry(f), tip ? 160 : 128)
    mesh.layers.set(closeCity)
    mesh.frustumCulled = false
    mesh.material = tip ? terminal : blades
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return mesh
  })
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
    const blocks = new Map<string, T.Matrix4[]>()
    const bounds = staticBatches()
    const sites = rows.map(({ x, z, height, width, angle }) => {
      const h = height / 12
      const m = new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(h * width, h, h * treeDepth(angle)))
        .setPosition(x, 0, z)
      const key = Math.floor(x / 224) + ',' + Math.floor(z / 224)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(m)
      return { m, box: shoots.boundingBox!.clone().applyMatrix4(m) }
    })
    // Keep the core, including its cutout shadows, visible to every camera.
    for (const instances of blocks.values()) {
      const mesh = batch(skeleton, instances.length)
      instances.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.material = trunk
      mesh.castShadow = true
      bounds(mesh)
    }
    const fine = batch(shoots, rows.length)
    fine.layers.set(closeCity)
    fine.frustumCulled = false
    fine.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return { fine, sites, joints }
  })
  if (offset !== exposure.length) throw Error('Rebake trees with node tools/crownSky.mjs')
  const joint = new T.Matrix4(),
    loc = new T.Vector3(),
    bound = new T.Box3()
  const advance = (seconds: number, eye: T.Vector3, frustum: T.Frustum) => {
    clock.value = seconds
    for (const mesh of templates) mesh.count = 0
    for (const { fine, sites, joints } of layers) {
      fine.count = 0
      for (const { m, box } of sites) {
        const dx = m.elements[12] - eye.x,
          dz = m.elements[14] - eye.z
        if (dx * dx + dz * dz + eye.y * eye.y < reach * reach) {
          if (frustum.intersectsBox(box)) fine.setMatrixAt(fine.count++, m)
          // Test each stem independently of the fine-layer frustum.
          // The shoot census bounds each horizontal offset below 8 m.
          if (dx * dx + dz * dz > 24 * 24) continue
          for (const entry of joints) {
            joint.multiplyMatrices(m, entry.matrix)
            loc.setFromMatrixPosition(joint)
            const range = entry.id === terminalID ? terminalReach : 16
            if (loc.distanceToSquared(eye) >= range * range) continue
            const mesh = templates[entry.id]
            bound.copy(mesh.geometry.boundingBox!).applyMatrix4(joint).expandByScalar(0.1)
            if (!frustum.intersectsBox(bound)) continue
            if (mesh.count >= mesh.instanceMatrix.count)
              throw Error('Shoot density exceeds tree batch capacity')
            mesh.setMatrixAt(mesh.count++, joint)
          }
        }
      }
      fine.visible = fine.count > 0
      if (fine.visible) fine.instanceMatrix.needsUpdate = true
    }
    for (const mesh of templates) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
  return Object.assign(advance, { material })
}
