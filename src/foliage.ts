import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as T from 'three'
import { branchGeometry } from './treeGeometry.ts'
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
  const [atlas, blades, bark, surface] = await Promise.all([
    loader.loadAsync('./bridge/foliage.png?v=2'),
    loader.loadAsync('./bridge/blades.png'),
    loadBark(renderer),
    loader.loadAsync(new URL('./leafSurface.png', import.meta.url).href),
  ])
  atlas.colorSpace = blades.colorSpace = T.SRGBColorSpace
  return { atlas, blades, bark, surface }
}
export type FoliageTextures = Awaited<ReturnType<typeof foliageTexture>>
export type Planting = { x: number; z: number; height: number; angle: number; width: number }
export const treeForm = (angle: number) =>
  T.MathUtils.euclideanModulo(Math.floor((angle * 3) / (2 * Math.PI)), 3)
export const treeDepth = (angle: number) => 1 + 0.13 * Math.sin(angle * 5.8)
const reach = 48
const terminalID = 3,
  pinHeight = 6.4,
  terminalReach = 10
const terminalRange = '5.6,' + terminalReach.toFixed(1)
const up = new T.Vector3(0, 1, 0)
const radial = (a: number, r: number, dy: number) => new T.Vector3(r * Math.sin(a), dy, r * Math.cos(a))

