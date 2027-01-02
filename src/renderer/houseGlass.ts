import type * as T from 'three'
import { paneTilt } from '../places/cours/glazing.ts'
import { storedGLSL } from './reflections.ts'

// Windows of houses and pavilions: closed glass with a dark room or a curtain painted behind it. They are too many
// and too small for true mirrors, so they show the soft light of the side that they mirror, as every other pane
// without one does (reflections.ts).

type Shader = { vertexShader: string; fragmentShader: string }

// What a closed pane throws back to the eye. Goes after the light functions.
export const houseShine = `${storedGLSL}
vec3 houseShine(vec3 at,vec3 out_,vec3 eye){
  vec3 look=normalize(eye);
  // Two faces of the sheet throw back about 8% when seen square on.
  float sent=.08+.92*pow(1.-clamp(dot(look,out_),0.,1.),5.);
  return sent*storedLight(at,inverseTransformDirection(reflect(-look,out_),viewMatrix));
}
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
    'varying vec3 vHouse;flat varying vec3 vHang;\n' +
    paneTilt +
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
        reflectedLight.indirectSpecular=houseShine(vHouse,normal,vViewPosition);`,
      )
}

export function houseWindow(m: T.MeshStandardMaterial, name: string) {
  m.name = name
  m.customProgramCacheKey = () => 'house-glass'
  m.onBeforeCompile = houseGlass
  return m
}
