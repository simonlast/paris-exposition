import * as T from 'three'
import { skyExposure } from './shelter.ts'

// One horizon colour for the sky, water and solid geometry. The solar lobe
// represents forward scattering by dust. Work in linear light.
export const horizonGLSL = `
uniform vec3 solarDirection;
uniform float cloudCover;
vec3 horizonLight(vec3 ray){
  float mu=max(dot(ray,solarDirection),0.);
  vec3 cool=vec3(.69,.758,.838);
  vec3 warm=vec3(1.,.789,.548);
  vec3 tone=mix(cool,warm,.32+.67*mu*mu);
  return mix(tone+vec3(.32,.243,.16)*pow(mu,12.),vec3(.76,.796,.838),cloudCover);
}
`

export const airGLSL =
  horizonGLSL +
  `
vec3 throughAir(vec3 radiance,vec3 offset){
  float metres=length(offset);
  vec3 d=offset/max(metres,.001);
  // Midpoint approximation to a shallow exponential layer over the river.
  // Above it the air clears. Optical depth increases at grazing sun angles.
  float altitude=max(0.,cameraPosition.y+.5*offset.y);
  float low=exp(-altitude/72.);
  float mu=max(dot(d,solarDirection),0.);
  float depth=metres*(.00011+.00025*low*(1.+.72*mu*mu*mu+.6*cloudCover));
  float transmission=exp(-depth)*(1.-smoothstep(760.,1510.,metres)*low);
  return mix(horizonLight(d),radiance,transmission);
}
`

export function airLight() {
  const solarDirection = { value: new T.Vector3() },
    cloudCover = { value: 0 }
  const uniforms = { solarDirection, cloudCover }
  function bind(scene: T.Scene, shelter: T.Data3DTexture) {
    const processed = new Set<T.Material>()
    scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const mat = obj.material
      if (
        !(mat instanceof T.MeshStandardMaterial || mat instanceof T.MeshBasicMaterial) ||
        processed.has(mat)
      )
        return
      processed.add(mat)
      const previous = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      mat.customProgramCacheKey = () => key + '-air'
      mat.onBeforeCompile = (s, renderer) => {
        previous.call(mat, s, renderer)
        Object.assign(s.uniforms, uniforms)
        // DELZA has its own finer per-vertex daylight integration.
        if (mat instanceof T.MeshStandardMaterial && !key.includes('-daylight')) {
          s.uniforms.skyVolume = { value: shelter }
          s.fragmentShader =
            'uniform highp sampler3D skyVolume;\n' +
            s.fragmentShader.replace('#include <aomap_fragment>', skyExposure)
        }
        s.vertexShader =
          'varying vec3 eyeOffset;\n' +
          s.vertexShader.replace(
            '#include <project_vertex>',
            `
       #include <project_vertex>
       eyeOffset=mvPosition.xyz*mat3(viewMatrix);
     `,
          )
        s.fragmentShader =
          'varying vec3 eyeOffset;\n' +
          airGLSL +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
       outgoingLight=throughAir(outgoingLight,eyeOffset);
       #include <opaque_fragment>
     `,
          )
      }
    })
  }
  return { uniforms, bind, horizonGLSL }
}
