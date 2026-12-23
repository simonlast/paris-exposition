// Dark still water of the pools in Vacherot's garden. A45514 mirrors a pillar of
// the pergola and the open sky in it. Every pixel follows its reflected ray to
// the pergolas and hedges, which are simple boxes here, or else to the sky, so
// the garden is not drawn a second time. The lily pool before the Sèvres
// pavilion mirrors its arches, roses and great urns the same way (A45501S). It is
// worked out in the frame of the garden's plan, before `fit` enlarges it.
import * as T from 'three'
import { axis, fountain, frames, yard } from './courtSites.ts'
import { court } from './gardenSites.ts'
import { basin, fit, garden as sevres, hall, middle, piers, pools, urns, walk } from './sevresSites.ts'

const f = (x: number) => x.toFixed(4)
// Middle of the lily pool on the ground.
const lily = [fit.x + basin.aside, fit.z + fit.scale * (basin.z - sevres.z)].map(f)
// The Cour des Métiers in metres: its middle, and lengths turned from the solved units.
const metiers = { x: axis, z: frames.yard.z }
const yd = (v: number) => f(v * frames.yard.k)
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
    const { at, deep, span } = court.pergola
    s.fragmentShader =
      `varying vec3 pondAt;
       // Distance to a box along a ray, or a large number.
       float pondBox(vec3 o,vec3 d,vec3 c,vec3 h){
         vec3 k=1./d,a=(c-o)*k,b=abs(k)*h;
         float n=max(max(a.x-b.x,a.y-b.y),a.z-b.z),e=min(min(a.x+b.x,a.y+b.y),a.z+b.z);
         return e>max(n,0.)?max(n,0.):1e5;
       }
       float pondDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
       float pondNoise(vec2 p){
         vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
         return mix(mix(pondDice(i),pondDice(i+vec2(1,0)),f.x),mix(pondDice(i+vec2(0,1)),pondDice(i+1.),f.x),f.y);
       }
       // Upright drum: distance and the way its side faces.
       vec4 pondDrum(vec3 o,vec3 d,vec2 c,float r,float low,float top){
         vec2 q=o.xz-c; float a=dot(d.xz,d.xz),b=dot(q,d.xz),h=b*b-a*(dot(q,q)-r*r);
         if(h<0.) return vec4(1e5);
         float t=(-b-sqrt(h))/a,y=o.y+t*d.y;
         return t>0.&&y>low&&y<top?vec4(t,normalize(vec3(q.x+t*d.x,0.,q.y+t*d.z))):vec4(1e5);
       }
       // The lily pool's surroundings. Gives the light that comes back along the ray.
       bool lilyPool(vec3 at){ return length(at.xz-vec2(${lily.join()}))<${f(fit.scale * (basin.pool + 0.4))}; }
       vec4 pondSevres(vec3 o,vec3 d,out vec3 way,out float veil){
         float near=1e5; vec3 tone=vec3(0.); way=vec3(0.,1.,0.); veil=0.;
         // Steeper than this a ray clears the arches and the urns. Both stand far enough
         // off, and the urns and halls all lie north of the pool.
         bool low=d.y<.95*length(d.xz);
         if(low&&d.z<0.){
         ${urns
           .filter((u) => u.s > 0)
           .map(({ x, z }) => {
             const at = `${f(x)},${f(sevres.z + z - basin.z)}`
             return `{
           vec4 h=pondDrum(o,d,vec2(${at}),1.41,3.3,5.2),g=pondDrum(o,d,vec2(${at}),1.1,2.5,3.3),c=pondDrum(o,d,vec2(${at}),.8,5.2,6.2),e=pondDrum(o,d,vec2(${at}),.23,6.2,7.);
           if(g.x<h.x) h=g; if(c.x<h.x) h=c; if(e.x<h.x) h=e;
           if(h.x<near){near=h.x;way=h.yzw;tone=vec3(.62,.59,.52);}
           float t=pondBox(o,d,vec3(${f(x)},1.25,${f(sevres.z + z - basin.z)}),vec3(1.1,1.25,1.13));
           if(t<near){near=t;vec3 p=o+t*d-vec3(${f(x)},1.25,${f(sevres.z + z - basin.z)});way=abs(p.x)>1.09?vec3(sign(p.x),0.,0.):vec3(0.,0.,sign(p.z));tone=vec3(.62,.59,.52);}
         }`
           })
           .join('\n')}
         // Garnitures and halls of the pavilion, east and west.
         for(int k=0;k<2;k++){
           vec3 c=vec3(k==0?${f(hall.out / fit.scale)}:${f(-hall.out / fit.scale)},${f(3.05 / fit.scale)},${f(sevres.z - basin.z + hall.z / fit.scale)});
           float t=pondBox(o,d,c,vec3(${[hall.long / 2, 3.05, hall.deep / 2].map((v) => f(v / fit.scale))}));
           if(t<near){near=t;vec3 p=o+t*d-c;way=abs(p.x)>${f(hall.long / 2 / fit.scale - 0.01)}?vec3(sign(p.x),0.,0.):vec3(0.,0.,sign(p.z));tone=vec3(.60,.57,.50);}
         }
         }
         // Four stepped arches.
         if(low) for(int k=0;k<4;k++){
           vec2 r=vec2(k<2?.7071:-.7071,k==0||k==3?.7071:-.7071);
           vec2 u=vec2(r.y,-r.x);
           float t=(${f(basin.ring - basin.thick / 2)}-dot(o.xz,r))/dot(d.xz,r);
           if(t>0.&&t<near){
             float x=abs(dot(o.xz+t*d.xz,u)),y=o.y+t*d.y;
             bool stone=(x<1.673&&y<.785)||(x<1.586&&y<1.09)||(x<1.5&&y<1.41)||(x<1.367&&y<1.71)||(x<1.183&&y<1.98)||(x<.95&&y<2.21)||(x<.683&&y<2.37)||(x<.418&&y<2.48);
             bool gap=x<${f(basin.open)}&&(y<1.31||x*x+(y-1.31)*(y-1.31)<${f(basin.open ** 2)});
             if(stone&&!gap){near=t;way=vec3(-r.x,0.,-r.y);tone=mix(vec3(.155,.115,.098),vec3(.31,.275,.235),.55*smoothstep(.62,.74,pondNoise(vec2(x*16.+float(k)*9.,y*52.))));}
           }
         }
         // The four floats just beside.
         for(int k=0;k<4;k++){
           float t=pondBox(o,d,vec3(k<2?1.07:-1.07,${f(0.04 + basin.floor)},k==0||k==2?1.07:-1.07),vec3(.09,.1,.09));
           if(t<near){near=t;way=vec3(0.);tone=vec3(.07,.068,.064);}
         }
         // The low wall, and rose bushes with light between them.
         if(low) for(int k=0;k<2;k++){
           float R=k==0?5.45:${f(basin.ring - 0.12)},a=dot(d.xz,d.xz),b=dot(o.xz,d.xz);
           float t=(-b+sqrt(max(0.,b*b-a*(dot(o.xz,o.xz)-R*R))))/a;
           vec3 p=o+t*d;
           float turn=degrees(atan(p.x,p.z)),off=abs(mod(turn,90.)-45.);
           if(t>near) continue;
           if(k==1){ if(off>15.&&p.y<.44){near=t;way=vec3(-p.x,0.,-p.z)/R;tone=vec3(.165,.12,.10);} }
           else{
             float clump=abs(fract(turn/11.6+.5)-.5)*2.;
             vec2 leaf=vec2(turn+400.,p.y*10.);
             float ragged=${f(0.99 + basin.floor)}-.55*clump*clump+.5*(pondNoise(leaf*vec2(.8,.6))-.5)+.25*(pondNoise(leaf*2.1)-.5);
             if(off>16.&&p.y<ragged) veil=smoothstep(0.,.22,ragged-p.y)*smoothstep(.18,.5,pondNoise(leaf*1.3)*.6+pondNoise(leaf*3.1)*.4+.1);
           }
         }
         return vec4(tone,near);
       }\n` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
         {
           // Lily leaves lie on the water. Their wax throws back the sky, nearly white
           // from low down in A45501S.
           if(vColor.g>.09){
             float low=1.-clamp(normalize(cameraPosition-pondAt).y,0.,1.);
             outgoingLight=totalDiffuse+getIBLIrradiance(normal)*RECIPROCAL_PI*(.04+.75*low*low*low*low);
           }else{
           // A breath of air on the surface.
           bool metiers=max(abs(pondAt.x-(${f(metiers.x)})),abs(pondAt.z-${f(metiers.z)}))<${yd(yard.half - yard.canopy)};
           float stir=lilyPool(pondAt)?.0018:metiers?.0016:.006;
           vec3 up=normalize(vec3(stir*sin(pondAt.x*21.+2.*sin(pondAt.z*13.)),1.,stir*sin(pondAt.z*24.+2.*sin(pondAt.x*11.))));
           if(lilyPool(pondAt)){
             // Lazy swells between the leaves, and a fine shiver that softens the edges
             // of what the water mirrors, as in A45501S.
             vec2 q=pondAt.xz*2.3+1.1*vec2(pondNoise(pondAt.zx*1.7),pondNoise(pondAt.xz*1.5+7.));
             up.xz+=.011*(vec2(pondNoise(q),pondNoise(q+19.))-.5)+.007*(vec2(pondNoise(pondAt.xz*31.),pondNoise(pondAt.xz*31.+11.))-.5);
             up=normalize(up);
           }
           // The glass fountain stirs its pool: rings that run out from the shaft and
           // break up in small waves without a pattern.
           vec2 round=pondAt.xz-vec2(${f(fountain.x)},${f(fountain.z)});
           bool jets=length(round)<${f(fountain.rim * 1.1)};
           if(jets){
             float r=length(round),e=.03,far=1./(1.+.004*dot(pondAt-cameraPosition,pondAt-cameraPosition));
             vec2 q=pondAt.xz*3.1+1.3*vec2(pondNoise(pondAt.zx*.9),pondNoise(pondAt.xz*.8+7.));
             float n=pondNoise(q)+.5*pondNoise(q*2.3+5.);
             vec2 swell=vec2(pondNoise(q+vec2(e,0.))+.5*pondNoise(q*2.3+5.+vec2(2.3*e,0.)),pondNoise(q+vec2(0.,e))+.5*pondNoise(q*2.3+5.+vec2(0.,2.3*e)))-n;
             float ring=.012*sin(r*17.+3.*pondNoise(round*.7))*exp(-.35*r);
             up=normalize(vec3(-.036*swell/e*far+round/max(r,.1)*ring*far,1.).xzy);
           }
           vec3 look=normalize(pondAt-cameraPosition),ray=reflect(look,up);
           ray+=vec3(1e-5);
           vec3 from=pondAt-vec3(${f(court.x)},0.,${f(court.z)});
           float near=1e5; vec3 tone=vec3(0.);
           bool garden=max(abs(from.x),abs(from.z))<8.4,lilies=lilyPool(pondAt);
           vec3 way=vec3(0.); float veil=0.;
           if(lilies){
             vec4 h=pondSevres((pondAt-vec3(${lily.join(',0.,')}))/${f(fit.scale)},ray,way,veil);
             near=h.w; tone=h.rgb;
             // Beyond the garden stand trees and pale fronts.
             float rise=ray.y/length(ray.xz),turn=atan(ray.x,ray.z);
             if(near>9e4&&rise<.13+.035*sin(turn*7.)+.02*sin(turn*23.)){near=60.;way=vec3(-ray.x,0.,-ray.z)/length(ray.xz);tone=mix(vec3(.10,.115,.07),vec3(.34,.32,.28),smoothstep(-.2,.5,sin(turn*5.+1.)));}
           }else if(jets){
             // Its cross of four arms and the shaft, mirrored.
             vec3 o=vec3((round.x+round.y)*.7071,pondAt.y,(round.x-round.y)*.7071),d=vec3((ray.x+ray.z)*.7071,ray.y,(ray.x-ray.z)*.7071);
             float t=min(pondBox(o,d,vec3(0.,.55,0.),vec3(4.7,.52,.44)),pondBox(o,d,vec3(0.,.55,0.),vec3(.44,.52,4.7)));
             if(t<near){near=t;vec3 p=o+t*d;tone=mix(vec3(.09,.11,.13),vec3(.3,.3,.28),step(4.65,max(abs(p.x),abs(p.z))));}
             vec4 h=pondDrum(o,d,vec2(0.),.95,1.08,13.6);
             if(h.x<near){near=h.x;float y=o.y+h.x*d.y;tone=mix(vec3(.25,.29,.28),vec3(.42,.44,.41),smoothstep(.75,1.,abs(fract(y/.8)*2.-1.)));}
           }else if(metiers){
             // The octagonal basin: its own low wall, the pylon with its gilt figures, the
             // hedge, then the walls under the canopy with their murals and pillars.
             vec3 o=pondAt-vec3(${f(metiers.x)},0.,${f(metiers.z)});
             if(max(abs(o.x),abs(o.z))<${yd(2.9 * yard.pool)}){
               float t=1e5;
               for(int k=0;k<8;k++){
                 vec2 n=vec2(cos(float(k)*.785398),sin(float(k)*.785398));
                 float c=dot(ray.xz,n); if(c>0.) t=min(t,(${yd(2.735 * yard.pool)}-dot(o.xz,n))/c);
               }
               if(o.y+t*ray.y<${yd(yard.ground - 0.09)}){near=t;tone=vec3(.2,.2,.18);}
             }
             float t=min(pondBox(o,ray,vec3(0.,${yd(0.32)},0.),vec3(${yd(0.47)},${yd(0.53)},${yd(0.47)})),pondBox(o,ray,vec3(0.,${yd(1.8)},0.),vec3(${yd(0.36)},${yd(0.95)},${yd(0.36)})));
             if(t<near){
               near=t; vec3 p=o+t*ray; float across=min(abs(p.x),abs(p.z));
               tone=across<${yd(0.22)}&&p.y>${yd(0.98)}&&p.y<${yd(2.54)}?vec3(.34,.25,.09)*(.6+.8*pondNoise(vec2(across*14.,p.y*7.))):vec3(.33,.315,.275);
             }
             vec2 far=1./abs(ray.xz),off=sign(ray.xz)*o.xz;
             vec2 e=(${yd(yard.hedge)}-off)*far; t=min(e.x,e.y);
             vec3 p=o+t*ray; float along=e.x<e.y?p.z:p.x;
             if(t>0.&&t<near&&abs(along)>${yd(yard.gate)}&&p.y<${yd(1.02)}+.05*sin(along*9.)+.03*sin(along*31.)){near=t;tone=vec3(.05,.068,.034)*(.6+.9*pondNoise(vec2(along,p.y)*16.));}
             if(near>9e4){
               e=(${yd(yard.half - yard.canopy)}-off)*far; t=min(e.x,e.y); p=o+t*ray;
               if(p.y<${yd(7.4)}){
                 near=t; tone=vec3(.42,.40,.35);
                 if(p.y<${yd(6.8)}){
                   e=(${yd(yard.half)}-off)*far; t=min(e.x,e.y); p=o+t*ray; along=e.x<e.y?p.z:p.x;
                   float bay=abs(abs(along)-${yd(4.4)});
// Pillars, sill and murals. Paint this far off mirrors as soft, dark colour.
                   vec2 q=vec2(along,p.y);
                   float dabs=.6*pondNoise(q*vec2(1.1,1.7))+.4*pondNoise(q*vec2(3.7,4.9)+9.);
                   vec3 mural=mix(vec3(.075,.062,.062),vec3(.17,.14,.115),smoothstep(.2,.8,dabs));
                   float stone=max(max(1.-smoothstep(${yd(0.7)},${yd(0.8)},bay),1.-smoothstep(${yd(2.05)},${yd(2.15)},p.y)),smoothstep(${yd(5.65)},${yd(5.75)},p.y));
                   tone=mix(mural,vec3(.27,.25,.21),stone);
                 }
               }
             }
           }else if(abs(pondAt.x-(${f(fit.x)}))<9.6&&abs(pondAt.z-(${f(fit.z)}))<8.2){
             // The four pools of Sèvres: the two halls, with their ledge, over them.
             for(int k=0;k<2;k++){
               vec3 c=vec3(${f(fit.x)}+(k==0?1.:-1.)*${f(hall.out)},3.05,${f(fit.z + hall.z)});
               float t=pondBox(pondAt,ray,c,vec3(${[hall.long / 2, 3.05, hall.deep / 2].map(f).join()}));
               if(t<near){
                 near=t; vec3 p=pondAt+t*ray-c; float y=p.y+3.05,a=abs(p.z);
                 tone=vec3(.62,.59,.53)*(1.-.45*smoothstep(4.2,4.8,y)*step(y,4.86));
                 // The door and the swelling fields of tile on either side of it (A47088S).
                 if(y<4.4){
                   float swell=fract((3.34-a)/.61);
                   tone*=1.-smoothstep(1.55,1.65,a)*(1.-smoothstep(3.3,3.36,a))*(.12+.16*swell+.08*smoothstep(.55,.95,sin(a*75.7)));
                   tone=mix(vec3(.03,.028,.027),tone,smoothstep(1.46,1.56,a));
                 }
               }
               // The loose hedge along the wall, and the post with its blue vase before it.
               c=vec3(${f(fit.x)}+(k==0?1.:-1.)*${f(hall.out - hall.long / 2 - 0.45)},0.,${f(fit.z + hall.z)});
               t=(c.x-pondAt.x)/ray.x;
               vec3 p=pondAt+t*ray-c; float a=abs(p.z);
               if(t>0.&&t<near&&a>2.07&&a<6.35&&p.y<1.34+.5*(pondNoise(vec2(p.z*5.,3.))-.5)+.3*(pondNoise(vec2(p.z*17.,7.))-.5)){
                 near=t; tone=vec3(.05,.062,.032)*(.6+.9*pondNoise(p.zy*16.));
               }
               for(int e=0;e<2;e++){
                 vec3 g=c+vec3((k==0?-1.:1.)*.15,0.,e==0?-4.22:4.22);
                 t=pondBox(pondAt,ray,g+vec3(0.,1.16,0.),vec3(.2,.54,.2));
                 if(t<near){near=t;tone=vec3(.66,.64,.59);}
                 // The vase, an egg.
                 vec3 r=vec3(1.,.74,1.),m=(pondAt-g-vec3(0.,1.98,0.))*r,n=ray*r;
                 float b=dot(m,n)/dot(n,n),w=b*b-(dot(m,m)-.0467)/dot(n,n);
                 t=-b-sqrt(max(w,0.));
                 if(w>0.&&t>0.&&t<near){near=t;tone=mix(vec3(.045,.10,.29),vec3(.20,.33,.52),smoothstep(1.8,2.2,pondAt.y+t*ray.y));}
               }
             }
             // Nearer: the walks with their pots of box, the seats, the piers and hedges
             // and the great urns.
             vec3 o=pondAt-vec3(${f(fit.x + middle.x)},0.,${f(fit.z + middle.z)}),q=vec3(sign(o.x)*o.x,o.y,sign(o.z)*o.z),d=vec3(sign(o.x)*ray.x,ray.y,sign(o.z)*ray.z);
             float t=pondBox(q,d,vec3(6.9,.35,${f((walk.inner + pools.walk) / 2)}),vec3(2.5,.335,${f((pools.walk - walk.inner) / 2)}));
             if(t<near){near=t;tone=vec3(.42,.40,.36);}
             t=pondBox(q,d,vec3(7.3,1.05,${f((walk.inner + pools.walk) / 2)}),vec3(1.65,.38,.3));
             if(t<near){near=t;tone=q.y+t*d.y<1.02?vec3(.13,.11,.09):vec3(.045,.06,.03)*(.6+.9*pondNoise((q+t*d).xy*24.));}
             t=pondBox(q,d,vec3(${f(pools.path - 0.33)},.42,${f(pools.plot + 0.94)}),vec3(.27,.42,.95));
             if(t<near){near=t;tone=vec3(.42,.40,.36);}
             vec3 s=vec3(o.x+(${f(middle.x)}),o.y,o.z+(${f(middle.z)}));
             for(int k=0;k<2;k++){
               float e=k==0?1.:-1.,l=(e*${f(piers.z - 0.28)}-s.z)/ray.z;
               vec3 p=s+l*ray;
               if(l>0.&&l<near&&abs(p.x)<13.8){
                 float a=abs(fract(p.x/2.07)-.5)*2.07;
                 if(a<.275&&p.y<2.52){near=l;tone=vec3(.40,.38,.33);}
                 else if(p.y<1.3&&abs(p.x)>3.1){near=l;tone=vec3(.045,.06,.03)*(.6+.9*pondNoise(p.xy*20.));}
               }
             }
             ${urns
               .map(
                 ({ x, z }) => `{
               vec2 c=vec2(${f(x * fit.scale)},${f(z * fit.scale)});
               vec4 h=pondDrum(s,ray,c,${f(1.41 * fit.scale)},${f(3.3 * fit.scale)},${f(5.2 * fit.scale)}),g=pondDrum(s,ray,c,${f(1.05 * fit.scale)},0.,${f(3.3 * fit.scale)}),j=pondDrum(s,ray,c,${f(0.8 * fit.scale)},${f(5.2 * fit.scale)},${f(6.2 * fit.scale)});
               if(g.x<h.x) h=g; if(j.x<h.x) h=j;
               if(h.x<near){near=h.x;tone=vec3(.42,.40,.35);}
             }`,
               )
               .join('\n')}
             // The water gives back about a third of what stands over it (A47088S).
             // It is a little brown, and takes the blue out of what it mirrors.
             tone*=vec3(1.5,1.36,1.1);
           }else if(!garden){
             // The pool before the Maison de Mulhouse: its fountain, then the house.
             float t=pondBox(pondAt,ray,vec3(-16.1,.5,351.82),vec3(.2,.5,1.5));
             if(t<near){near=t;tone=vec3(.26,.25,.22);}
             t=pondBox(pondAt,ray,vec3(-19.6,5.,351.82),vec3(.8,9.,6.));
             if(t<near){near=t;tone=mix(vec3(.1,.115,.115),vec3(.24,.23,.2),smoothstep(.7,1.9,abs(pondAt.z+t*ray.z-351.82)));}
           }
           for(int k=0;k<3;k++){
             // Pergolas stand on the south, east and north arms.
             if(garden){
               vec3 o=k==0?vec3(from.z,from.y,-from.x):k==1?from:vec3(-from.z,from.y,from.x);
               vec3 d=k==0?vec3(ray.z,ray.y,-ray.x):k==1?ray:vec3(-ray.z,ray.y,ray.x);
               o.x=k==0?-o.x:o.x; d.x=k==0?-d.x:d.x;
               for(int q=0;q<4;q++){
                 vec2 e=vec2(q<2?-1.:1.,q==0||q==2?-1.:1.);
                 float t=pondBox(o,d,vec3(${f(at)}+e.x*${f(deep)},1.45,e.y*${f(span)}),vec3(.21,1.35,.2));
                 if(t<near){near=t;float y=o.y+t*d.y;tone=y>2.55?vec3(.2):mix(vec3(.17,.17,.12),vec3(.34,.32,.27),.5+.5*sin(y*9.+e.x*4.+e.y));}
               }
               float t=pondBox(o,d,vec3(${f(at)},3.3,0.),vec3(.95,.3,2.4));
               if(t<near){
                 vec3 p=o+t*d;
                 bool beam=abs(abs(p.x-${f(at)})-${f(deep)})<.13||fract(p.z/.53+.3)<.32;
                 if(beam){near=t;tone=vec3(.1,.08,.065);}
               }
             }
           }
           // Leafy hedges and shrubs round the rim, ragged along the top.
           vec2 rim=(sign(ray.xz)*${f(court.half + 0.4)}-from.xz)/ray.xz;
           float edge=min(rim.x,rim.y);
           vec3 p=from+edge*ray;
           float along=rim.x<rim.y?p.z:p.x;
           if(garden&&edge<near&&p.y<1.25+.1*sin(along*5.)+.05*sin(along*17.)) tone=vec3(.055,.075,.032)*(1.+.4*sin(along*31.+p.y*40.)),near=edge;
           vec3 flat3=normalize((viewMatrix*vec4(up,0.)).xyz);
           vec3 mirror=near<9e4?tone*getIBLIrradiance(flat3)*.55:getIBLRadiance(normalize(vViewPosition),flat3,.04);
           // Nearly black in the court (A47125S): its walls stand in the shade of their canopy.
           if(metiers&&!jets&&!lilies) mirror*=.6;
           if(lilies&&near<9e4){
             mirror=tone*getIBLIrradiance(normalize((viewMatrix*vec4(way+vec3(0.,.3,0.),0.)).xyz))*RECIPROCAL_PI;
             #if NUM_DIR_LIGHTS > 0
               mirror+=tone*RECIPROCAL_PI*directionalLights[0].color*max(0.,dot((viewMatrix*vec4(way,0.)).xyz,directionalLights[0].direction));
             #endif
           }
           mirror=mix(mirror,vec3(.05,.062,.032)*(.7+.6*pondNoise(ray.xy*90.))*getIBLIrradiance(flat3)*.6,veil);
           // Dust and pollen on still water take the edge off the brightest things.
           if(lilies) mirror*=mix(.62,1.,exp(-1.4*dot(mirror,vec3(.33))));
           float grazing=1.-clamp(-dot(look,up),0.,1.);
           outgoingLight=totalDiffuse*.45+mirror*(.09+.91*pow(grazing,4.));
           }
         }
         #endif
         #include <opaque_fragment>`,
      )
  }
  return m
}
