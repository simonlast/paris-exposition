import * as T from 'three'
import { dotGrain, grainGLSL } from './grain.ts'
import { waterLevel, skew, drift, railOffset } from '../archive/surveys/bridgeSurvey.ts'
import { halfSpan } from '../places/bridge/bridgeProfile.ts'
import { skyExposure } from './shelter.ts'
import { bounceLight, bounceUniforms, plainReflection } from './bounce.ts'
import { hasRoom } from './blend.ts'
import { airLightGLSL, airUniforms } from '../light/air.ts'
import { airName } from '../light/name.ts'
import { plainly } from './plainLight.ts'
import { calm as calmFair } from './calm.ts'
import { floorGLSL, floorUniforms, noFloorGLSL } from './floor.ts'

// One horizon colour for the sky, water and solid geometry. The solar lobe
// represents forward scattering by dust. Work in linear light.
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

const fullAir = `vec3 throughAir(vec3 radiance,vec3 offset){
  float metres=length(offset);
  vec3 d=offset/max(metres,.001);
  metres=max(0.,metres-14.*roomAir);
  // Midpoint approximation to a shallow exponential layer over the river.
  // Above it the air clears. Optical depth increases at grazing sun angles.
  float altitude=max(0.,cameraPosition.y+.5*offset.y);
  float low=exp(-altitude/72.);
  float cosine=dot(d,solarDirection);
  float mu=max(cosine,0.);
  // The plates of A45492 and A46147S are clear for the first hundred metres
  // and keep dark roofs and trunks at 300 m, and near black slate at 800 m.
  float hazy=metres-clearFor*(1.-exp(-metres/clearFor));
  float depth=hazy*(.00008+.00017*low*(1.+.72*mu*mu*mu+.6*cloudCover));
  float risen=aloft();
  depth=mix(depth,hazeDepth(offset)*(1.+.6*cloudCover),risen)*smoke;
  vec3 transmission=exp(-depth*blueing(metres))*(1.-.6*step(.001,smoke)*smoothstep(760.,1510.,metres)*low*(1.-risen));
  // Attenuation through air is unchanged. Only the light scattered into
  // the eye falls in the shadow. The diffuse share rises in cloud.
  vec3 horizon=veilLight(d);
  float bottom=cameraPosition.y+min(0.,offset.y);
  if(bottom>=deckY) return inMist(mix(horizon,radiance,transmission),offset,metres);
  float shade=shadeFraction(cameraPosition,offset);
  float source=1.-(.8-.24*cloudCover)*shade;
  // Confine the extra calculation to rays entering the basin. Estimate
  // reduced aerosol backscatter with g=.6, retaining the forward lobe.
  if(bottom<0. && cosine<.52 && cloudCover<.85 && depth<.3){
    float inv=inversesqrt(1.36-1.2*cosine);
    float phase=min(1.,.64*inv*inv*inv);
    float layer=basinSegment(cameraPosition.y,offset.y);
    // The aerosol share is roughly .00017/(.00008+.00017).
    // Multiple scattering through haze and cloud weakens directionality.
    float direct=(1.-smoothstep(.0,.85,cloudCover))*(1.-smoothstep(.12,.3,depth));
    source*=1.-.70*layer*(1.-phase)*direct;
  }
  return inMist(mix(horizon*source,radiance,transmission),offset,metres);
}
`
// The calm fair's: how far, how high and how near the sun, without the shade under the bridge or mist.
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
// Integrate the segment in the deck's solar shadow. The slab is the
// oblique clear span, projected along the light at mean deck height.
const float deckY=.75;
const float riverY=${waterLevel.toFixed(2)};
vec3 deckSpace(vec3 p){
  vec2 q=p.xz+(deckY-p.y)*solarDirection.xz/max(.05,solarDirection.y);
  float b=(q.y+${skew}*q.x)/${1 + skew * drift};
  return vec3(q.x-(${drift})*b,b,p.y);
}
float deckFraction(vec3 p,vec3 q){
  if(min(p.y,q.y)>=deckY) return 0.;
  vec3 a=deckSpace(p), delta=deckSpace(q)-a;
  // Parallel rays retain the slab if they start inside. Bound reciprocals
  // to avoid 0 times infinity at the water or a deck edge.
  vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),delta))/max(abs(delta),vec3(.0001));
  vec2 halfDeck=vec2(${railOffset},${halfSpan});
  vec3 lo=(vec3(-halfDeck,riverY)-a)*inv;
  vec3 hi=(vec3(halfDeck,deckY)-a)*inv;
  vec3 enter=min(lo,hi),leave=max(lo,hi);
  float first=max(0.,max(enter.x,max(enter.y,enter.z)));
  float last=min(1.,min(leave.x,min(leave.y,leave.z)));
  return max(last-first,0.);
}
float shadeFraction(vec3 p,vec3 v){
  // Split reflected rays at the surface and fold the virtual eye back up.
  if(p.y>=riverY) return deckFraction(p,p+v);
  float split=clamp((riverY-p.y)/max(v.y,.001),0.,1.);
  vec3 surface=p+v*split;
  vec3 eye=vec3(p.x,2.*riverY-p.y,p.z);
  return mix(deckFraction(surface,p+v),deckFraction(eye,surface),split);
}
// Length fraction of the path below quay level. The shallow layer is
// constant up to four metres above water and tapers to zero at y = 0.
// Use an odd primitive to fold reflected rays through the mirror plane.
float basinSegment(float start,float dy){
  vec2 v=vec2(start,start+dy)-riverY;
  vec2 h=min(abs(v),vec2(-riverY));
  vec2 q=max(vec2(0.),h+riverY+4.);
  vec2 g=sign(v)*(h-.125*q*q);
  if(abs(dy)<.001) return clamp((-riverY-h.x)*.25,0.,1.);
  return min(1.,abs((g.y-g.x)/dy));
}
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
// The bright haze is outdoors. Air inside a room is as dim as the room, so a
// surface that takes its light from a room's own probes has no veil before it.
float roomAir=0.;
// The share of a room's lantern that a surface reflects.
float roomSky=0.;
// Morning mist under trees, as a share of the light lost in a metre. It hangs low and takes
// its light from the shaded wood round it, not from the open horizon. Only a photograph
// that shows it asks for it.
uniform float mist;
vec3 inMist(vec3 radiance,vec3 offset,float metres){
  if(mist<=0.) return radiance;
  float height=max(0.,cameraPosition.y+.6*offset.y);
  // Near things stay clear: the veil grows with the square of the first thirty metres.
  float lost=1.-exp(-mist*metres*metres/(metres+30.)*exp(-height/24.));
  vec3 d=offset/max(metres,.001);
  float ahead=max(dot(d,solarDirection),0.);
  return mix(radiance,vec3(.80,.86,.90)*(.30+.30*ahead*ahead*ahead),lost);
}
float aloft(){ return smoothstep(12.,130.,cameraPosition.y); }
${plainly ? plainAir : fullAir}`

export function airLight() {
  const solarDirection = { value: new T.Vector3() },
    cloudCover = { value: 0 },
    // How far the sun breaks through the haze of a photograph, from 0 to 1.
    fairness = { value: 0 },
    skyHeld = { value: new T.Vector3(1, 1, 1) },
    clearFor = { value: 90 },
    mist = { value: 0 },
    smoke = { value: 1 }
  const uniforms = { solarDirection, cloudCover, fairness, skyHeld, clearFor, mist, smoke }
  // Open sky and bounce strength relative to the baked walk, a spare
  // channel, then the share of the traced field.
  const indirectScale = { value: new T.Vector4(1, 1, 0, 1) }
  // The bounce was traced under a warm evening sun. A photograph taken at
  // another hour takes that colour out again.
  const bounceTint = { value: new T.Color(1, 1, 1) }
  function bind(scene: T.Scene, shelter: T.Data3DTexture, bounce?: T.Data3DTexture) {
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
      const traced = !!bounce && !(mat.alphaTest > 0)
      mat.customProgramCacheKey = () => key + (local ? '-air-local' : '-air') + (traced ? '-bounce' : '')
      mat.onBeforeCompile = (s, renderer) => {
        previous.call(mat, s, renderer)
        Object.assign(s.uniforms, uniforms, { dotGrain })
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
          // The soft light in the air holds what the floor's picture would add, and leaves its room to the finish.
          const floor = traced && !airName && hasRoom(mat, s.fragmentShader)
          if (traced) {
            s.uniforms.bounceVolume = { value: bounce }
            s.uniforms.indirectScale = indirectScale
            s.uniforms.bounceTint = bounceTint
            if (airName) Object.assign(s.uniforms, airUniforms)
            if (floor) Object.assign(s.uniforms, floorUniforms)
          }
          s.fragmentShader =
            'uniform highp sampler3D skyVolume;\n' +
            (traced
              ? '#define BOUNCE\n' +
                bounceUniforms +
                bounceLight +
                (plainly && calmFair?.polish ? plainReflection : '') +
                (airName ? airLightGLSL() : '') +
                (floor ? floorGLSL : noFloorGLSL)
              : '') +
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
        const paint = `#ifdef ${traced && !key.includes('-daylight') ? 'BOUNCE' : 'STANDARD'}
       if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;
       #endif`
        s.fragmentShader =
          grainGLSL +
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
  return { uniforms, indirectScale, bounceTint, bind, horizonGLSL }
}
