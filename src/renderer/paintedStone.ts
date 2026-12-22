import * as T from 'three'
import { scanGLSL } from './scans.ts'

// The surface of every form that carries its own paint: domes, reeded walls,
// vases, carved panels. The paint gives the colour. This adds what a scan and
// the weather give: pores and grit with their relief, slow stains, threads of
// rain, mud and a dark line at the foot. It replaced one soft plaster picture
// laid slantwise over everything, which read as smudges.
export function paintedStone(material: T.Material, stone: T.Texture, wear: T.Texture) {
  const jointed = !!material.userData.jointed
  material.customProgramCacheKey = () => 'painted-stone' + (jointed ? '-jointed' : '')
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
      vec3 grainBump;\n` +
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
            // Lay the scan on the nearest of three planes. A little chance in the
            // choice hides the change of plane on a round wall.
            vec3 face=abs(out_)+.10*(scanDice(floor(vWorld.xz*90.)+floor(vWorld.y*90.)).x-.5)*vec3(1.,0.,-1.);
            vec3 along,across=vec3(0.,1.,0.);
            if(face.y>.72){ along=vec3(1.,0.,0.); across=vec3(0.,0.,1.); }
            else along=face.x>face.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
            vec2 uv=vec2(dot(vWorld,along),dot(vWorld,across));
            // Steps on the screen, taken in the round, know nothing of the seam.
            vec3 wx=dFdx(vWorld),wy=dFdy(vWorld);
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
            }else{
            vec2 piece=floor(vSeams.xz),near_=abs(fract(vSeams.xz-.5)-.5)*vSeams.yw;
            // No joint is even: it widens where the lips have crumbled.
            float crumb=textureGrad(stoneScans,vWorld.xz*1.3+vWorld.y*vec2(1.3,.9),wx.xz*1.3,wy.xz*1.3).g;
            vec2 wide_=vec2(mix(.0014,.0062,smoothstep(.35,.75,crumb)));
            vec2 w=max(wide_,.75*pw),line=(1.-smoothstep(w-.5*pw,w+.5*pw,near_))*wide_/w;
            float luck=scanDice(floor(vSeams.xz+.5)+vec2(3.,11.)).x;
            gap=min(1.,max(line.x,line.y))*(.55+.45*luck);
            own=scanDice(piece+floor(vWorld.xz*.09)).y;
            uv+=vec2(own*7.,own*3.);
            }`
                : ''
            }
            vec2 dx=vec2(dot(wx,along),dot(wx,across)),dy=vec2(dot(wy,along),dot(wy,across));
            float px=max(length(wx),length(wy)),upright=1.-smoothstep(.6,.8,abs(out_.y));
            // Pale, colourless paint is plaster or cement. Bright paint takes
            // less of the grain.
            float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
            float stony=smoothstep(.10,.32,hi)*(1.-smoothstep(.28,.48,(hi-lo)/max(hi,.02)));
            float fresh=0.;
            #ifdef USE_COLOR_ALPHA
              fresh=1.-vColor.a;
            #endif
            float much=mix(.14,1.,stony)*(1.-.55*fresh);
            grainBump=vec3(0.);
            float tone=.26*(textureGrad(stoneScans,uv*.19,dx*.19,dy*.19).a*2.-1.);
            float keep=1.-smoothstep(.008,.022,px);
            if(keep>0.){
              vec2 p=uv*.8,gx=dx*.8,gy=dy*.8;
              float e=max(px,.0016);
              vec4 grit=scanStone(stoneScans,p,gx,gy)*2.;
              float h=textureGrad(stoneScans,p,gx,gy).b;
              vec2 rise=vec2(textureGrad(stoneScans,p+vec2(e*.8,0.),gx,gy).b,textureGrad(stoneScans,p+vec2(0.,e*.8),gx,gy).b)-h;
              grainBump=-(along*rise.x+across*rise.y)*clamp(.0022/e,0.,1.1)*keep*much;
              tone+=keep*(.42*(grit.g-1.)+.10*(h*2.-1.));
            }
            vec3 hand=floated(stoneScans,uv,dx,dy,px);
            grainBump+=(along*hand.x+across*hand.y)*much*upright+carved;
            tone+=hand.z*upright;
            diffuseColor.rgb*=1.+much*tone*vec3(.95,1.,1.06);
            diffuseColor.rgb*=(1.+.15*(own-.5)*vec3(1.,1.05,1.2))*(1.-.62*gap)*(1.-.42*hollow);
            if(upright>0.){
              vec2 group=vec2(.55,.031);
              float many=smoothstep(.0,.2,textureGrad(wear,uv*group+.23,dx*group,dy*group).g*2.-1.);
              float drops=rainThreads(uv,px,.15+.85*many)+.30*many;
              diffuseColor.rgb*=1.-much*upright*drops*.32*vec3(.92,1.,1.1);
              float up=vWorld.y;
              if(up<.9){
                float rag=textureGrad(stoneScans,uv*.5,dx*.5,dy*.5).a*2.;
                float base=max(0.,up)+.6*step(up,-.4);
                float splash=1.-smoothstep(.03,.10+.42*rag*rag,base);
                diffuseColor.rgb*=1.-upright*much*(.24*splash+.55*exp(-base*45.))*vec3(.82,1.,1.2);
              }
            }
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal=normalize(normal+mat3(viewMatrix)*grainBump);`,
        )
  }
}
