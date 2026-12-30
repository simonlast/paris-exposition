// Dark still water of the gardens, painted by name: every shape called "glazed-water".
// How it looks is in src/renderer/water.ts, and what it mirrors in around.ts.
import * as T from 'three'
import { waterGLSL, waterUniforms } from '../../renderer/water.ts'
import { basinMiddle, fountainWaterGLSL, inBasin } from './fountainWater.ts'
// Whoever lays this water also has to know which of it stirs.
export { basinAt } from './fountainWater.ts'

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
       ${waterGLSL}
       ${fountainWaterGLSL}\n` +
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
             // The jets of the glass fountain stir its pool.
             vec2 p=pondAt.xz-${basinMiddle};
             vec4 stir=vec4(0.);
             bool runs=${inBasin};
             // Taken for every pool, because a pixel's neighbours are compared.
             float pixel=length(fwidth(pondAt.xz));
             if(runs){
               stir=stirred(p,pixel);
               up=normalize(vec3(-stir.x,1.,-stir.y));
             }
             vec3 look=normalize(pondAt-cameraPosition),ray=reflect(look,up);
             ray=normalize(vec3(ray.x+1e-5,max(ray.y,.002),ray.z));
             vec3 seen;
             // Among waves nobody sees what is narrower than a hand.
             float known=poolAround(pondAt,ray,runs?4:8,seen);
             if(known<1.){
               vec3 flat3=normalize((viewMatrix*vec4(up,0.)).xyz);
               seen=mix(waterPlain(ray,getIBLRadiance(normalize(vViewPosition),flat3,.04),runs?.04:.1),seen,known);
             }
             vec3 lit=totalDiffuse/max(diffuseColor.rgb,vec3(.004));
             // A reddish tone marks a shallow basin, whose pale floor shows through.
             vec3 murk=mix(vec3(.027,.028,.018),vec3(.075,.073,.06),step(.03,vColor.r));
             if(!runs) outgoingLight=waterSeen(pondAt,look,up,seen,lit,murk);
             else{
               // Clean water over the dark mosaic that lines the basin (pc-fountain-avenue). The
               // waves bend it, which shows them from above. That the floor has it too is inferred.
               vec2 stone=(p+.42*refract(look,up,.75).xz)*30.,own=floor(stone),off=abs(fract(stone)-.5);
               float clear_=smoothstep(.7,.25,pixel*30.);
               float tone=.8+.4*waterNoise(stone*.13)+(.3*waterDice(own)-.15+.15*smoothstep(.36,.47,max(off.x,off.y)))*clear_;
               tone*=1.+clamp(1.6*stir.w,-.45,1.2);
               vec3 floor_=lit*vec3(.036,.043,.044)*tone;
               float back=min(1.,1.3*(.02+.98*pow(1.-clamp(-dot(look,up),0.,1.),5.)));
               outgoingLight=mix(floor_,seen,back);
               outgoingLight=mix(outgoingLight,lit*vec3(.4,.42,.4),.6*min(1.,stir.z));
               #if NUM_DIR_LIGHTS>0
                 vec3 toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
                 outgoingLight+=lit*4.*pow(max(0.,dot(ray,toSun)),350.);
               #endif
             }
             // The colour is only a mark. A photograph's bare paint takes water as dark glass.
             diffuseColor.rgb=vec3(.02);
           }
         }
         #endif
         #include <opaque_fragment>`,
      )
  }
  return m
}
