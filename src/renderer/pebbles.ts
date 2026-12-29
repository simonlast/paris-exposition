// Single pebbles on packed dust. A flat picture of gravel, seen from standing height a few
// metres off, is squeezed four to ten times and turns into dashes. Plate 753 shows round
// stones of 1 to 3 cm instead, each with a lit back and a small shadow. So the line of sight
// is followed through one sparse layer of real stones: at most four cells, and no picture is
// read. Every stone stays inside its own cell, so none is missed.
//
// Needs dust.ts before it. Lengths are in cells of `pebbleCell` metres. The layer fades before a stone is finer than a dot.
export const pebbles = `
const float pebbleCell=.055;
vec4 pebbleRoll(vec2 id){
  vec4 q=fract(id.xyxy*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33);
  return fract((q.xxyz+q.yzzw)*q.zywx);
}
// Where a ray meets the stone of one cell, or -1. 'n' comes out as the slope of its face.
float pebbleMet(vec2 id,vec4 roll,vec3 from,vec3 ray,out vec3 n){
  float r=.06+.15*roll.z*roll.z*roll.z*roll.z+.06*roll.x;
  vec3 size=r*vec3(1.,.62+.2*roll.y,.7+.3*roll.x);
  vec3 o=from-vec3(id.x+.5+(roll.x-.5)*(1.-2.*r),size.y*.45,id.y+.5+(roll.y-.5)*(1.-2.*r));
  float a=roll.w*43.; mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 d=ray; o.xz=spin*o.xz; d.xz=spin*d.xz; o/=size; d/=size;
  float A=dot(d,d),B=dot(o,d),root=B*B-A*(dot(o,o)-1.);
  if(root<=0.) return -1.;
  float t=(-B-sqrt(root))/A;
  n=o+d*t;
  // Broken, not turned on a lathe: the round face leans towards a few flat ones.
  n=normalize(n+.45*(floor(n*1.7+roll.xyz)+.5-n*1.7-roll.xyz));
  // Bright dust all round throws light into the sides, so they are never as steep as they look.
  n=normalize(normalize(n/size)+vec3(0.,.95,0.)); n.xz=n.xz*spin;
  return t;
}
// 'at' is the place on the ground in metres, 'look' the line of sight, y down, and 'lean' how
// far the sun's ray runs while it climbs one unit. Gives the slope of a stone in xy, its tone
// in z and how much of the dot it fills in w. 'lit' darkens where a stone keeps the sun off.
vec4 pebble(vec2 at,vec3 look,vec2 lean,float share,float px,out float lit){
  lit=1.;
  float keep=1.-smoothstep(.0045,.012,px);
  if(keep<=0.) return vec4(0.);
  at/=pebbleCell;
  const float top=.36;
  vec3 ray=vec3(look.x,-max(.1,-look.y),look.z);
  float last=top/-ray.y;
  vec3 from=vec3(at.x,0.,at.y)-ray*last,n;
  vec2 id=floor(from.xz),turn=mix(vec2(-1.),vec2(1.),step(vec2(0.),ray.xz)),span=1./max(abs(ray.xz),vec2(1e-4));
  vec2 next=(id+max(turn,0.)-from.xz)*turn*span;
  vec4 stone=vec4(0.); vec3 foot=vec3(at.x,0.,at.y);
  for(int k=0;k<4;k++){
    vec4 roll=pebbleRoll(id);
    if(roll.w<share){
      float t=pebbleMet(id,roll,from,ray,n);
      if(t>0.&&t<last){ foot=from+ray*t; stone=vec4(n.xz/max(n.y,.3),fract(roll.w*91.7+roll.x*13.),1.); break; }
    }
    if(min(next.x,next.y)>last) break;
    if(next.x<next.y){next.x+=span.x;id.x+=turn.x;}else{next.y+=span.y;id.y+=turn.y;}
  }
  // The stone that stands towards the sun, half its height away.
  vec2 by=floor(foot.xz+lean*.12);
  vec4 roll=pebbleRoll(by);
  if(roll.w<share&&stone.w<.5&&pebbleMet(by,roll,foot,normalize(vec3(lean.x,1.,lean.y)),n)>.01) lit=1.-.9*keep;
  stone.w*=keep;
  return stone;
}
// Lays the pebbles on a road of dust.ts, thick where it has loose stone and thin where wheels
// ran. The dust strays from its mean half as much again as the scan, so that the road has the
// contrast of plate 753 at every size from 1 to 25 cm: 6 % close by, 4 % a pace wide. From some
// ten metres on it strays less: there the dry roads are even, and only tyre lines run over them
// (A45522S, A45486). Loose gravel, chips 1, keeps its unevenness as far as one sees it (A48004S).
void strew(inout Dusty d,vec2 at,vec3 look,vec2 lean,float px,float chips){
  float stray=dot(d.colour,vec3(.3,.6,.1))/.43-.93;
  d.colour*=clamp(1.+mix(.55,mix(-.35,1.2,chips),smoothstep(.004,.014,px))*stray,.6,1.35);
  float lit; vec4 stone=pebble(at,look,lean,clamp(1.2*d.loose-.04,.18,.85),px,lit);
  d.colour=mix(d.colour,dustTone*mix(vec3(.85,.84,.83),vec3(1.75,1.72,1.68),sqrt(stone.z)),stone.w);
  d.tilt=mix(d.tilt,stone.xy,stone.w);
  d.sun=mix(d.sun*lit,1.,stone.w);
}
`

