import { southTurn } from '../bridgeSurvey.ts'
import * as T from 'three'
import type { Match } from '../matches'
import { eastApron, northApron, westApron, type View } from '../model.ts'

// A single cached map. Its origin moves in blocks of 128 / 256 texels
// (1024 / 2048 maps), always along the light's axes. The fractional UV of
// every stationary receiver therefore survives a move, even on a diagonal.
const street = 48,
  aerial = 192
const fadeEnd = 38 / (2 * street)

// Three copies the colour map onto the depth draw. Opaque solid casters
// don't sample it. Match this hook when preparing the programs below.
const omitOpaqueMap: T.Mesh['onBeforeShadow'] = (_renderer, _scene, _eye, _sun, _geometry, depth) => {
  if (depth instanceof T.MeshDepthMaterial && depth.alphaTest === 0 && !depth.alphaHash) depth.map = null
}

// compileAsync on the colour scene omits Three's shadow materials. Both
// ordinary and instanced casters can first enter the sun's frustum during
// a walk. Prepare one representative per depth shader with the real lights.
// The temporary meshes share attributes, never enter the scene or draw.
export function prepareCasterPrograms(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  const variants = new Set<string>()
  const group = new T.Group()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !mesh.castShadow) return
    const m = mesh.material
    if (!(m instanceof T.MeshStandardMaterial)) return
    const instanced = mesh instanceof T.InstancedMesh
    const side =
      m.shadowSide ??
      (m.side === T.DoubleSide ? T.DoubleSide : m.side === T.BackSide ? T.FrontSide : T.BackSide)
    const alphaTest = m.alphaToCoverage ? 0.5 : m.alphaTest
    const map = mesh.onBeforeShadow === omitOpaqueMap && !alphaTest ? null : m.map
    const key = [
      side,
      instanced,
      instanced && !!mesh.instanceColor,
      !!map,
      !!alphaTest,
      mesh.geometry.hasAttribute('normal'),
    ].join('/')
    if (variants.has(key)) return
    variants.add(key)
    const depth = new T.MeshDepthMaterial({ side, map, alphaTest })
    if (!instanced) {
      group.add(new T.Mesh(mesh.geometry, depth))
      return
    }
    const representative = new T.InstancedMesh(mesh.geometry, depth, 0)
    representative.instanceColor = mesh.instanceColor
    group.add(representative)
  })
  return renderer.compileAsync(group, camera, scene)
}

// The projection onto y=0 estimates the station. Over all active solar
// angles the resulting height is strictly inside the swept slabs. Taper
// inwards at both margins, allowing for the 2 m drift steps in bridge.ts.
const deckLight = `
  float deckLight(vec3 p,vec3 sun){
    vec2 slope=sun.xz/sun.y;
    float station=p.z-p.y*slope.y;
    float rise=max(-.64,.14-.00030*station*station)-p.y;
    vec2 hit=p.xz+rise*slope;
    float edge=abs(hit.x+.0065*hit.y);
    return 1.-smoothstep(0.,.1,rise)*(1.-smoothstep(19.76,19.96,edge))
        *(1.-smoothstep(62.,65.,abs(hit.y)));
  }
`

// A plane just inside the two high walls in landscape.ts. In the skewed
// frame z+.1x=±55.70, its transverse distance is .30/sqrt(1.01) m
// inside the nominal bank line. Retain both interrupted apron openings.
export const bankOpenings = [
  [-68, northApron.end],
  [westApron.start, eastApron.underHall],
] as const
const [northGap, southGap] = bankOpenings.map(([a, b]) => `vec2(${a.toFixed(4)},${b.toFixed(4)})`)
const bankLight = `
  float bankLight(vec3 p,vec3 sun){
    if(p.y>=0.)return 1.;
    float z=p.z+.1*p.x;
    float side=sign(z);
    float rate=side*(sun.z+.1*sun.x);
    if(rate<=.001||abs(z)>=55.70)return 1.;
    float t=(55.70-abs(z))/rate;
    float u=(p.x+sun.x*t)*1.00498756+.02985112*side;
    float y=p.y+sun.y*t;
    vec2 gap=side<0.?${northGap}:${southGap};
    // The straight southern wall ends before the turn to Concorde.
    float run=min(min(1199.+u,(side<0.?1199.:${(southTurn - 1).toFixed(1)})-u),max(gap.x-u,u-gap.y));
    return 1.-smoothstep(.01,.16,min(run,min(-y,y+9.)));
  }
`

