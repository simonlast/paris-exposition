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
      `varying vec3 vWorld;${jointed ? 'attribute vec4 seams; varying vec4 vSeams;' : ''}\n` +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        ${jointed ? 'vSeams=seams;' : ''}
        #include <project_vertex>`,
      )
    s.fragmentShader =
      `uniform sampler2D stoneScans,wear; varying vec3 vWorld;
      ${jointed ? 'varying vec4 vSeams;' : ''}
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
            float gap=0.,own=0.,hollow=0.; vec3 carved=vec3(0.);
            ${
              jointed
                ? `// Tight joints, some of them opened, and a tone for each piece.
            float pw=max(length(wx),length(wy));
            if(vSeams.w<0.){
              // Flutes, or a net of studs where both counts run. Drawn as a slope, they melt with
              // distance instead of breaking into rings. Each wave fades by how many of its own turns a dot
              // spans, and into its own average: by the longer side of the dot, and into a lighter
              // tone, shade wandered over the bowls of Sèvres' urns with every step.
              vec2 turn=6.28318*vSeams.xz,gx=dFdx(vSeams.xz),gy=dFdy(vSeams.xz);
              vec2 seen=exp(-6.*(gx*gx+gy*gy)),crest=.5-.5*cos(turn)*seen,slope_=sin(turn)*seen;
              carved=-(normalize(cross(vec3(0.,1.,0.),out_))*slope_.x*crest.y+vec3(0.,1.,0.)*slope_.y*crest.x)*.62;
              hollow=1.-crest.x*crest.y;
            }else{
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
            // Pale staff keeps cleaner ledges than stone.
            usedShare=mix(1.,.45,smoothstep(.35,.6,lo)); stainShare=mix(.5,.24,smoothstep(.35,.6,lo));
            // The dust that dims a pale ledge is far lighter than slate, and turned the flat last courses
            // of the roof of Mulhouse white (A45500). Glazed and dark things keep little of it.
            usedShare*=mix(.2,1.,smoothstep(.10,.32,hi));
            // A fresh coat of lime is one even tone (the halls of Sèvres in A47976 and A47088S).
            stainShare*=1.-.6*fresh;
            stoneSkin(stoneScans,wear,vWorld,out_,moved,much,diffuseColor.rgb,grainBump,grainDull);
            grainBump+=carved; grainDull*=much;
            diffuseColor.rgb*=(1.+.15*(own-.5)*vec3(1.,1.05,1.2))*(1.-.62*gap)*(1.-.42*hollow);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal=normalize(normal+mat3(viewMatrix)*grainBump);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+grainDull,.35,1.);`,
        )
  }
}
