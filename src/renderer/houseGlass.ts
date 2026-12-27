import type * as T from 'three'
import { paneTilt } from '../places/cours/glazing.ts'

// Windows of houses and pavilions: closed glass with a dark room or a curtain
// painted behind it. Too many and too small for true mirrors, so each pixel sends
// one ray out from the glass. It meets the ground, a ragged line of trees and pale
// fronts some way off, or the real sky above them. The line stands in the world,
// so it slides over the panes as a visitor walks. What stands there is inferred.

type Shader = { vertexShader: string; fragmentShader: string }

// Metres from the glass to what it mirrors.
const away = 42

export const skyline = `
float houseDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float houseNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(houseDice(i),houseDice(i+vec2(1,0)),f.x),mix(houseDice(i+vec2(0,1)),houseDice(i+1.),f.x),f.y);
}
// Light that comes back along a ray leaving the glass at a point of the world.
// Sun and day are what a white surface facing them gives off.
vec3 houseMirror(vec3 at,vec3 ray,vec3 sky,vec3 day,vec3 sun,vec3 toSun){
  float flat1=max(length(ray.xz),1e-3);
  vec3 hit=at+ray*(${away}./flat1);
  // Along the wall of the ring, in metres. Neighbouring windows see the same trees.
  float along=atan(ray.x,ray.z)*${away}.+dot(at.xz,vec2(ray.z,-ray.x)/flat1);
  float soft=max(fwidth(along),fwidth(hit.y))+.05;
  float crowd=houseNoise(vec2(along*.1,3.)),crown=houseNoise(vec2(along*.42,hit.y*.42));
  float leaves=mix((.65*houseNoise(vec2(along*1.5,hit.y*2.6))+.35*houseNoise(vec2(along*4.1,hit.y*6.))),.5,smoothstep(.12,.45,soft));
  float top=2.6+8.*crowd+2.4*crown+3.*(leaves-.5);
  float open=smoothstep(-.25-soft,.25+soft,hit.y-top);
  // Between the trees pale fronts show through, broken by leaves and by the
  // shade in their openings.
  float mass=houseNoise(vec2(along*.11,9.)),marks=houseNoise(vec2(along*.75,hit.y*.42+5.));
  float front=smoothstep(.42,.72,mass+.35*(leaves-.5))*(1.-smoothstep(3.2,5.4+soft,hit.y+2.*crown));
  vec3 tree=mix(vec3(.022,.030,.014),vec3(.095,.120,.050),leaves*crown*smoothstep(0.,7.,hit.y));
  vec3 stone=vec3(.33,.31,.27)*(1.-.8*smoothstep(.45,.75,marks))*(.7+.6*leaves);
  vec2 back=-ray.xz/flat1;
  // Crowns are round and full of shade. Fronts are flat and stand in the open.
  float turned=clamp(dot(vec3(back.x,.45,back.y),toSun),0.,1.);
  vec3 land=mix(tree*(day*.6+sun*turned*(.25+.9*leaves*crown)),stone*(day*.8+sun*turned),front);
  // Below the eye of the pane lies the gravel, nearer than the trees, with their
  // shade across it.
  vec2 path=at.xz+ray.xz*min(max(at.y,.5)/max(-ray.y,.02),${away}.);
  float shade=mix(.5,houseNoise(path*.45),1.-smoothstep(.3,1.2,length(fwidth(path))));
  vec3 gravel=vec3(.26,.24,.20)*(day+sun*max(toSun.y,0.)*smoothstep(.3,.62,shade));
  land=mix(gravel,land,smoothstep(-.5-soft,.5+soft,hit.y+leaves*.5));
  return mix(land,sky,open);
}
`
// What a closed pane throws back to the eye. Goes after the light functions.
export const houseShine = `
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
vec3 houseShine(vec3 at,vec3 out_,vec3 eye){
  vec3 look=normalize(eye);
  vec3 ray=inverseTransformDirection(reflect(-look,out_),viewMatrix);
  // Two faces of the sheet throw back about 8% when seen square on.
  float sent=.08+.92*pow(1.-clamp(dot(look,out_),0.,1.),5.);
  vec3 day=getIBLIrradiance(normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*RECIPROCAL_PI;
  #if NUM_DIR_LIGHTS>0
    vec3 sun=directionalLights[0].color*RECIPROCAL_PI,toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
  #else
    vec3 sun=vec3(0.),toSun=vec3(0.,1.,0.);
  #endif
  return sent*houseMirror(at,ray,getIBLRadiance(look,out_,.05),day,sun,toSun);
}
#endif
`

function houseGlass(s: Shader) {
  s.vertexShader =
    'varying vec3 vHouse;flat varying vec3 vHang;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      #ifdef USE_INSTANCING
        vHouse=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vHang=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      #else
        vHouse=(modelMatrix*vec4(transformed,1.)).xyz;
        vHang=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      #endif
      vHang=fract(sin(vHang*vec3(12.9898,78.233,37.719)+vHang.zxy*4.1)*43758.5453);`,
    )
  s.fragmentShader =
    '#define OWN_SKYLINE\nvarying vec3 vHouse;flat varying vec3 vHang;\n' +
    paneTilt +
    skyline +
    s.fragmentShader
      .replace(
        '#include <lights_physical_pars_fragment>',
        '#include <lights_physical_pars_fragment>' + houseShine,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec2 sheet=vec2(vHouse.x+vHouse.z,vHouse.y);
          // Drawn glass has long waves up its height and a slower bow across it.
          vec2 wave=vec2(sin(sheet.x*19.+vHang.x*40.+1.6*sin(sheet.y*2.3)),.45*sin(sheet.y*8.+vHang.z*30.))*.0003
            +vec2(sin(sheet.x*3.7+vHang.y*20.),sin(sheet.y*3.1+vHang.x*20.))*.0008;
          float seen=1.-smoothstep(.03,.16,length(fwidth(sheet)));
          normal=paneTilt(normal,vViewPosition,sheet,(vHang.xy-.5)*.036+wave*seen);
        }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
        {
          reflectedLight.indirectSpecular=houseShine(vHouse,normal,vViewPosition);
        }
        #endif`,
      )
}

export function houseWindow(m: T.MeshStandardMaterial, name: string) {
  m.name = name
  m.customProgramCacheKey = () => 'house-glass'
  m.onBeforeCompile = houseGlass
  return m
}
