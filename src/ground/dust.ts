import { layer } from './tiling.ts'

// A dry road of 1925: packed dust with stones half sunk in it. Plate 753 shows
// the fair's own road on 28 April 1925. Laid flat it has 2 to 4 % contrast at
// every size from 1 to 80 cm, pebbles of 1 to 3 cm, drifts of loose stone
// between the wheel lines and pale broken streaks where tyres run.
//
// Two scans of real ground, dust and bedded stones, meet by the height of the
// stones: where there is little loose stone only the tops show. Nothing covers
// the scans with a flat colour, or the ground turns into a painted sheet.
// Needs scanPars, hexTiling and wearMap. The caller applies `tilt` and `sun`.
export const dustRoad = `
struct Dusty{vec3 colour;vec2 tilt;float sun,loose;};
const int DUST=${layer('dust')}, STONES=${layer('stones')};
const vec3 dustTone=vec3(.45,.428,.386);
// Slow hollows of a rolled road, in metres.
float hollows(vec2 p){
  return .035*texture(wearMap,p*.043+.2).b+.011*texture(wearMap,p.yx*.17+.6).b;
}
// 'lane' is metres across and along the traffic, 'more' extra loose stone.
Dusty dusty(vec2 p,vec2 lane,vec2 dx,vec2 dy,vec2 toSun_,float more){
  Dusty d; float px=max(length(dx),length(dy));
  vec2 l=vec2(lane.x+.5*sin(lane.y*.13)+.22*sin(lane.y*.31+2.),lane.y);
  vec4 a=texture(wearMap,l*vec2(.31,.034)+.13), b=texture(wearMap,l*vec2(.093,.021)+.57), c=texture(wearMap,p*.23+.31);
  float broad=texture(wearMap,p.yx*.057+.71).b;
  float ribs=smoothstep(.44,.84,.62*a.b+.28*b.b+.22*(c.b-.3));
  float pale=smoothstep(.62,.8,.7*a.g+.35*b.g-.12+.16*(c.g-.5));
  // Far off, streaks a pixel deep smear into brush strokes, so they fade.
  float far=smoothstep(.012,.07,min(length(dx),length(dy))+.35*px);
  ribs=mix(ribs,.45,.7*far); pale*=1.-.6*far;
  float amount=clamp(mix(.25,.74,ribs)*(1.-.5*pale)+.1*(broad-.5)+more,0.,.95);
  d.loose=amount;
  Ground dust=hexGround(p,dx,dy,DUST), st=hexGround(p,dx,dy,STONES);
  float up=st.height-(1.-amount), s=smoothstep(-.085,.085,up);
  const vec3 light=vec3(.3,.6,.1);
  vec3 kd=dust.colour/.4, ks=st.colour/.4;
  kd=mix(vec3(dot(kd,light)),kd,.22); ks=mix(vec3(dot(ks,light)),ks,.18);
  // Dust has settled on the stones too, so none stays slate dark or chalk white.
  ks=mix(vec3(1.),ks,.78); ks=max(ks,.55+.3*(ks-.55));
  float tone=(.94+.12*broad)*(.97+.06*texture(wearMap,p*.53+.2).b)*(.97+.06*texture(wearMap,p*1.9).b)*(1.+.17*pale)*(1.-.08*ribs);
  d.colour=dustTone*mix(max(vec3(.2),1.+1.25*(kd-1.))*tone*(.82+.3*dust.height),ks*mix(1.,tone,.7)*(.74+.5*st.height),s);
  d.tilt=mix(dust.tilt*1.1,st.tilt*1.15,s);
  // Each stone throws its own short shadow.
  float near=1.-smoothstep(.004,.014,px); d.sun=1.;
  if(near>0.){
    float mine=max(0.,up), shade=0.;
    for(int i=1;i<=3;i++){
      float at=float(i)*.0055;
      shade=max(shade,.03*(max(0.,hexHeight(p+toSun_*at,dx,dy,STONES)-1.+amount)-mine)-.55*at);
    }
    d.sun=1.-.72*near*smoothstep(0.,.0045,shade);
  }
  // Hollows and ruts turn towards the sun and away from it.
  float e=.05+px, h=hollows(p);
  d.tilt-=.9*vec2(hollows(p+vec2(e,0.))-h,hollows(p+vec2(0.,e))-h)/e;
  return d;
}
`
