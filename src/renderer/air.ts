import * as T from 'three'
import { skyExposure } from './shelter.ts'
import { airLightGLSL, airUniforms } from '../light/air.ts'
import { airName } from '../light/name.ts'

// One horizon colour for the sky, water and solid geometry. The solar lobe
// represents forward scattering by dust. Work in linear light.
const bareTrial = typeof location === 'undefined' || !/[?&]own=1/.test(location.search)
export const horizonGLSL = `
uniform vec3 solarDirection;
uniform float cloudCover;
uniform float fairness;
vec3 horizonLight(vec3 ray){
  // Away from the sun the air over a city is a neutral grey, not beige, and
  // on a hazy day the horizon is the palest part of the sky.
  float mu=max(dot(ray,solarDirection),0.);
  vec3 cool=vec3(.69,.758,.838);
  vec3 warm=vec3(1.,.789,.548);
  vec3 tone=mix(cool,warm,.2+.79*mu*mu);
  return mix(tone+vec3(.32,.243,.16)*pow(mu,12.),vec3(.785,.775,.755),cloudCover);
}
`

// How far, how high and how near the sun.
const plainAir = `vec3 throughAir(vec3 radiance,vec3 offset){
  float metres=length(offset);
  vec3 d=offset/max(metres,.001);
  float hazy=metres-clearFor*(1.-exp(-metres/clearFor)),risen=aloft();
  float low=exp(-max(0.,cameraPosition.y+.5*offset.y)/72.);
  float depth=mix(hazy*(.00008+.0002*low),hazeDepth(offset),risen)*smoke;
  vec3 left=exp(-depth*blueing(metres))*(1.-.6*step(.001,smoke)*smoothstep(760.,1510.,metres)*low*(1.-risen));
  return mix(veilLight(d),radiance,left);
}
`
export const airGLSL =
  horizonGLSL +
  `
// Smoke and dust fill the lowest air and thin out with height. Extinction at
// the ground is 3.912 over a visual range of 18 km, a fair summer evening
// over a city that burned coal. Both numbers are estimates.
// Exact optical depth of a straight path through an exponential layer.
float hazeDepth(vec3 offset){
  const float thick=700.;
  float a=max(0.,cameraPosition.y)/thick, b=max(0.,cameraPosition.y+offset.y)/thick;
  float mean=abs(a-b)<.001 ? exp(-a) : (exp(-b)-exp(-a))/(a-b);
  return length(offset)*.00022*mean;
}
// Fine smoke scatters blue light more than red, so far things turn blue before
// they turn pale. Blue over red against the sky beside each thing: in A45492 1.09
// on a lamp at 35 m, 1.24 at 100 m and 1.4 to 1.6 on the Invalides at 650 m, in
// A47957S 1.0 to 1.15 on roofs and trees at 700 m. The first plate leans blue as a
// whole, so its near things count for little: the tint grows over the first half
// kilometre. Below cloud the light that enters the path is grey. The sum keeps its
// brightness.
vec3 blueing(float metres){
  return mix(vec3(1.),vec3(.76,1.,1.32),smoothstep(60.,650.,metres)*(1.-.75*cloudCover));
}
// Walkers keep the tuned air of the street. The layer takes over in the climb.
// The veil over ground seen from above is mostly skylight: bluer and dimmer
// than the bank of haze along the horizon.
// How bright the air is before far things, against the sky, and its tint.
uniform vec3 skyHeld;
// Metres for which the air stays clear.
uniform float clearFor;
// How many times thicker the air of a photograph is than that of the walk.
uniform float smoke;
vec3 veilLight(vec3 d){
  float down=smoothstep(.02,.45,-d.y)*smoothstep(12.,130.,cameraPosition.y);
  return skyHeld*horizonLight(d)*mix(vec3(1.),vec3(.66,.74,.86),down);
}
float aloft(){ return smoothstep(12.,130.,cameraPosition.y); }
${plainAir}`

export function airLight() {
  const solarDirection = { value: new T.Vector3() },
    cloudCover = { value: 0 },
    // How far the sun breaks through the haze of a photograph, from 0 to 1.
    fairness = { value: 0 },
    skyHeld = { value: new T.Vector3(1, 1, 1) },
    clearFor = { value: 90 },
    smoke = { value: 1 }
  const uniforms = { solarDirection, cloudCover, fairness, skyHeld, clearFor, smoke }
  function bind(scene: T.Scene, shelter: T.Data3DTexture) {
    const processed = new Set<T.Material>()
    scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const mat = obj.material
      if (
        !(mat instanceof T.MeshStandardMaterial || mat instanceof T.MeshBasicMaterial) ||
        processed.has(mat) ||
        // A dark room holds no daylit haze.
        mat.userData.indoors
      )
        return
      processed.add(mat)
      const previous = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      const local = obj.geometry.hasAttribute('skyDiffuse')
      // Leaf cards integrate light through the blade themselves.
      const traced = !(mat.alphaTest > 0)
      mat.customProgramCacheKey = () => key + (local ? '-air-local' : '-air') + (traced ? '-soft' : '')
      mat.onBeforeCompile = (s, renderer) => {
        const { vertexShader, fragmentShader } = s
        previous.call(mat, s, renderer)
        // TRIAL: nobody has a finish of their own. What moves corners stays.
        if (
          bareTrial &&
          mat instanceof T.MeshStandardMaterial &&
          traced &&
          !/\bkept\b/.test(s.fragmentShader)
        ) {
          s.fragmentShader = fragmentShader
          const had = new Set(vertexShader.split('\n').map((l) => l.trim()))
          const moves = s.vertexShader
            .split('\n')
            .some(
              (l) =>
                !had.has(l.trim()) &&
                /(transformed|mvPosition|gl_Position)(\.\w+)?\s*[-+*]?=[^=]/.test(l),
            )
          if (!moves) s.vertexShader = vertexShader
        }
        Object.assign(s.uniforms, uniforms)
        // DELZA has its own finer per-vertex daylight integration.
        if (mat instanceof T.MeshStandardMaterial && !key.includes('-daylight')) {
          if (local) {
            // A negative face weight preserves the full scene estimate.
            s.vertexShader =
              'attribute float skyDiffuse, skyScale; varying float localSky;\n' +
              s.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n localSky=skyDiffuse*skyScale;',
              )
            s.fragmentShader = '#define LOCAL_SKY\nvarying float localSky;\n' + s.fragmentShader
          }
          s.uniforms.skyVolume = { value: shelter }
          if (traced) Object.assign(s.uniforms, airUniforms)
          s.fragmentShader =
            'uniform highp sampler3D skyVolume;\n' +
            (traced ? airLightGLSL() : '') +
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
        // Below zero the page asks for bare paint, to lay a photograph's own light on it. A finish that
        // brings its own daylight or cut-out leaves has paint like any other.
        const paint = `#ifdef ${traced && !key.includes('-daylight') ? 'SOFT' : 'STANDARD'}
       if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;
       #endif`
        s.fragmentShader =
          'varying vec3 eyeOffset;\n' +
          airGLSL +
          s.fragmentShader
            // What lies far out has put its haze there already.
            .replace(T.ShaderChunk.opaque_fragment, (end) => `${paint}\n${end}`)
            .replace(
              '#include <opaque_fragment>',
              `
       // Below zero the page asks for bare paint, to lay a photograph's own light on it.
       ${paint}
       if(smoke>0.) outgoingLight=throughAir(outgoingLight,eyeOffset);
       #include <opaque_fragment>
     `,
            )
      }
    })
  }
  return { uniforms, bind, horizonGLSL }
}