// Fade relative to the viewer's ground point, not the moving map edge. The
// guard band contains the full filter footprint on BOTH sides of a refresh.
// Mirrors sample the same weights as the main view.
function bindFade(scene: T.Scene, origin: T.Vector3) {
  const fade = `smoothstep(.29, ${fadeEnd}, shadowFocus.z * length(vDirectionalShadowCoord[ i ].xy - shadowFocus.xy))`
  const lights = T.ShaderChunk.lights_fragment_begin
  const chunk = lights.replace(
    'directionalLightShadow.shadowIntensity,',
    `directionalLightShadow.shadowIntensity * (1. - ${fade}),`,
  )
  // Only the far part of the fade uses the conservative solid sections.
  const distant = (fn: string) =>
    lights.replace(
      /getShadow\( directionalShadowMap[^)]+\)/,
      `mix($&, ${fn}(cameraPosition + eyeOffset, solarDirection), ${fade})`,
    )
  const bridge = distant('deckLight')
  const quay = distant('bankLight')
  const bound = new Set<T.Material>()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    if (
      mesh.castShadow &&
      !(mesh instanceof T.InstancedMesh) &&
      !mesh.customDepthMaterial &&
      mesh.onBeforeShadow === T.Object3D.prototype.onBeforeShadow
    ) {
      mesh.onBeforeShadow = omitOpaqueMap
    }
    if (!mesh.receiveShadow) return
    const mat = mesh.material
    if (!(mat instanceof T.MeshStandardMaterial) || bound.has(mat)) return
    bound.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    const span = mat.userData.deckShadow === true
    const bank = mat.userData.bankShadow === true
    mat.customProgramCacheKey = () =>
      key + (span ? '-shadow-deck' : bank ? '-shadow-bank' : '-shadow-focus')
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.uniforms.shadowFocus = { value: origin }
      shader.fragmentShader =
        'uniform vec3 shadowFocus;\n' +
        (span ? deckLight : bank ? bankLight : '') +
        shader.fragmentShader.replace(
          '#include <lights_fragment_begin>',
          span ? bridge : bank ? quay : chunk,
        )
    }
  })
}

export function streetShadows(scene: T.Scene, sun: T.DirectionalLight) {
  const focus = new T.Vector3()
  bindFade(scene, focus)
  const right = new T.Vector3(),
    up = new T.Vector3(),
    direction = new T.Vector3()
  const incoming = new T.Vector3(),
    ground = new T.Vector3()
  const { shadow, target } = sun
  const camera = shadow.camera
  let cx = 0,
    cy = 0,
    cz = 0
  let wasPhoto = false
  return (v: View, lens?: Match) => {
    const photo = !!lens
    incoming.subVectors(sun.position, target.position).normalize()
    const reset = photo !== wasPhoto || incoming.distanceToSquared(direction) > 1e-16
    wasPhoto = photo
    if (reset) {
      direction.copy(incoming)
      right.crossVectors(camera.up, direction).normalize()
      up.crossVectors(direction, right)
    }
    let r = v.y > 16 ? aerial : street
    if (photo) {
      // Plates are static. Keep the original framing and fine bias for crops.
      const bridge = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
      r = bridge ? (v.z > -36 && v.z < 14 ? 22 : 47) : v.y > 16 ? 152 : 96
      // Keep the full pavilion in view and resolve narrow mast shadows.
      if (lens?.id === 'A45534' || lens?.id === 'A45536') r = 32
      if (lens?.shadowTarget) ground.set(lens.shadowTarget[0], 0, lens.shadowTarget[1])
      else if (bridge) ground.set(0, 0, Math.round(v.z / 12) * 12)
      else {
        const a = (v.yaw * Math.PI) / 180
        ground.set(v.x + Math.sin(a) * 24, 0, v.z - Math.cos(a) * 24)
      }
      if (!reset && r === camera.right && target.position.equals(ground)) return false
      target.position.copy(ground)
      focus.set(0.5, 0.5, 0)
    } else {
      ground.set(v.x, 0, v.z)
      const x = ground.dot(right),
        y = ground.dot(up),
        z = ground.dot(direction)
      const tile = r / 4,
        threshold = tile * 0.75
      const refresh =
        reset ||
        r !== camera.right ||
        Math.abs(x - cx) > threshold ||
        Math.abs(y - cy) > threshold ||
        Math.abs(z - cz) > 96
      if (refresh) {
        cx = Math.round(x / tile) * tile
        cy = Math.round(y / tile) * tile
        cz = Math.round(z / 128) * 128
        target.position
          .copy(right)
          .multiplyScalar(cx)
          .addScaledVector(up, cy)
          .addScaledVector(direction, cz)
      }
      // The map changes resolution once in flight. The visible shadow range
      // expands continuously from 38 m to 152 m during the climb.
      const coverage = T.MathUtils.lerp(street, aerial, T.MathUtils.smoothstep(v.y, 16, 27))
      focus.set(0.5 + (x - cx) / (2 * r), 0.5 + (y - cy) / (2 * r), r / coverage)
      if (!refresh) return false
    }
    const detail = r === 22 || r === 32
    shadow.normalBias = detail ? 0.004 : photo || r === aerial ? 0.022 : 0.009
    shadow.bias = detail ? -0.000011 : photo || r === aerial ? -0.000046 : -0.000022
    shadow.radius = r === 32 ? 2.4 : detail ? 1.6 : 1
    Object.assign(camera, { left: -r, right: r, top: r, bottom: -r })
    camera.updateProjectionMatrix()
    sun.position.copy(target.position).addScaledVector(direction, 270)
    return true
  }
}
