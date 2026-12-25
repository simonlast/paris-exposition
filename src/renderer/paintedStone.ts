import * as T from 'three'
import { scanGLSL } from './scans.ts'

// The surface of every form that carries its own paint: domes, reeded walls,
// vases, carved panels. The paint gives the colour. This adds what a scan and
// the weather give: pores and grit with their relief, slow stains, threads of
// rain, mud and a dark line at the foot. It replaced one soft plaster picture
// laid slantwise over everything, which read as smudges.
export function paintedStone(material: T.Material, stone: T.Texture, wear: T.Texture) {
  const jointed = !!material.userData.jointed
  const coursed = material.userData.coursed as { tall: number; mean: number } | undefined
  const even = coursed && new T.Color(coursed.mean).toArray().map((v) => v.toFixed(4))
  material.customProgramCacheKey = () =>
    'painted-stone' + (jointed ? '-jointed' : '') + (coursed ? '-coursed' : '')
  material.onBeforeCompile = (s) => {
    s.uniforms.stoneScans = { value: stone }
    s.uniforms.wear = { value: wear }
    s.vertexShader =
      `varying vec3 vWorld;${jointed ? 'attribute vec4 seams; varying vec4 vSeams; varying vec3 vFace;' : ''}\n` +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        ${jointed ? 'vSeams=seams; vFace=normalMatrix*(mat3(instanceMatrix)*vec3(seams.x,0.,seams.z));' : ''}
        #include <project_vertex>`,
      )
    s.fragmentShader =
      `uniform sampler2D stoneScans,wear; varying vec3 vWorld;
      ${jointed ? 'varying vec4 vSeams; varying vec3 vFace; float melted=0.;' : ''}
      ${scanGLSL}
      vec3 grainBump; float grainDull;\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            #ifdef FLAT_SHADED
              vec3 out_=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
            #else
              vec3 out_=normalize(vNormal)*mat3(viewMatrix);
            #endif
            vec2 moved=vec2(0.);
            vec3 wx=dFdx(vWorld),wy=dFdy(vWorld);
            ${
              coursed
                ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(${even}),
              smoothstep(.16,.45,max(length(wx),length(wy))/${coursed.tall.toFixed(3)}));`
                : ''
            }
            ${
              jointed
                ? `// Raised strips finer than a dot: their mean light, and the face of the wall.
            if(vSeams.w>50.){
              melted=smoothstep(.12,.4,max(length(wx),length(wy))/vSeams.y);
              diffuseColor.rgb*=mix(1.,(vSeams.w-100.)/max(.01,dot(vColor.rgb,vec3(.2126,.7152,.0722))),melted);
              out_=normalize(mix(out_,normalize(vFace)*mat3(viewMatrix),melted));
            }`
                : ''
            }
            float gap=0.,own=0.,hollow=0.; vec3 carved=vec3(0.);
            ${
              jointed
                ? `// Tight joints, some of them opened, and a tone for each piece.
            float pw=max(length(wx),length(wy));
            if(vSeams.w<0.){
              // Flutes, or a net of studs where both counts run. Drawn as a
              // slope, they melt into an even tone with distance instead of
              // breaking into rings.
              vec2 wide=abs(vSeams.yw),turn=6.28318*vSeams.xz,crest=.5-.5*cos(turn);
              float seen=1.-smoothstep(.22,.5,pw/min(wide.x,wide.y));
              carved=-(normalize(cross(vec3(0.,1.,0.),out_))*sin(turn.x)*crest.y+vec3(0.,1.,0.)*sin(turn.y)*crest.x)*.62*seen;
              hollow=mix(.30,1.-crest.x*crest.y,seen);
            }else if(vSeams.w<50.){
            vec2 piece=floor(vSeams.xz),near_=abs(fract(vSeams.xz-.5)-.5)*vSeams.yw;
            // No joint is even: it widens where the lips have crumbled.
            float crumb=textureGrad(stoneScans,vWorld.xz*1.3+vWorld.y*vec2(1.3,.9),wx.xz*1.3,wy.xz*1.3).g;
            vec2 wide_=vec2(mix(.0014,.0062,smoothstep(.35,.75,crumb)));
            vec2 w=max(wide_,.75*pw),line=(1.-smoothstep(w-.5*pw,w+.5*pw,near_))*wide_/w;
            float luck=scanDice(floor(vSeams.xz+.5)+vec2(3.,11.)).x;
            gap=min(1.,max(line.x,line.y))*(.55+.45*luck);
            own=scanDice(piece+floor(vWorld.xz*.09)).y;
            moved=vec2(own*7.,own*3.);
            }`
                : ''
            }
            // Pale, colourless paint is plaster or cement. Bright paint takes
            // less of the grain.
            float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
            float stony=smoothstep(.10,.32,hi)*(1.-smoothstep(.28,.48,(hi-lo)/max(hi,.02)));
            float fresh=0.;
            #ifdef USE_COLOR_ALPHA
              fresh=1.-vColor.a;
            #endif
            float much=mix(.14,1.,stony)*(1.-.55*fresh);
            stoneSkin(stoneScans,wear,vWorld,out_,moved,much,diffuseColor.rgb,grainBump,grainDull);
            grainBump+=carved; grainDull*=much;
            diffuseColor.rgb*=(1.+.15*(own-.5)*vec3(1.,1.05,1.2))*(1.-.62*gap)*(1.-.42*hollow);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          ${jointed ? 'if(melted>0.) normal=normalize(mix(normal,normalize(vFace),melted));' : ''}
          normal=normalize(normal+mat3(viewMatrix)*grainBump);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+grainDull,.35,1.);`,
        )
  }
}