// Loose gravel, as raked in a court: one round stone against the next, on the plate A48004S no larger
// than a finger's tip. A scan of it, squeezed by the low look, turned into dark dashes like bark. So three
// layers of the stones above lie over each other, each turned its own way, or their rows show. Farther off
// each layer grows with the dot, so that the court stays grainy to its back and nothing glitters. Feet have
// pressed broad paler bands into it, where fewer stones stand up. This takes half the time of dusty().
//
// 'px' is the width of a dot on the ground, across the line of sight, and 'rough' says how much the
// stones stand up. Call it instead of dusty() and strew().
export const looseStones = `
float chipMet(vec2 id,vec4 roll,vec3 from,vec3 ray,out vec3 n){
  float r=.13+.2*roll.z*roll.w;
  vec3 size=r*vec3(1.,.6+.25*roll.y,.7+.3*roll.x);
  vec3 o=from-vec3(id.x+.5+(roll.x-.5)*(1.-2.*r),size.y*.35,id.y+.5+(roll.y-.5)*(1.-2.*r));
  float a=roll.w*43.; mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 d=ray; o.xz=spin*o.xz; d.xz=spin*d.xz; o/=size; d/=size;
  float A=dot(d,d),B=dot(o,d),root=B*B-A*(dot(o,o)-1.);
  if(root<=0.) return -1.;
  float t=(-B-sqrt(root))/A;
  n=o+d*t;
  n=normalize(n+.5*(floor(n*1.7+roll.xyz)+.5-n*1.7-roll.xyz));
  n=normalize(normalize(n/size)+vec3(0.,.6,0.)); n.xz=n.xz*spin;
  return t;
}
// Slope of a stone in xy, its tone in z, and 1 in w where there is one.
vec4 chip(vec2 at,vec3 look,vec2 lean,out float lit){
  lit=1.;
  const float top=.32;
  vec3 ray=vec3(look.x,-max(.1,-look.y),look.z);
  float last=top/-ray.y;
  vec3 from=vec3(at.x,0.,at.y)-ray*last,n;
  vec2 id=floor(from.xz),turn=mix(vec2(-1.),vec2(1.),step(vec2(0.),ray.xz)),span=1./max(abs(ray.xz),vec2(1e-4));
  vec2 next=(id+max(turn,0.)-from.xz)*turn*span;
  vec4 stone=vec4(0.); vec3 foot=vec3(at.x,0.,at.y);
  for(int k=0;k<4;k++){
    vec4 roll=pebbleRoll(id);
    float t=chipMet(id,roll,from,ray,n);
    if(t>0.&&t<last){ foot=from+ray*t; stone=vec4(n.xz/max(n.y,.3),fract(roll.w*91.7+roll.x*13.),1.); break; }
    if(min(next.x,next.y)>last) break;
    if(next.x<next.y){next.x+=span.x;id.x+=turn.x;}else{next.y+=span.y;id.y+=turn.y;}
  }
  vec2 by=floor(foot.xz+lean*.2);
  if(stone.w<.5&&chipMet(by,pebbleRoll(by),foot,normalize(vec3(lean.x,1.,lean.y)),n)>.01) lit=.68;
  return stone;
}
Dusty gravelled(vec2 p,vec2 dx,vec2 dy,float px,vec3 look,vec2 lean,float rough){
  Ground scan=hexGround(p*1.3,dx*1.3,dy*1.3,STONES); Dusty d; d.loose=.6;
  float cell=.04, o=max(0.,log2(7.*px/cell));
  float w1=texture(wearMap,p*vec2(.11,.047)+.3).b, w2=texture(wearMap,p.yx*vec2(.31,.13)+.6).b, w3=texture(wearMap,p*.021).b;
  float trod=smoothstep(.38,.7,.5*w1+.25*w2+.25*w3);
  float amp=rough*(1.-.6*trod)/(1.+.25*o);
  vec4 q=vec4(0.); float lit=1.;
  for(int i=0;i<3;i++){
    float at=o+float(i)/3., k=floor(at), f=at-k, w=o<=0.?1.:min(1.,4.*min(f,1.-f)), s=cell*exp2(k-float(i)/3.);
    float turn_=.4+float(i)*1.9; mat2 r=mat2(cos(turn_),sin(turn_),-sin(turn_),cos(turn_));
    vec3 l=look; l.xz=r*l.xz; float la; vec4 a=chip(r*p/s+float(i)*7.7,l,r*lean,la);
    a.xy=a.xy*r; w*=a.w;
    q=mix(q,vec4(a.xyz,1.),w); lit=min(lit,la);
  }
  lit=mix(lit,1.,q.w);
  float lum=dot(scan.colour,vec3(.3,.6,.1))/.4*(.42+.92*scan.height);
  float bed=mix(1.,clamp(lum,.45,1.45),mix(.9,.55,smoothstep(.0015,.008,px)));
  float tone=mix(bed*.86,mix(1.,mix(.6,1.3,q.z),amp),q.w);
  vec3 warm=mix(vec3(1.),mix(vec3(1.03,1.,.95),vec3(.97,1.,1.04),fract(q.z*7.)),amp*q.w);
  d.colour=dustTone*vec3(1.02,.98,.95)*tone*warm*(.91+.18*trod)*(.95+.1*w3);
  d.tilt=mix(scan.tilt*rough,q.xy*amp*.65/(1.+.9*max(0.,-dot(q.xy,lean)*amp)),q.w); d.sun=mix(1.,lit,amp);
  return d;
}
`
