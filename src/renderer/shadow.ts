import * as T from 'three'
import type { Match } from '../matches'
import type { View } from '../model'

// A single cached map. Its origin moves in blocks of 128 / 256 texels
// (1024 / 2048 maps), always along the light's axes. The fractional UV of
// every stationary receiver therefore survives a move, even on a diagonal.
const street = 48,
  aerial = 192
const fadeEnd = 38 / (2 * street)

// Fade relative to the viewer's ground point, not the moving map edge. The
// guard band contains the full filter footprint on BOTH sides of a refresh.
// Mirrors sample the same weights as the main view.
function bindFade(scene: T.Scene, origin: T.Vector3) {
  const chunk = T.ShaderChunk.lights_fragment_begin.replace(
    'directionalLightShadow.shadowIntensity,',
    `directionalLightShadow.shadowIntensity *
      (1. - smoothstep(.29, ${fadeEnd}, shadowFocus.z * length(vDirectionalShadowCoord[ i ].xy - shadowFocus.xy))),`,
  )
  const bound = new Set<T.Material>()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    // Three copies a colour map onto each depth draw. For opaque, solid
    // casters it has no effect and otherwise creates a mapped depth shader
    // the first time these faces enter the moving shadow frustum.
    if (
      mesh.castShadow &&
      !(mesh instanceof T.InstancedMesh) &&
      !mesh.customDepthMaterial &&
      mesh.onBeforeShadow === T.Object3D.prototype.onBeforeShadow
    ) {
      mesh.onBeforeShadow = (_renderer, _scene, _eye, _sun, _geometry, depth) => {
        if (depth instanceof T.MeshDepthMaterial && depth.alphaTest === 0 && !depth.alphaHash)
          depth.map = null
      }
    }
    if (!mesh.receiveShadow) return
    const mat = mesh.material
    if (!(mat instanceof T.MeshStandardMaterial) || bound.has(mat)) return
    bound.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-shadow-focus'
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.uniforms.shadowFocus = { value: origin }
      shader.fragmentShader =
        'uniform vec3 shadowFocus;\n' +
        shader.fragmentShader.replace('#include <lights_fragment_begin>', chunk)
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
