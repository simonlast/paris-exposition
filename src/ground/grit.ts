// Loose stones that stand up. A flat picture of gravel, seen from standing height a few
// metres off, is squeezed four to ten times and turns into dashes like wood grain. Here the
// line of sight is followed through one layer of single stones, each with its own place,
// size, tone and turn, so the eye meets the side of the nearest stone and the dark between
// two. First built for A45409S by the French gallery's thread.
//
// Every stone stays inside its own cell of the grid, so a ray that visits the cells in
// order cannot miss one. Lengths are in cells and nothing reads a picture. The caller fades
// the layer out before a stone is finer than a dot.
export const looseGrit = `
vec4 gritRoll(vec2 id){
  vec4 q=fract(id.xyxy*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33);
  return fract((q.xxyz+q.yzzw)*q.zywx);
}
// Where a ray meets the stone of one cell, in cells along the ray, or -1. A stone sinks
// into trodden dust until only its back shows. 'n' comes out as the slope of its face.
float gritMet(vec2 id,vec3 from,vec3 ray,float sunk,float fill,out vec3 n){
  vec4 roll=gritRoll(id);
  float wide=fill*(.17+.2*roll.z*roll.z+.02*roll.x);
  vec3 size=wide*vec3(1.,.62+.34*roll.x,.62+.36*roll.y);
  vec3 heart=vec3(id.x+.5+(roll.x-.5)*(1.-2.*wide),size.y*(.5-sunk*(.6+.6*roll.y)),id.y+.5+(roll.y-.5)*(1.-2.*wide));
  float a=roll.z*37.; mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 o=from-heart, d=ray; o.xz=spin*o.xz; d.xz=spin*d.xz; o/=size; d/=size;
  float A=dot(d,d), B=dot(o,d), C=dot(o,o)-1., root=B*B-A*C;
  if(root<=0.) return -1.;
  root=sqrt(root);
  float in_=(-B-root)/A, out_=(-B+root)/A;
  n=o+d*in_;
  // Broken stone: a pebble with a flat back and four faces struck off it.
  for(int k=0;k<5;k++){
    float f=float(k), turn_=f*1.571+2.4*fract(roll.x*7.1+f*.37), up=k==4?1.:.05+.6*fract(roll.y*5.3+f*.61);
    vec3 face=k==4?normalize(vec3(roll.x-.5,1.6,roll.y-.5)):vec3(cos(turn_)*sqrt(1.-up*up),up,sin(turn_)*sqrt(1.-up*up));
    float towards=dot(face,d), at_=((k==4?.6:.58+.3*fract(roll.z*3.7+f*.23))-dot(face,o))/towards;
    if(towards<0.){ if(at_>in_){ in_=at_; n=mix(face,normalize(o+d*at_),.25); } }
    else out_=min(out_,at_);
  }
  if(in_>out_) return -1.;
  float t=in_;
  n=normalize(n/size);
  n.xz=n.xz*spin;
  return t;
}
struct Grit{float far,height,tone;vec3 normal;};
// 'fill' is how much of its cell the largest stone takes, from 0 to 1.
// 'at' is the place on the ground in cells, 'look' the line of sight, y down, in the same frame.
Grit gritStanding(vec2 at,vec3 look,float share,float sunk,float fill){
  Grit s=Grit(-1.,0.,.5,vec3(0.,1.,0.));
  float top=.58*fill;
  float down=max(.09,-look.y), last=top/down;
  vec3 ray=vec3(look.x,-down,look.z), from=vec3(at.x,0.,at.y)-ray*last;
  vec2 way=ray.xz, id=floor(from.xz), turn=mix(vec2(-1.),vec2(1.),step(vec2(0.),way)), span=1./max(abs(way),vec2(1e-4));
  vec2 next=(id+max(turn,0.)-from.xz)*turn*span;
  for(int k=0;k<10;k++){
    vec4 roll=gritRoll(id);
    if(roll.w<share){
      vec3 n; float t=gritMet(id,from,ray,sunk,fill,n);
      if(t>0.&&t<last){ s=Grit(t,(from.y+ray.y*t)/top,fract(roll.w*91.7+roll.x*13.),n); break; }
    }
    if(min(next.x,next.y)>last) break;
    if(next.x<next.y){next.x+=span.x;id.x+=turn.x;}else{next.y+=span.y;id.y+=turn.y;}
  }
  s.far=s.far<0.?-1.:last-s.far;
  return s;
}
// Does another stone stand between this point and the sun? 'lean' is how far the sun's ray
// runs along the ground while it climbs one unit.
float gritShade(vec3 from,vec2 lean,float share,float sunk,float fill){
  vec3 ray=vec3(lean.x,1.,lean.y), n;
  vec2 last=floor(from.xz)-7.;
  float lit=1.;
  for(int k=0;k<3;k++){
    vec2 id=floor(from.xz+lean*fill*(.04+.21*float(k)));
    if(id==last) continue;
    last=id;
    if(gritRoll(id).w<share&&gritMet(id,from,ray,sunk,fill,n)>.015) lit=0.;
  }
  return lit;
}
`