type Joint = { matrix: T.Matrix4; id: number }
// A45420S and A45534 show irregular tiers above about a quarter clear trunk.
// The shape is an estimate of mature summer growth, not a species identification.
// The fine layer adds short forks whose bases stay attached during the fade.
function crown(form: number, joints: Joint[], fine = false) {
  const { vertex, wood, quad, pin, count, finish } = branchGeometry(fine ? 'fine' : 'core')
  // The laterally bent form branches at its upper leader. Other forms
  // retain the folded laterals that give the high tips volume in profile.
  const forkedLeader = form === 1
  const trunk = (y: number) =>
    form === 2
      ? new T.Vector3(0.062 * Math.sin(y * 2.35), y, 0.077 * y - 0.065 * Math.sin(y * 1.45))
      : form
        ? new T.Vector3(-0.062 * y + 0.115 * Math.sin(1.6 * y), y, 0.06 * Math.sin(y * 1.33))
        : new T.Vector3(0.057 * y + 0.083 * Math.sin(y * 1.18), y, 0.093 * Math.cos(y * 1.22))
  // Each spray is fixed in space, from attached stalk to drooping tips.
  // The normals follow the volume of the crown rather than the individual strips.
  function spray(
    p: T.Vector3,
    a: number,
    tilt: number,
    size: number,
    tile: number,
    roll: number,
    shape: 'flat' | 'folded' | 'splayed' = 'flat',
  ) {
    const folded = shape === 'folded'
    const forward = radial(a, Math.cos(tilt), Math.sin(tilt))
    const across = radial(a + Math.PI / 2, 1, 0).applyAxisAngle(forward, roll)
    const k = count()
    const near = !fine && p.y < pinHeight && size > 1.39
    if (near) {
      const matrix = new T.Matrix4()
        .makeBasis(across, new T.Vector3().crossVectors(forward, across), forward)
        .scale(new T.Vector3(size, size, size))
        .setPosition(p)
      joints.push({ matrix, id: joints.length % 3 })
    }
    // Broad lateral fans in the body of the crown turn into different
    // planes instead of hanging in tiers. The shoot above already has
    // the original, unturned branch basis. Both still start at p.
    // Preserve the tall leaders and upright shoots of the upper silhouette.
    const fan = tile === 0 && (p.y < 6.7 || (p.y < 7.8 && tilt < 0.25))
    const sweep = fan ? Math.cos(roll * 2.65 + form + 0.17 * a) : 0
    if (fan) across.applyAxisAngle(forward, 0.77 * sweep)
    const origin = tile === 1 ? 0.5 : 0,
      base = tile === 2 ? 0 : 0.5
    // Curve larger sprays along the stalk, and rotate their leaves
    // gradually about it. The tip hangs below the growing tangent.
    const curl = Math.sin(a * 1.71 - roll + form)
    const bow = 0.088 + 0.032 * curl
    // Tall and splayed sprays twist as a whole. Keep both triangles close
    // in slope so their leaves thin together at grazing incidence.
    const crest = !fine && (p.y >= 8.9 || shape === 'splayed')
    const drift = Math.sin(roll * 2.41 + a)
    const twist = (crest ? 0.055 : fan ? 0.25 : 0.34) * drift
    if (crest) across.applyAxisAngle(forward, 0.1 * drift)
    const turn = new T.Vector3().crossVectors(forward, across)
    // Arch the long sprays outwards, choosing the upper side except on
    // nearly vertical fans. Shorter laterals reach out from the crook.
    const camber = fan ? 0.115 * (turn.y < -0.22 ? -1 : 1) : 0.045 * curl
    const growth = forward.clone()
    if (fan) {
      growth.y += 0.084
      if (!folded) growth.addScaledVector(turn, -0.105 * sweep)
    }
    // Bound the combined bend. When vertical lift reinforces camber, the
    // two halves of the same fan can meet at a crease of over 50 degrees.
    const arch = turn.multiplyScalar(camber).addScaledVector(up, bow)
    if (folded && fan) arch.clampLength(0, 0.1)
    if (folded && crest) arch.clampLength(0, 0.03)
    // The stem meets the bottom row of each atlas cell at (258, 17).

    const stations = folded ? [0, 0.52, 1] : [0, 1]
    for (let j = 0; j < stations.length; j++) {
      const t = stations[j]
      const center = p.clone().addScaledVector(growth, t * size * 0.952)
      const side = across.clone().applyAxisAngle(forward, twist * t)
      const arc = t * (0.914 - t)
      if (folded) center.addScaledVector(arch, 4 * arc * size)
      const tangent = growth.clone()
      if (folded) tangent.addScaledVector(arch, 4 * (0.914 - 2 * t))
      if (folded || fan) tangent.normalize()
      for (const sign of [-1, 1]) {
        const q = center.clone().addScaledVector(side, sign * size * 0.417)
        if (t > 0 && q.y < 3.65) q.y = 3.65 - 0.32 * (3.65 - q.y)
        const n = q
          .clone()
          .sub(up.clone().multiplyScalar(6.1))
          .normalize()
          .addScaledVector(tangent, 0.32)
          .addScaledVector(up, 0.27)
          .normalize()
        const open = Math.min(1, Math.hypot(q.x, q.z, 1.14 * (q.y - 6.05)) * 0.213)
        vertex(
          q,
          n,
          origin + 0.2515 + 0.242 * sign,
          base + 0.0165 + 0.477 * t,
          0.12 + 0.46 * open + 0.27 * t + 0.13 * tangent.y,
          t * (tile === 2 ? 1 : 0.81),
          near ? p : undefined,
        )
      }
      const i = k + 2 * j
      if (j) quad(i - 2, i, i - 1, i + 1)
    }
  }
  const bole = [-0.13, 0.12, 0.39, 0.94, 1.97, 2.84, 3.58, 5.85, 9.12].map(trunk)
  if (!fine) {
    wood(bole, [0.62, 0.424, 0.32, 0.273, 0.246, 0.232, 0.197, 0.138, 0.028], 10)
  }
  for (let i = 0; i < 10; i++) {
    const a = 2.4 * i + form * 0.64 * Math.sin(i * 2.24),
      y = 2.68 + 0.445 * i + 0.27 * Math.sin(form * 2.4 + i * 1.79)
    const upper = bole.findIndex((p) => p.y >= y)
    const l = bole[upper - 1],
      h = bole[upper]
    const root = l.clone().lerp(h, (y - l.y) / (h.y - l.y)),
      span = 1.91 + 0.43 * Math.sin(i * 1.75 + form * 2.22) - 0.75 * (i / 10) ** 3
    const elbow = trunk(y + 1.11).add(
      radial(
        a + 0.22 - 0.43 * Math.sin(form * 1.69),
        span * (0.43 + 0.11 * Math.cos(i * 1.37 + form * 1.71)),
        0.306 * Math.cos(i * 2.76 + form * 2.09),
      ),
    )
    const tip = trunk(y + 1.84).add(radial(a, span, 0.31 * Math.cos(i * 4.3)))
    const forkLoc = (j: number) => 0.35 * (1 + Math.cos(i * 1.73 + j * 4.62 + form * 1.77))
    // Keep the two laterals on the original straight part of the arm.
    const room = Math.min(forkLoc(0), forkLoc(2))
    const round = i < 2 && room > 0.1
    const crook = () =>
      root
        .clone()
        .lerp(elbow, 0.33)
        .add(radial(a + 0.96 * Math.cos(form + 2.73 * i), 0.087, 0.062 * Math.sin(2.53 * i)))
    if (!fine && !round) {
      if (i < 2) {
        // Chamfer before the first attached twig, preserving all lateral axes.
        const bend = crook()
        const below = elbow.clone().lerp(bend, 0.32)
        const above = elbow.clone().lerp(tip, 0.14)
        wood([root, bend, below, above, tip], [0.145, 0.166, 0.106, 0.079, 0.036], 4, true)
      } else if (i === 2) wood([root, crook(), elbow, tip], [0.117, 0.142, 0.084, 0.036], 4, true)
      else wood([root, elbow, tip], [0.147 - 0.006 * i, 0.081, 0.034], 3)
    }
    // Three permanent forks carry uneven groups of foliage. Each finer twig
    // folds into its own support at distance, leaving the outer sprays in place.
    for (let j = 0; j < 3; j++) {
      const t = i * 1.73 + j * 4.62 + form * 1.77
      const angle = a + (j - 1.25) * 1.72 + 0.43 * Math.cos(i * 1.31 + j + form * 2.7)
      const tilt = 0.168 + 0.028 * i + 0.55 * Math.sin(t)
      const roll = 1.29 * Math.cos(j * 4.2 + i * 0.4 + form * 2.3)
      const len = 0.77 + 0.19 * Math.sin(t * 2.26)
      const start = tip.clone().lerp(elbow, j === 1 ? 0 : forkLoc(j))
      pin.copy(start).add(radial(angle, Math.cos(tilt) * len, Math.sin(tilt) * len))
      if (!fine) {
        if (j === 1 && round) {
          // Reserve a short chamfer under the final fork. The lateral on
          // this shoot starts no earlier than .48 along its old tangent.
          const eased = tip.clone().lerp(elbow, Math.min(room * 0.78, 0.18))
          const after = tip.clone().lerp(pin, 0.34)
          wood(
            [root, crook(), elbow, eased, after, pin],
            [0.145, 0.164, 0.084, 0.052, 0.034, 0.012],
            4,
            true,
          )
        } else wood([start, pin], [0.044, 0.012], 3)
        const extent = 2.96 - len + 0.23 * Math.sin(t * 0.79)
        const paired = (!forkedLeader || i < 8) && j !== 0
        if (paired && pin.y > 6.65 && tilt < 0) {
          // Outward growing branches carry an opening lateral instead of
          // a broad bent fan. Both stems remain on the same woody segment.
          spray(pin, angle + 0.13, tilt + 0.14, extent * 0.84, 0, roll + 0.26, 'splayed')
          spray(
            pin.clone().lerp(start, 0.37),
            angle - 0.25,
            tilt + 0.39,
            extent * 0.8,
            1,
            roll - 1.23,
            'splayed',
          )
        } else spray(pin, angle, tilt, extent, 0, roll, paired ? 'folded' : 'flat')
        // Grow the lateral partway down its own supporting twig.
        const lateral = j === 2 || i < 8 ? 1 : 0
        const collar = pin.clone().lerp(start, lateral * 0.52 * (0.52 + 0.48 * Math.sin(t * 2.17)))
        // Strong forks carry an ascending fan. Shoots on the underside
        // turn wider and sag a little toward the neighbouring branch.
        const lift = Math.sin(t * 2.73 + form)
        spray(
          collar,
          angle + 1.31 - 0.2 * lift,
          tilt + 0.236 + 0.17 * lift - (0.116 + lateral * 0.114) * Math.cos(t * 1.53),
          2.04 + 0.24 * Math.cos(t * 1.824),
          0,
          roll + 1.55,
        )
        if (j === 1 && i % 3 === 0) spray(pin, angle - 1.16, tilt - 0.34, 2.01, 1, roll - 0.87)
      } else {
        // Stagger the two low forks along the parent instead of sending
        // four shoots out of one point. The final straight part of the
        // chamfered limb extends 66% of the way back to start.
        const origin = pin.clone()
        for (const side of [-1, 1]) {
          // Short, irregular terminal forks keep the tips close to the
          // supporting branch and break up long parallel strips.
          const phase = t * 2.79 + side * 1.83
          if (origin.y < pinHeight) {
            const setback = (side < 0 ? 0.5 : 0.2) * (0.89 + 0.11 * Math.cos(phase))
            // Keep both joints in the original height class for retirement.
            const limit = start.y < pinHeight ? 1 : (pinHeight - origin.y) / (start.y - origin.y)
            pin.copy(origin).lerp(start, setback * limit)
          }
          const az = angle + side * (0.78 + 0.29 * Math.sin(phase) + (pin.y < pinHeight ? 0.04 : 0))
          const forkScale = 0.78 + 0.18 * Math.cos(phase * 1.26)
          const branchRoll = roll + 0.8 * Math.cos(phase * 2.37) + 0.6 * Math.sin(phase)
          const slope = tilt * (1 - 0.53 * Math.sin(t * 1.71)) + 0.28 * side * Math.cos(t * 2.02) - 0.11
          const fork = pin
            .clone()
            .add(radial(az, Math.cos(slope) * forkScale, Math.sin(slope) * forkScale))
          // Match the exact direction and length of the first twig. Both
          // this shoot and its retiring fork contract about the same pin.
          if (pin.y < pinHeight) {
            const stem = fork.clone().sub(pin).normalize()
            const x = radial(az + Math.PI / 2, 1, 0).applyAxisAngle(stem, branchRoll)
            const matrix = new T.Matrix4()
              .makeBasis(x, new T.Vector3().crossVectors(stem, x), stem)
              .scale(new T.Vector3(1, 1, forkScale / 0.8))
              .setPosition(pin)
            joints.push({ matrix, id: terminalID })
          }
          const end = fork
            .clone()
            .add(radial(az + 0.35 * side, Math.cos(slope) * 0.35, Math.sin(slope - 0.19) * 0.35))
          wood([pin, fork, end], [0.015, 0.01, 0.004], 3)
          spray(fork, az, slope + 0.13, 1.25, 1, -branchRoll, 'folded')
          spray(fork, az + side * 0.72, slope - 0.47, 1.02, 1, branchRoll + 0.74)
          spray(end, az + side * 0.24, slope + 0.27, 0.851, 2, branchRoll - 0.53)
          spray(end, az - side * 0.41, slope - 0.19, 0.753, 2, branchRoll + 1.06)
        }
      }
    }
  }
  if (!fine) {
    // Spread the formerly coincident terminal sprays down the live leader.
    // Only the final shoot follows the tip; shorter laterals fill the shoulder.
    const top = bole.at(-1)!
    for (let q = 0; q < 9; q++) {
      const p = top.clone().lerp(bole.at(-2)!, q < 4 ? 0.58 - 0.154 * q : 0.004 * (8 - q) ** 3)
      const a = q * 2.4 + form
      const tilt = 0.235 + 0.12 * q + 0.125 * (1 - q / 8) + 0.25 * Math.sin(2.73 * q + form)
      const scale = 1.96 + 0.27 * Math.sin(q * 2.04) + 0.1 * (1 - q / 8)
      const roll = q * 1.35 + 0.53
      // The long ascending leader carries a second splayed lateral.
      // Spend four paired upper faces on a tapered shoot and its leaves.
      if (forkedLeader && q === 7) {
        const shoot = p.clone().addScaledVector(radial(a, Math.cos(tilt), Math.sin(tilt)), 0.14 * scale)
        wood([p, shoot], [0.019, 0.007], 3)
        spray(shoot, a, tilt, scale * 0.85, 0, roll)
        spray(p.lerp(shoot, 0.52), a - 1.01, tilt - 0.32, scale * 0.82, 0, roll + 1.55)
      } else spray(p, a, tilt, scale, 0, roll)
    }
  }

  return finish()
}
export function foliageMaterial(atlas: T.Texture, clock: { value: number }) {
  const material = new T.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    roughness: 0.93,
    side: T.DoubleSide,
    alphaTest: 0.34,
  })
  // Only a camera that receives the new twig layer can release its
  // matching full crown. Preserve all mirror and baked probe branches.
  const showTwigs = { value: 0 }
  material.onBeforeRender = (_renderer, _scene, camera) => {
    showTwigs.value = Number(camera.layers.isEnabled(closeCity))
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.showTwigs = showTwigs
    shader.uniforms.summerTime = clock
    shader.vertexShader =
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
    float fold=smoothstep(23.,${reach.toFixed(1)},distance(cameraPosition,root));
    transformed -= bend.xyz*fold;
    float flutter=1.;
    #ifdef LOWER
      vec3 point = (instanceMatrix * vec4(position-fromStem,1.)).xyz;
      float k = showTwigs*(1.-smoothstep(7.8,15.,distance(cameraPosition,point)));
      float scale = sqrt(1.-k*(1.-.15*.15));
      transformed -= fromStem*(1.-scale);
      if(dot(fromStem,fromStem)>.00001) flutter=scale;
    #endif
    // Fine wood and its four cards yield area to one rooted shoot.
    // Shared static potted sprays have zero offset from their anchor.
    #if !defined(LOWER) && !defined(DETAILS)
      vec3 pin=position-bend.xyz;
      if (pin.y<${pinHeight} && any(notEqual(bend.xyz, vec3(0.)))) {
        float d=distance(cameraPosition,(instanceMatrix*vec4(pin,1.)).xyz);
        flutter=sqrt(smoothstep(${terminalRange},d));
        transformed -= bend.xyz * (1.-flutter);
      }
    #endif
    #ifdef DETAILS
      #ifdef TERMINAL
        flutter=sqrt(1.-smoothstep(${terminalRange},distance(cameraPosition,root)));
      #else
        flutter=sqrt(1.-smoothstep(9.4,16.,distance(cameraPosition,root)));
      #endif
      transformed *= flutter;
    #endif
    if(bend.w>0. && summerTime>0.) {
      vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
      float phase=dot(world.xz,vec2(.18,-.07))+.79*summerTime;
      float gust=.14+.86*smoothstep(.42,1.42,sin(phase)+.52*sin(phase*1.43+world.z*.08));
      float sway=mix(1.,1.-fold,step(.001,length(bend.xyz)))*smoothstep(0.,.7,summerTime)*gust*(.043+.018*sin(phase*3.8+world.y)+.009*sin(7.3*summerTime+world.z*4.2));
      vec3 drift=vec3(-.93,.23*sin(world.x*3.+phase*5.),.36)*sway*bend.w*flutter;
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
        #include <map_fragment>
      #endif`,
      )
      .replace(
        '#include <alphatest_fragment>',
        `
    bool leaf = vMapUv.y>.5 || vMapUv.x<.5;
    vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
    float ratio=abs(du.x*dv.y-du.y*dv.x)/max(1e-14,dot(du,du)+dot(dv,dv));
    #ifdef DETAILS
      // A solitary blade can turn almost edge-on. Thinning it as early
      // as a whole cluster erases the final leaf from its twig.
      if(leaf) diffuseColor.a*=smoothstep(.018,.065,ratio);
      diffuseColor.a = smoothstep(.06,.66,diffuseColor.a);
      if(diffuseColor.a==0.) discard;
    #else
      if(leaf) diffuseColor.a*=smoothstep(.115,.286,ratio);
      #include <alphatest_fragment>
    #endif`,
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
        #else
          #include <normal_fragment_maps>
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
        float back = max(0., -dot(normal, directLight.direction));
        float view = max(0., -dot(geometryViewDir, directLight.direction));
        float lobe = back*(.045+.086*view*view);
        reflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.17,1.,.55)*directLight.color*lobe;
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
        float coat = (.047 + .114*grazing*grazing)*mix(.40,1.,vColor.g);
        #if defined(DETAILS) && defined(USE_NORMALMAP)
          coat *= 0.90*clamp(1. + 1.9*(.37 + leafRoughening - roughnessFactor),.65,1.35);
        #endif
        // Reuse the blurred sky environment, with no new lookup.
        incoming += .31 * iblIrradiance;
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, incoming*RECIPROCAL_PI, coat);
      }
    #endif
    #ifdef USE_COLOR_ALPHA
      // Keep a diffuse floor for interreflection and scattered light.
      // The exposed rim previously shared the same shade as the interior.
      float access = .44 + .94*vColor.a;
      reflectedLight.indirectDiffuse *= access;
      reflectedLight.indirectSpecular *= access;
    #endif`,
      )
  }
  return material
}

