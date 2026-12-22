// A thin layer on another surface has to win in depth. The usual way,
// polygonOffset with a factor, grows with the slope of the face. A pavement
// seen edge-on from eye level then comes to the front of everything, as white
// dashes on dark walls in line with the horizon. Bring the layer nearer by a
// fixed share of its distance instead, whatever its slope.
import type * as T from 'three'

export const settled = (share: number) => `gl_Position.z+=projectionMatrix[3][2]*${share.toFixed(5)};`

// Call this once the material has its own onBeforeCompile.
export function settle(material: T.Material, share: number) {
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey.bind(material)
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(material, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\n${settled(share)}`,
    )
  }
  material.customProgramCacheKey = () => `${key()}|settled ${share}`
}
