// Gravel that stands up. A flat picture of grit, seen from standing height a few metres off,
// is squeezed four to ten times and turns into dashes. Here the line of sight is followed
// through a layer of single stones, each with its own place, size, tone and tilt, so what is
// seen is the side of the nearest stone and the dark between two of them, from any height.
// Every stone stays inside its own cell of the grid, which is why no cell can be missed.
// It reads no picture. Where a stone is finer than a dot the layer fades to its own mean.
export const standingGLSL = `
vec4 stoneRoll(vec2 id){
  vec3 p=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);
  vec4 q=vec4(p,fract(p.x+p.y*p.z));return fract((q.xxyz+q.yzzw)*q.zywx*vec4(17.3,23.1,31.7,41.9));
}
// far: along the line of sight, from where it meets the ground, so that layers of unlike stones can be told apart.
struct Stones{ float far; float height; vec3 normal; float tone; };
// at: metres on the ground. look: unit line of sight in the same frame, y down. cell: metres.
void standing(vec2 at,vec3 look,float cell,float share,inout Stones best){
  float top=.62,down=max(.05,-look.y);
  vec2 way=look.xz;
  vec3 from=vec3(at.x/cell,0.,at.y/cell)-vec3(way.x,-down,way.y)*(top/down);
  vec3 ray=vec3(way.x,-down,way.y);
  float length2=dot(ray,ray),last=top/down;
  vec2 id=floor(from.xz),turn=sign(way)+step(abs(way),vec2(0.)),
       span=1./max(abs(way),vec2(1e-4)),
       next=((id+max(turn,0.))-from.xz)*turn*span;
  for(int k=0;k<12;k++){
    vec4 roll=stoneRoll(id);
    if(roll.w<share){
      // Unlike sizes with room to move: stones that fill their cell stand in rows.
      float wide=.13+.32*roll.z*roll.z;
      vec3 size=wide*vec3(1.,.62+.3*roll.x,.72+.28*roll.y);
      vec3 heart=vec3(id.x+.5+(roll.x-.5)*(1.-2.*wide),size.y*.42,id.y+.5+(roll.y-.5)*(1.-2.*wide));
      float a=roll.z*37.;mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec3 o=from-heart,d=ray;o.xz=spin*o.xz;d.xz=spin*d.xz;o/=size;d/=size;
      float A=dot(d,d),B=dot(o,d),C=dot(o,o)-1.,root=B*B-A*C;
      if(root>0.){
        float t=(-B-sqrt(root))/A;
        if(t>0.&&t<last&&(t-last)*cell<best.far){
          vec3 n=(o+d*t);
          // Broken stone has faces, not a round back.
          n=normalize(mix(n,floor(n*1.7+.5+.35*(roll.xyz-.5)),.72)/size);
          n.xz=n.xz*spin;
          best.far=(t-last)*cell;best.height=(from.y+ray.y*t)/top;best.normal=n;best.tone=fract(roll.w*91.7+roll.x*13.);
          break;
        }
      }
    }
    if(min(next.x,next.y)>last)break;
    if(next.x<next.y){next.x+=span.x;id.x+=turn.x;}else{next.y+=span.y;id.y+=turn.y;}
  }
}
`
