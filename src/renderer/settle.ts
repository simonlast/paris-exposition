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

// Seen from the ground, a flat shape far off is a sliver much thinner than a
// pixel, and its depth cannot be worked out. It then came to the front of
// everything, as a white hairline across walls at eye level. Leave out what lies
// wholly beyond `metres` and so close to the horizon that it cannot be seen.
// `level` is for strips a few hands wide, which vanish much nearer than that:
// from there on their level faces go, and the upright ones stay.
export function leaveOutSlivers(material: T.Material, metres: number, level?: number) {
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey.bind(material)
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(material, shader, renderer)
    shader.vertexShader =
      'varying float sliver;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        sliver=step(${metres.toFixed(1)},-mvPosition.z)*step(abs(cameraPosition.y),-.01*mvPosition.z);
        ${level ? `sliver=max(sliver,step(.7,normal.y)*step(${level.toFixed(1)},-mvPosition.z)*step(abs(cameraPosition.y),-.025*mvPosition.z));` : ''}`,
      )
    // It is 1 all over a shape only where every corner is that far.
    shader.fragmentShader =
      'varying float sliver;\n' +
      shader.fragmentShader.replace('void main() {', 'void main() {\n  if(sliver>.999) discard;')
  }
  material.customProgramCacheKey = () => `${key()}|no slivers ${metres} ${level ?? ''}`
}
