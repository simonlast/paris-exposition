// Pressed glass of the great vase in Lalique's hall. It is hollow and lets the
// room through: a line of sight bends in the relief, goes on through the vase and
// meets the ceiling, the glazed front or a wall behind it. So the leaves and the
// horses are drawn by what they gather from the room, as in A46182S, where the
// panels toward the entrance are pale and the others grey.
//
// The room is only its box, with the openings that matter. It gives back what
// stands there and adds no light of its own.
import * as T from 'three'
import { lalique, laliqueInside } from './gardenPavilionSites.ts'

const turn = (lalique.bearing * Math.PI) / 180
const middle = [
  lalique.x + (Math.sin(turn) * lalique.depth) / 2,
  lalique.z - (Math.cos(turn) * lalique.depth) / 2,
]
const D = laliqueInside.dining
// The glass over the hall, as a share of the full white of its paint. In A46182S it
// is the brightest thing in the hall, about half as bright again as the wall. The
// vase and the plaster round the panes take the same share.
export const loftLight = 0.3
const n = (v: number) => v.toFixed(5)

export function pressedGlass() {
  const m = new T.MeshStandardMaterial({ roughness: 0.2, vertexColors: true })
  m.userData.smooth = true
  m.customProgramCacheKey = () => 'pressed glass'
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 stand;\nvarying vec2 axis;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vec4 seat=vec4(transformed,1.),core=vec4(0.,0.,0.,1.);
         #ifdef USE_INSTANCING
           seat=instanceMatrix*seat;core=instanceMatrix*core;
         #endif
         seat=modelMatrix*seat;
         stand=vec3(seat.x,seat.y-${n(lalique.floor)},seat.z);
         axis=(modelMatrix*core).xz;`,
      )
    s.fragmentShader =
      `varying vec3 stand;
       varying vec2 axis;
       const float hallHalf=${n(laliqueInside.hall)};
       vec3 toHall(vec3 v){return vec3(v.x*${n(Math.cos(turn))}+v.z*${n(Math.sin(turn))},v.y,v.z*${n(Math.cos(turn))}-v.x*${n(Math.sin(turn))});}
       float inside(vec2 p,vec2 low,vec2 high,float soft){
         vec2 a=smoothstep(low-soft,low+soft,p)*(1.-smoothstep(high-soft,high+soft,p));
         return a.x*a.y;
       }
       float speck(vec3 v){
         vec3 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
         vec4 a=vec4(0.,1.,0.,1.),b=vec4(0.,0.,1.,1.);
         vec4 l=fract(sin((i.x+a)*127.1+(i.y+b)*311.7+i.z*74.7)*43758.5);
         vec4 h=fract(sin((i.x+a)*127.1+(i.y+b)*311.7+(i.z+1.)*74.7)*43758.5);
         l=mix(l,h,f.z);
         vec2 r=mix(l.xz,l.yw,f.x);
         return mix(r.x,r.y,f.y)-.5;
       }
       // What stands at the end of a line through the room.
       vec3 behind(vec3 p,vec3 d){
         // A lamp hangs in a wing: low and white, with three glazed doors at its end.
         if(abs(p.x)>hallHalf){
           if(p.x<0.){p.x=-p.x;d.x=-d.x;}
           vec3 a=vec3(hallHalf,0.,-${n(lalique.wing.depth / 2 - 0.3)}),b=vec3(${n(lalique.half + lalique.wing.out - 0.3)},3.42,${n(lalique.wing.depth / 2 - 0.3)});
           vec3 k=max((a-p)/d,(b-p)/d);
           float reach=min(k.x,min(k.y,k.z));
           vec3 e=p+d*reach;
           if(reach!=k.x)return reach==k.y&&d.y<0.?vec3(.3,.265,.19):vec3(.2,.175,.125);
           if(d.x<0.)return mix(vec3(.2,.175,.125),vec3(.27,.24,.18),inside(e.zy,vec2(-${n(laliqueInside.opening.side)},0.),vec2(${n(laliqueInside.opening.side)},${n(laliqueInside.opening.head)}),.4));
           float leaf=abs(e.z-${n(laliqueInside.leaf.pitch)}*clamp(floor(e.z/${n(laliqueInside.leaf.pitch)}+.5),-1.,1.));
           return mix(vec3(.2,.175,.125),vec3(.86,.9,.9),(1.-smoothstep(.3,.7,leaf))*(1.-smoothstep(2.6,3.2,e.y)));
         }
         vec3 low=vec3(-hallHalf,0.,-hallHalf),high=vec3(hallHalf,5.5,hallHalf);
         vec3 t=max((low-p)/d,(high-p)/d);
         float far=min(t.x,min(t.y,t.z));
         vec3 q=p+d*far;
         const vec3 plaster=vec3(.16,.14,.1);
         if(far==t.y){
           if(d.y<0.)return vec3(.3,.265,.19);
           // The frost is coarser than the ribs, so they run together.
           vec3 vault=vec3(.27,.24,.18);
           float edge=max(abs(q.x),abs(q.z))/hallHalf;
           return mix(vault,plaster,smoothstep(.6,1.,edge));
         }
         if(far==t.z&&d.z>0.){
           float glass=inside(q.xy,vec2(-2.5,.3),vec2(2.5,4.75),.5);
           glass*=1.-.45*smoothstep(.4,.05,abs(abs(q.x)-1.18));
           return mix(plaster,vec3(.86,.9,.9),glass);
         }
         if(far==t.x)
           return mix(plaster,vec3(.42,.4,.35),inside(q.zy,vec2(-${n(laliqueInside.opening.side)},0.),vec2(${n(laliqueInside.opening.side)},${n(laliqueInside.opening.head)}),.45)*.8);
         // Past the back wall stand the three windows of the dining room.
         vec3 w=p+d*(-hallHalf-${n(D.depth)}-p.z)/d.z;
         float day=0.;
         for(int k=-1;k<2;k++)
           day+=inside(w.xy,vec2(float(k)*${n(D.window.pitch)}-${n(D.window.half)},${n(D.window.sill)}),vec2(float(k)*${n(D.window.pitch)}+${n(D.window.half)},${n(D.window.head)}),.55);
         return mix(plaster,mix(vec3(.1,.08,.055),vec3(.7,.71,.68),min(day,1.)),inside(q.xy,vec2(-${n(laliqueInside.opening.back)},0.),vec2(${n(laliqueInside.opening.back)},${n(laliqueInside.opening.tall)}),.45)*.8);
       }
      ` +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         {
           vec3 p=toHall(vec3(stand.x-${n(middle[0])},0.,stand.z-${n(middle[1])}));
           p.y=stand.y;
           vec3 gaze=toHall(-normalize(vViewPosition)*mat3(viewMatrix));
           vec3 face=toHall(normalize(vNormal)*mat3(viewMatrix));
           // Each wall of the vase bends the line, so its relief counts twice.
           vec3 out_=toHall(vec3(stand.x-axis.x,1e-5,stand.z-axis.y));
           out_=normalize(vec3(out_.x,0.,out_.z)+1e-5);
           face=normalize(face+(face-out_)*vec3(.55,.35,.55));
           // Pressed glass is never flat: slow waves from the mould, and a fine frost
           // in its tone that is left out where it would be smaller than a pixel.
           float near=1.-smoothstep(.0012,.004,length(fwidth(stand)));
           face=normalize(face+.09*vec3(speck(stand*31.),speck(stand*31.+7.),speck(stand*31.+13.)));
           if(dot(gaze,face)>-.05)face=normalize(face-gaze*(dot(gaze,face)+.05));
           float up=abs(dot(gaze,face));
           // The vase is hollow, so a line goes nearly straight on and only the relief
           // turns it aside. The frost inside spreads it.
           vec3 through=normalize(gaze-.75*(face-out_));
           vec3 seen=.5*behind(p,through+1e-4)
             +.25*behind(p,normalize(through+vec3(.24,.16,-.2)))
             +.25*behind(p,normalize(through+vec3(-.2,-.18,.24)));
           // Glass gathers light in its raised parts and loses it in its hollows.
           float body=dot(vColor.rgb,vec3(.3333));
           totalEmissiveRadiance+=seen*vec3(.93,.98,.95)*mix(.03,.62,body*body)*mix(.4,1.,up)*(1.+.9*smoothstep(2.1,2.9,stand.y));
           // Its frosted outer face gives back what stands before it.
           vec3 back=reflect(gaze,face);
           totalEmissiveRadiance+=(.5*behind(p,back+1e-4)+.25*behind(p,normalize(back+vec3(.4,.35,-.4)))
             +.25*behind(p,normalize(back+vec3(-.4,-.25,.4))))*mix(.3,.075,up*up)*(.15+1.2*body);
           diffuseColor.rgb*=.2;
           // In A46182S the vase is nearly as light as the wall and as warm as the room.
           totalEmissiveRadiance*=vec3(1.95,1.8,1.5)*${loftLight}*(1.+near*(.22*speck(stand*420.)+.16*speck(stand*170.)));
         }`,
      )
  }
  return m
}
