// Dark still water of the pools in Vacherot's garden. A45514 mirrors a pillar of
// the pergola and the open sky in it. Every pixel follows its reflected ray to
// the pergolas and hedges, which are simple boxes here, or else to the sky, so
// the garden is not drawn a second time.
import * as T from 'three'
import { court } from './gardenSites.ts'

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
    const { at, deep, span } = court.pergola
    s.fragmentShader =
      `varying vec3 pondAt;
       // Distance to a box along a ray, or a large number.
       float pondBox(vec3 o,vec3 d,vec3 c,vec3 h){
         vec3 k=1./d,a=(c-o)*k,b=abs(k)*h;
         float n=max(max(a.x-b.x,a.y-b.y),a.z-b.z),e=min(min(a.x+b.x,a.y+b.y),a.z+b.z);
         return e>max(n,0.)?max(n,0.):1e5;
       }\n` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
         {
           // A breath of air on the surface.
           vec3 up=normalize(vec3(.006*sin(pondAt.x*21.+2.*sin(pondAt.z*13.)),1.,.006*sin(pondAt.z*24.+2.*sin(pondAt.x*11.))));
           vec3 look=normalize(pondAt-cameraPosition),ray=reflect(look,up);
           ray+=vec3(1e-5);
           vec3 from=pondAt-vec3(${f(court.x)},0.,${f(court.z)});
           float near=1e5; vec3 tone=vec3(0.);
           bool garden=max(abs(from.x),abs(from.z))<8.4;
           if(!garden){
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
           float grazing=1.-clamp(-dot(look,up),0.,1.);
           outgoingLight=totalDiffuse*.45+mirror*(.09+.91*pow(grazing,4.));
         }
         #endif
         #include <opaque_fragment>`,
      )
  }
  return m
}
