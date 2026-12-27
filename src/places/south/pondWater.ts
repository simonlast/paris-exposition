// Dark still water of the gardens, painted by name: every shape called "glazed-water".
// How it looks is in src/renderer/water.ts, and what it mirrors in around.ts.
import * as T from 'three'
import { rippleUniforms } from '../../renderer/ripples.ts'
import { waterGLSL, waterUniforms } from '../../renderer/water.ts'
import { basinMiddle, fountainWaterGLSL, inBasin, stirredBasinsGLSL } from './fountainWater.ts'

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
    Object.assign(s.uniforms, waterUniforms, rippleUniforms)
    s.fragmentShader =
      `varying vec3 pondAt;
       ${waterGLSL}
       ${fountainWaterGLSL}
       ${stirredBasinsGLSL}\n` +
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
             vec3 churn=vec3(0.);
             bool runs=${inBasin};
             // Taken for every pool, because a pixel's neighbours are compared.
             vec2 nextX=dFdx(pondAt.xz),nextY=dFdy(pondAt.xz);
             float pixel=length(abs(nextX)+abs(nextY));
             if(runs){
               float far;
               churn=churned(fallsAt(p),nextX,nextY,far);
               vec2 slope=stirred(p,far,nextX,nextY);
               up=normalize(vec3(-slope.x,1.,-slope.y));
             }else{
               vec4 drips=smallBasin(pondAt.xz);
               if(drips.w>0.){
                 vec2 slope=stirredBasin(pondAt.xz-drips.xy,drips,nextX,nextY);
                 up=normalize(up-vec3(slope.x,0.,slope.y));
               }
             }
             vec3 look=normalize(pondAt-cameraPosition),ray=reflect(look,up);
             ray=normalize(vec3(ray.x+1e-5,max(ray.y,.002),ray.z));
             vec3 seen;
             vec3 level_=normalize(vec3(look.x+1e-5,max(-look.y,.002),look.z));
             float known=poolStirred(pondAt,runs?level_:ray,ray,seen);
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
               vec2 deep=p+.42*refract(look,up,.75).xz,stone=deep*30.,own=floor(stone),off=abs(fract(stone)-.5);
               float clear_=smoothstep(.7,.25,pixel*30.);
               float tone=.8+.4*waterNoise(stone*.13)+(.3*waterDice(own)-.15+.15*smoothstep(.36,.47,max(off.x,off.y)))*clear_;
               vec3 floor_=lit*vec3(.036,.043,.044)*tone;
               // Domes of water gather the light into nets that wander over the floor.
               if(pixel<.12) floor_*=mix(1.,1./max(.35,1.+.105*swellBend(deep,breeze,nextX,nextY)),smoothstep(.12,.05,pixel));
               float back=min(1.,1.3*(.02+.98*pow(1.-clamp(-dot(look,up),0.,1.),5.)));
               // Bubbles under water throw the light back, pale and a little green.
               floor_=mix(floor_,lit*vec3(.37,.41,.385),.9*churn.z);
               outgoingLight=mix(floor_,seen,back*(1.-.5*churn.z));
               // The foam rides on lumps of water, lit from one side.
               float heaps=1.;
               #if NUM_DIR_LIGHTS>0
                 vec3 toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
                 heaps=clamp(.25+.75*dot(up,toSun)/max(.2,toSun.y),.25,1.5);
               #endif
               outgoingLight=mix(outgoingLight,lit*vec3(.64,.66,.65)*(.15+1.2*churn.y)*heaps,.9*churn.x);
               #if NUM_DIR_LIGHTS>0
                 outgoingLight+=lit*4.*(1.-churn.x)*pow(max(0.,dot(ray,toSun)),350.);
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