export function grove(
  scene: T.Scene,
  { atlas, blades: bladeAtlas, bark, surface }: FoliageTextures,
  trees: Planting[],
  decorate?: (scene: T.Scene, material: T.MeshStandardMaterial, trunk: T.MeshStandardMaterial) => void,
) {
  const clock = { value: 0 }
  const material = foliageMaterial(atlas, clock)
  function batch(shape: T.BufferGeometry, count: number) {
    const mesh = new T.InstancedMesh(shape, material, count)
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.renderOrder = 1
    scene.add(mesh)
    return mesh
  }
  const trunk = foliageMaterial(atlas, clock)
  trunk.normalMap = bark
  trunk.defines = { ...trunk.defines, LOWER: 1 }
  decorate?.(scene, material, trunk)
  const blades = foliageMaterial(bladeAtlas, clock)
  blades.alphaToCoverage = true
  blades.normalMap = surface
  blades.defines = { ...blades.defines, DETAILS: 1 }
  const terminal = foliageMaterial(bladeAtlas, clock)
  terminal.alphaToCoverage = true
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
  const layers = [0, 1, 2].map((form) => {
    const rows = trees.filter((t) => treeForm(t.angle) === form)
    const joints: Joint[] = []
    const skeleton = crown(form, joints),
      shoots = crown(form, joints, true)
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
