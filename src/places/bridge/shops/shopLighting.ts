import * as T from 'three'
import type { Finishes } from '../../../kit/streetMaterials'
import { daylight, receivers, signatureBytes } from '../../../renderer/daylight'
import { sunlight } from '../../../renderer/sunlight'
import { shopField } from './shopField'

export function shopLighting(scene: T.Scene, m: Finishes, binary: ArrayBuffer) {
  const { centre, extent, layer, name } = shopField
  const sun = sunlight(centre, extent, layer)
  const data = new Uint8Array(binary, signatureBytes)
  daylight(receivers(scene, name), data, sun, (source) => {
    const mat = source.clone()
    const metal = source === m.gold || source === m.bronze
    if (metal) {
      mat.roughnessMap = m.satin
      mat.roughness = source === m.gold ? 0.59 : 0.73
      mat.envMapIntensity = 2.3
      m.probes.delza.metals.push(mat)
    }
    if (source === m.pleats) {
      mat.envMapIntensity = 2.05
      m.probes.delza.metals.push(mat)
    }
    if (source === m.stucco) mat.normalScale.setScalar(0.7)
    const baseFinish = source.onBeforeCompile.bind(source)
    const key = source.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-daylight' + metal
    mat.onBeforeCompile = (s, renderer) => {
      baseFinish(s, renderer)
      if (metal)
        s.vertexShader = s.vertexShader.replace(
          '#include <uv_vertex>',
          `
          #include <uv_vertex>
          vec3 surface=(instanceMatrix*vec4(position,1.)).xyz;
          vRoughnessMapUv=(surface.xy+surface.z*vec2(.86,.41))*2.5;
        `,
        )
      s.uniforms.blemish = { value: m.smudge }

      s.vertexShader =
        'varying vec3 localPos;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
          localPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
          #include <project_vertex>
        `,
        )
      s.fragmentShader =
        'uniform sampler2D blemish;varying vec3 localPos;\n' +
        s.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          vec2 metric=localPos.xy+localPos.z*vec2(.86,.41);
          float variationFine=texture2D(blemish,metric*2.41).r;
          float variationWide=texture2D(blemish,metric*.53).r;
          float soil=.39*variationWide+.61*variationFine;
          roughnessFactor=clamp(roughnessFactor+(soil-.21)*.39,.12,1.);
          diffuseColor.rgb*=clamp(1.10-.55*soil,.68,1.12);
        `,
        )
    }
    return mat
  })
  return sun
}
