import * as T from 'three'
import { cutting } from '../../renderer/cutting.ts'
import { staticBatches } from '../../renderer/staticBatches.ts'
import { bridgeCandelabra, standard } from './bridgeCandelabrum.ts'
import { lampCentres, lampSeat } from './bridgeIron.ts'
import { closeCity, reflectedCity } from '../../kit/kit.ts'
import { bridgePoint, railOffset } from '../../archive/surveys/bridgeSurvey.ts'

// Globe centres 4.05 m and plinths 1.165 m above the pavement in Rol 751.
// Scale the complete cast uniformly. All densities share the same seat.
export const ordinaryScale = (4.05 - 1.165) / 3.58
export const lampShadow = 11

// Share the same pixel sample between metal and glass, and between the
// two densities. Exactly one model covers a given screen sample in the
// transition. The sun and the river keep one solid lamp at each site.
const transitions = new Map<T.Material, T.Material>()
// The finish of the lamps in transition, for a casting of the same metal or
// glass. It needs a levelMix of zero.
export function lampFinish(source: T.Material) {
  const key = source.customProgramCacheKey()
  for (const lamp of transitions.keys())
    if (lamp === source || lamp.customProgramCacheKey() === key) return transition(source)
}
function transition(source: T.Material) {
  const known = transitions.get(source)
  if (known) return known
  const material = source.clone()
  transitions.set(source, material)
  const prepare = source.onBeforeCompile
  const key = source.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-lamp'
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.vertexShader =
      'attribute float levelMix; flat varying float lampCut;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlampCut=levelMix;',
      )
    shader.fragmentShader =
      'flat varying float lampCut;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    if(lampCut!=0.){
      float sampleRank=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      if((sampleRank<abs(lampCut)) != (lampCut>0.)) discard;
    }
    #include <opaque_fragment>`,
      )
  }
  return material
}

export function bridgeLights(
  scene: T.Scene,
  capitalMeshes: T.Mesh[] = [],
  lampsOnPiers?: T.BufferGeometry[],
) {
  bridgeCandelabra(scene, capitalMeshes, lampsOnPiers)
  const templates = ([0, 1, 2] as const).map((level) => standard(false, level))
  // Bound the union so changing detail cannot make a lamp pop at a crop edge.
  const shape = new T.Box3()
  for (const template of templates) shape.expandByObject(template)
  shape.expandByScalar(0.001)
  const lamps: {
    matrix: T.Matrix4
    centre: T.Vector3
    bounds: T.Box3
    level: number
    visible: boolean
    blend: number
  }[] = []
  for (const axis of [-railOffset, railOffset])
    for (const direction of [-1, 1])
      for (const distance of lampCentres) {
        const b = direction * distance
        const { x, z } = bridgePoint(axis, b)
        const y = lampSeat(b)
        const matrix = new T.Matrix4()
          .makeScale(ordinaryScale, ordinaryScale, ordinaryScale)
          .setPosition(x, y, z)
        lamps.push({
          matrix,
          centre: new T.Vector3(x, y + 2 * ordinaryScale, z),
          bounds: shape.clone().applyMatrix4(matrix),
          level: 0,
          visible: false,
          blend: 0,
        })
      }

  // The river shows one level of detail, so its lamps never fade.
  function whole(casting: T.BufferGeometry) {
    const g = new T.BufferGeometry().setIndex(casting.index)
    for (const [name, a] of Object.entries(casting.attributes)) g.setAttribute(name, a)
    const none = new T.InstancedBufferAttribute(new Float32Array(lamps.length), 1)
    return g.setAttribute('levelMix', none)
  }
  // Drawn in pieces, the finest metal gets simpler by itself. Only the glass, which is drawn
  // whole, still needs its levels.
  const parts = (template: T.Group, layer: number) =>
    (template.children as T.Mesh[]).filter(
      ({ material }) => !cutting || layer !== closeCity || (material as T.Material).transparent,
    )
  function batch(template: T.Group, layer: number, matrices: T.InstancedBufferAttribute) {
    return parts(template, layer).map((child) => {
      const { geometry: casting, material } = child
      const geometry = layer === reflectedCity ? whole(casting) : casting
      const mesh = new T.InstancedMesh(
        geometry,
        layer !== lampShadow ? transition(material as T.Material) : material,
        lamps.length,
      )
      mesh.instanceMatrix = matrices
      mesh.userData.customFinish = true
      mesh.layers.set(layer)
      mesh.frustumCulled = layer === reflectedCity
      mesh.castShadow = layer === lampShadow
      mesh.receiveShadow = layer !== lampShadow
      scene.add(mesh)
      return mesh
    })
  }
  const buffer = () => new T.InstancedBufferAttribute(new Float32Array(16 * lamps.length), 16)
  const rows = templates.map((template) => {
    const matrices = buffer().setUsage(T.DynamicDrawUsage)
    const blend = new T.InstancedBufferAttribute(new Float32Array(lamps.length), 1).setUsage(
      T.DynamicDrawUsage,
    )
    const eye = batch(template, closeCity, matrices)
    for (const part of eye) part.geometry.setAttribute('levelMix', blend)
    return {
      eye,
      matrices,
      blend,
      count: 0,
    }
  })
  // Reflections and sunlight see all sites. Keep the shadow silhouette
  // fixed while the eye crosses a detail boundary. Otherwise the next
  // cache refresh can leave a different shadow at the same street point.
  const sites = buffer()
  lamps.forEach(({ matrix }, i) => matrix.toArray(sites.array, i * 16))
  const bounds = staticBatches()
  for (const mesh of batch(templates[0], reflectedCity, sites)) bounds(mesh)
  for (const mesh of batch(templates[1], lampShadow, sites)) bounds(mesh)
  if (cutting)
    for (const child of templates[2].children as T.Mesh[]) {
      if ((child.material as T.Material).transparent) continue
      const mesh = new T.InstancedMesh(child.geometry, child.material, lamps.length)
      mesh.instanceMatrix = sites
      mesh.layers.set(closeCity)
      mesh.receiveShadow = true
      scene.add(mesh)
      bounds(mesh)
    }

  let dirty = true
  return (eye: T.Vector3, frustum: T.Frustum) => {
    for (const lamp of lamps) {
      const d = eye.distanceTo(lamp.centre)
      const level = d < 12.5 ? 2 : d < 33.5 ? 1 : 0
      const visible = frustum.intersectsBox(lamp.bounds)
      // Positive for the nearer side of each transition. The paired
      // model uses its negative and the same threshold.
      const t = d < 20 ? (d - 11.75) / 1.5 : (d - 32) / 3
      const blend = visible && t > 0 && t < 1 ? (t < 0.5 ? 1 : -1) * (1 - t) : 0
      if (level !== lamp.level || visible !== lamp.visible || blend !== lamp.blend) dirty = true
      lamp.level = level
      lamp.visible = visible
      lamp.blend = blend
    }
    if (!dirty) return
    dirty = false
    for (const row of rows) row.count = 0
    for (const { matrix, visible, level, blend } of lamps) {
      if (!visible) continue
      const row = rows[level]
      matrix.toArray(row.matrices.array, 16 * row.count)
      row.blend.setX(row.count++, blend)
      if (blend) {
        const other = rows[level - Math.sign(blend)]
        matrix.toArray(other.matrices.array, 16 * other.count)
        other.blend.setX(other.count++, -blend)
      }
    }
    for (const row of rows) {
      for (const mesh of row.eye) {
        mesh.count = row.count
        mesh.visible = row.count > 0
      }
      if (row.count) row.blend.needsUpdate = row.matrices.needsUpdate = true
    }
  }
}
