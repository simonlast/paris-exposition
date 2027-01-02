import * as T from 'three'
import { renderWith } from './joined.ts'
import { siteOf } from './site.ts'

// A stable high-resolution shadow frustum for static detail. The street-wide
// map has ~22 mm texels, wider than the lettering and the door grille.
export function sunlight(centre: T.Vector3, extent: number, layer: number, size = 2048, leftGutter = 0) {
  // Reserve whole columns for an adjacent caster, preserving the
  // depth, UV phase and filter radius of the existing receivers.
  const width = size + leftGutter
  const pitch = (2 * extent) / size
  const camera = new T.OrthographicCamera(-extent - leftGutter * pitch, extent, extent, -extent, 0.1, 48)
  camera.layers.set(layer)
  const depth = new T.DepthTexture(width, size)
  depth.minFilter = depth.magFilter = T.LinearFilter
  depth.compareFunction = T.LessEqualCompare
  const target = new T.WebGLRenderTarget(width, size, { depthTexture: depth, format: T.RedFormat })
  const material = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const matrix = new T.Matrix4()
  const previous = new T.Vector3()
  /** Draw it, if the light has changed or shapes have (`again`). */
  function update(renderer: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight, again = false) {
    const direction = sun.position.clone().sub(sun.target.position).normalize()
    if (!again && previous.equals(direction)) return
    camera.position.copy(centre).addScaledVector(direction, 23)
    camera.lookAt(centre)
    const oldTarget = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderWith(renderer, scene, camera, material)
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      previous.copy(direction)
    } finally {
      renderer.setRenderTarget(oldTarget)
    }
  }
  return { depth, matrix, update, camera, centre }
}

// Four hardware-filtered comparisons per sample, shared between the
// instanced shop lighting and static architectural detail.
export const localVisibility = `
          centroid varying vec3 lightUV;
          uniform highp sampler2DShadow sunDepth;
          float visibilitySun(){
            vec2 delta=vec2(1.)/vec2(textureSize(sunDepth,0));
            vec3 uv=lightUV-vec3(0.,0.,.000035);
            vec2 v=vec2(.68,.22)*delta;
            return .25*(texture(sunDepth,uv+vec3(v,0.))+texture(sunDepth,uv-vec3(v,0.))+
              texture(sunDepth,uv+vec3(-v.y,v.x,0.))+texture(sunDepth,uv+vec3(v.y,-v.x,0.)));
          }
`
export const masonryLayer = 13
// By the end of a finish's key, a way to give another finish the same code
// with the light switched off. See drawAlike.
export const unlit = new Map<string, (material: T.Material) => void>()
// A close map resolves self-shadow within one small, static assembly. The
// scene shadow still supplies long-range occlusion from nearby buildings.
export function localSun(groups: T.Mesh[][], centre: T.Vector3, extent: number, leftGutter = 0) {
  const resolution = 1024
  const field = sunlight(centre, extent, masonryLayer, resolution, leftGutter)
  const halfWidth = (extent * (resolution + leftGutter)) / resolution
  const suffix = '-local-sun-' + extent + '-' + halfWidth
  // Everything lies outside the light's map.
  const outside = new T.Matrix4().set(0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 1)
  unlit.set(suffix, (material) => receive(material, outside))
  // Only the first mesh in each group casts. Its siblings share the
  // same surface and transform across camera, LOD and reflection passes.
  for (const group of groups) {
    const receiver = group[0]
    receiver.layers.enable(masonryLayer)
    const source = receiver.material as T.MeshStandardMaterial
    const mat = source.clone()
    const key = source.customProgramCacheKey(),
      configure = source.onBeforeCompile
    mat.customProgramCacheKey = () => key
    mat.onBeforeCompile = configure
    receive(mat, field.matrix)
    for (const mesh of group) mesh.material = mat
  }
  function receive(mat: T.Material, matrix: T.Matrix4) {
    const key = mat.customProgramCacheKey(),
      configure = mat.onBeforeCompile
    mat.customProgramCacheKey = () => key + suffix
    mat.onBeforeCompile = (s, renderer) => {
      configure.call(mat, s, renderer)
      s.uniforms.sunMatrix = { value: matrix }
      s.uniforms.sunDepth = { value: field.depth }
      s.vertexShader =
        'uniform mat4 sunMatrix; centroid varying vec3 lightUV;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vec3 N=transformNormalByInverseViewMatrix(transformedNormal,viewMatrix);
        vec3 surface;${siteOf('surface', 'transformed')}
        // A bilinear comparison can reach a texel beyond its centre.
        // Project the four taps and their interpolation footprint on
        // the receiver normal. This bounds the separation required by
        // a plane without moving a face-on shadow along the light ray.
        vec2 projected=(sunMatrix*vec4(N,0.)).xy*vec2(${halfWidth.toFixed(6)},${extent.toFixed(6)});
        vec2 tap=mat2(.68,-.22,.22,.68)*projected;
        float radius=abs(projected.x)+abs(projected.y)+max(abs(tap.x),abs(tap.y));
        float offset=max(.004,radius*${((2 * extent) / resolution).toFixed(8)});
        lightUV=(sunMatrix*vec4(surface+offset*N,1.)).xyz*.5+.5;
      `,
        )
      s.fragmentShader =
        localVisibility +
        s.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        if(all(lessThan(abs(lightUV.xy-.5),vec2(.5)-2./vec2(textureSize(sunDepth,0))))){
          float direct=visibilitySun();
          reflectedLight.directDiffuse*=direct;
          reflectedLight.directSpecular*=direct;
        }
      `,
        )
    }
  }
  return field
}
