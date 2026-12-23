// Dark still water of the gardens, painted by name: every shape called "glazed-water".
// How it looks is in src/renderer/water.ts, and what it mirrors in around.ts.
import * as T from 'three'
import { waterGLSL, waterUniforms } from '../renderer/water.ts'
import { fountain } from './courtSites.ts'

const f = (x: number) => x.toFixed(4)
export function pondWater() {
  const m = new T.MeshStandardMaterial({ roughness: 0.05, vertexColors: true })
  m.customProgramCacheKey = () => 'pond water'
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 pondAt;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         #ifdef USE_INSTANCING
           pondAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
         #else
           pondAt=(modelMatrix*vec4(transformed,1.)).xyz;
         #endif`,
      )
    Object.assign(s.uniforms, waterUniforms)
    s.fragmentShader =
      `varying vec3 pondAt;
       ${waterGLSL}\n` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
         {
           // Lily leaves lie on the water. Their wax throws back the sky, nearly white
           // from low down in A45501S.
           if(vColor.g>.045){
             float low=1.-clamp(normalize(cameraPosition-pondAt).y,0.,1.);
             outgoingLight=totalDiffuse+getIBLIrradiance(normal)*RECIPROCAL_PI*(.04+.75*low*low*low*low);
           }else{
             vec3 up=waterFace(pondAt.xz);
             // The jets of the glass fountain stir its pool: waves that run both ways from
             // the ring where they land and break up without a pattern.
             vec2 round=pondAt.xz-vec2(${f(fountain.x)},${f(fountain.z)});
             float r=length(round);
             if(r<${f(fountain.rim * 1.1)}){
               float e=.03,far=1./(1.+.004*dot(pondAt-cameraPosition,pondAt-cameraPosition));
               vec2 q=pondAt.xz*3.1+1.3*vec2(waterNoise(pondAt.zx*.9),waterNoise(pondAt.xz*.8+7.))+vec2(.7,-.5)*breeze;
               float n=waterNoise(q)+.5*waterNoise(q*2.3+5.);
               vec2 swell=vec2(waterNoise(q+vec2(e,0.))+.5*waterNoise(q*2.3+5.+vec2(2.3*e,0.)),waterNoise(q+vec2(0.,e))+.5*waterNoise(q*2.3+5.+vec2(0.,2.3*e)))-n;
               float off=abs(r-4.4),near=exp(-1.1*off);
               float ring=.02*sign(r-4.4)*sin(off*17.-breeze*5.+3.*waterNoise(round*.7))*exp(-.6*off);
               up=normalize(vec3(-.036*(1.+1.6*near)*swell/e*far+round/max(r,.1)*ring*far,1.).xzy);
             }
             vec3 look=normalize(pondAt-cameraPosition),ray=reflect(look,up);
             ray=normalize(vec3(ray.x+1e-5,max(ray.y,.002),ray.z));
             vec3 seen;
             float known=poolAround(pondAt,ray,seen);
             if(known<1.){
               vec3 flat3=normalize((viewMatrix*vec4(up,0.)).xyz);
               seen=mix(waterPlain(ray,getIBLRadiance(normalize(vViewPosition),flat3,.04)),seen,known);
             }
             vec3 lit=totalDiffuse/max(diffuseColor.rgb,vec3(.004));
             // A reddish tone marks a shallow basin, whose pale floor shows through.
             vec3 murk=mix(vec3(.012,.0125,.0075),vec3(.075,.073,.06),step(.03,vColor.r));
             outgoingLight=waterSeen(pondAt,look,up,seen,lit,murk);
           }
         }
         #endif
         #include <opaque_fragment>`,
      )
  }
  return m
}
