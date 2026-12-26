import { looseGrit } from './grit.ts'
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
${looseGrit}struct Dusty{vec3 colour;vec2 tilt;float sun,loose,open;};
const int DUST=${layer('dust')}, STONES=${layer('stones')};
const vec3 dustTone=vec3(.45,.428,.386);
// Slow hollows of a rolled road, in metres.
float hollows(vec2 p){
  return .035*texture(wearMap,p*.043+.2).b+.011*texture(wearMap,p.yx*.17+.6).b;
}
// How the ground lies between shape and grain, 5 cm to 3 m: raked thin here and thick
// there, pressed by heels, settled. Two turned samples whose repeats never meet. The
// picture is as rough at every size as the path in A45557S. Mean 0, about -1 to 1.
// 'own' is the level of a picture, laid at one metre, whose texel covers the pixel.
float lies(vec2 p,float own){
  vec2 a=mat2(.8,.6,-.6,.8)*p, b=mat2(.342,-.94,.94,.342)*p;
  return 1.1*textureLod(wearMap,a*.287+.13,max(0.,own-1.8)).b+.9*textureLod(wearMap,b*.0817+.41,max(0.,own-3.6)).b-1.;
}
// The same without what is wider than a hand's breadth or two, for clods and heel marks.
float clods(vec2 p,float own){
  vec2 a=mat2(.8,.6,-.6,.8)*p*.71, b=mat2(.342,-.94,.94,.342)*p*.43;
  return 1.9*(textureLod(wearMap,a,max(0.,own-.5)).b-textureLod(wearMap,a,max(own,6.)).b+textureLod(wearMap,b,max(0.,own-1.2)).b-textureLod(wearMap,b,max(own,5.5)).b);
}
// Call this once in a program and choose what goes in beforehand. Written out five times,
// the ground's shader took 146 ms of a frame on a Mac at the avenue's end instead of 29.
// 'look' is the line of sight, y down, in the frame of 'p'.
// 'lane' is metres across and along the traffic, 'more' extra loose stone, 'uneven' how roughly it lies.
Dusty dusty(vec2 p,vec2 lane,vec2 dx,vec2 dy,vec2 toSun_,vec3 look,float more,float uneven){
  Dusty d; float px=max(length(dx),length(dy));
  vec2 l=vec2(lane.x+.5*sin(lane.y*.13)+.22*sin(lane.y*.31+2.),lane.y);
  vec4 a=texture(wearMap,l*vec2(.31,.034)+.13), b=texture(wearMap,l*vec2(.093,.021)+.57), c=texture(wearMap,p*.23+.31);
  float broad=texture(wearMap,p.yx*.057+.71).b;
  float ribs=smoothstep(.44,.84,.62*a.b+.28*b.b+.22*(c.b-.3));
  float pale=smoothstep(.62,.8,.7*a.g+.35*b.g-.12+.16*(c.g-.5));
  // Far off, streaks a pixel deep smear into brush strokes, so they fade.
  float far=smoothstep(.014,.075,px);
  // Nor do they belong on a walk of loose gravel, where nothing drove.
  float crisp=smoothstep(.9,1.25,uneven);
  ribs=mix(ribs,.5,.85*crisp); pale*=1.-.8*crisp;
  ribs=mix(ribs,.45,.8*far); pale*=1.-.6*far;
  float amount=clamp(mix(.25,.74,ribs)*(1.-.5*pale)+.1*(broad-.5)+more,0.,.95);
  // Up close dark patches look damp. There the stones and their shade tell the shape.
  // Farther off they stay weak: seen flat, a dark patch a hand wide turns into a dash.
  float calm=mix(.12,mix(.55,.3,crisp),smoothstep(.005,.022,px));
  float own=log2(max(px*360.,1.)), slow=lies(p,own), small=clods(p,own), bed=(mix(.38,.16,crisp)*slow+small)*calm;
  // Small hollows, a few to a pace, where the stones were kicked out.
  float pock=smoothstep(.42,.8,-small-.12*slow);
  // Loose stone lies in the thick places, and the hollows are trodden bare.
  amount=clamp(amount+.42*uneven*bed,0.,.97);
  d.loose=amount;
  Ground dust=hexGround(p,dx,dy,DUST), st=hexGround(p,dx,dy,STONES);
  float up=st.height-(1.-amount), s=smoothstep(-.085,.085,up);
  const vec3 light=vec3(.3,.6,.1);
  vec3 kd=dust.colour/.4, ks=st.colour/.4;
  kd=mix(vec3(dot(kd,light)),kd,.22); ks=mix(vec3(dot(ks,light)),ks,.18);
  // Dust has settled on the stones too, so none stays slate dark or chalk white.
  ks=mix(vec3(1.),ks,.78); ks=max(ks,.55+.3*(ks-.55));
  float tone=(.94+.12*broad)*(.97+.06*texture(wearMap,p*.53+.2).b)*(.97+.06*texture(wearMap,p*1.9).b)*(1.+.17*pale)*(1.-.08*ribs);
  // Loose gravel keeps the full contrast of its scan: each stone lit on top and dark between.
  ks=mix(ks,max(vec3(.25),1.+mix(1.55,1.2,far)*(ks-1.)),crisp);
  float gaps=mix(.74+.5*st.height,.42+.92*st.height,crisp*(1.-.6*far));
  d.colour=dustTone*mix(max(vec3(.2),1.+1.25*(kd-1.))*tone*(.82+.3*dust.height),ks*mix(1.,tone,.7)*gaps,s);
  d.colour*=max(.5,1.+.3*uneven*bed)*(1.-.18*uneven*calm*calm*pock);
  d.tilt=mix(dust.tilt*1.1,st.tilt*1.15,s);
  float near=1.-smoothstep(.004,.014,px);
  // Skylight does not reach between two stones, nor under the edge of one. Without this,
  // shaded ground is lit evenly from all round and turns into a smooth grey sheet.
  // Its mean stays about the same from near and far, so nothing darkens on approach.
  float deep=mix(.9+.2*(dust.height-.5),mix(.5,1.24,smoothstep(.12,.75,st.height)),mix(s,1.,.35*amount));
  // Dust banked against a stone lies in its shade too.
  deep*=1.-.3*smoothstep(-.12,0.,up)*(1.-smoothstep(0.,.1,up))*amount;
  d.open=mix(1.,deep,near);
  // A pace away the scan has no detail left. Gravel looks much the same at a quarter of
  // its size, so a second reading of it gives the grit and the grain of each stone.
  float fine=1.-smoothstep(.0009,.0026,px), grain=1.;
  if(fine>0.){
    Ground grit=plainGround(p.yx*4.3+.37,dx.yx*4.3,dy.yx*4.3,STONES);
    float g_=dot(grit.colour,light)/.4;
    float much=fine*mix(1.,.45,s);
    grain=mix(1.,clamp(.45+.55*g_,.5,1.6),.75*fine);
    d.colour*=mix(1.,clamp(.45+.55*g_,.5,1.6),.75*much);
    d.tilt+=.5*much*grit.tilt.yx;
    d.open*=mix(1.,.66+.62*grit.height,.8*much);
  }
  // Each stone throws its own short shadow.
  d.sun=1.;
  if(near>0.){
    float mine=max(0.,up), shade=0.;
    for(int i=1;i<=3;i++){
      float at=float(i)*.0055;
      shade=max(shade,.03*(max(0.,hexHeight(p+toSun_*at,dx,dy,STONES)-1.+amount)-mine)-.55*at);
    }
    d.sun=1.-.72*near*smoothstep(0.,.0045,shade);
  }
  // The loose stones stand up out of the bed, in three sorts: grit nearly everywhere, broken
  // stone here and there, and a few larger ones that are still seen across a road. Where feet
  // and wheels go they are pressed into the dust. A stone stands, so what counts is a dot's
  // width across the line of sight. How far the dot reaches along the ground would end them
  // at three paces, and behind that only a smeared picture is left.
  float dot_=min(length(dx),length(dy));
  float seen0=1.-smoothstep(.0028,.006,dot_), seen1=1.-smoothstep(.007,.015,dot_), seen2=1.-smoothstep(.014,.034,dot_);
  if(seen2>0.){
    float sunk=mix(.8,.12,smoothstep(.2,.8,amount)), thick=smoothstep(.1,.8,amount);
    vec3 cell=vec3(.0145,.047,.15), share=vec3(.3+.68*smoothstep(.1,.7,amount),.05+.4*thick,.06+.44*thick), fill=vec3(1.,1.,.42);
    const mat2 turned=mat2(.8,.6,-.6,.8);
    mat2 way=mat2(1.);
    Grit it=Grit(-1.,0.,.5,vec3(0.,1.,0.));
    float shown=0., most=0.;
    for(int k=0;k<3;k++){
      float seen=k==0?seen0:k==1?seen1:seen2;
      if(k>0) way=turned*way;
      if(seen<=0.) continue;
      most=max(most,seen*share[k]);
      vec3 eye_=vec3(0.,look.y,0.); eye_.xz=way*look.xz;
      Grit m=gritStanding((way*p+3.7*float(k))/cell[k],eye_,share[k],sunk,fill[k]);
      m.far*=cell[k];
      // The nearer one hides the others.
      if(m.far>it.far){ it=m; it.normal.xz=it.normal.xz*way; shown=seen; }
    }
    float lit=1.;
    if(near>0.){
      vec3 spot=vec3(p.x,0.,p.y);
      if(it.far>0.) spot-=vec3(look.x,-max(.09,-look.y),look.z)*it.far;
      way=mat2(1.);
      for(int k=0;k<2;k++){
        if(k>0) way=turned*way;
        if(k==0&&seen0<=0.) continue;
        vec3 from=vec3(0.,spot.y,0.); from.xz=way*spot.xz+3.7*float(k);
        lit*=gritShade(from/cell[k],way*toSun_,share[k],sunk,fill[k]);
      }
    }
    if(it.far>0.){
      // Pale limestone, grey flint and a few brown ones, all under the same dust.
      float t=it.tone;
      vec3 rock=t<.16?vec3(.62,.63,.65):t<.52?vec3(.92,.92,.91):t<.9?vec3(1.24,1.235,1.22):vec3(1.02,.93,.82);
      // Across a road only the palest and the darkest still tell, so they keep their tone.
      rock=mix(rock,vec3(1.04),(.3+.3*smoothstep(.3,.95,it.normal.y))*near);
      rock*=grain;
      // Light from the sky is full on its back, and little of it reaches its foot.
      rock*=mix(1.,mix(.66,1.3,smoothstep(0.,.6,it.height)),1.-near);
      d.colour=mix(d.colour,dustTone*tone*rock,shown);
      // Sunlit dust throws light up at the shaded side, so no side goes black.
      vec2 side=it.normal.xz/max(.3,it.normal.y);
      d.tilt=mix(d.tilt,side/(1.+1.3*length(side)),shown);
      d.open=mix(d.open,mix(.62,1.14,smoothstep(0.,.6,it.height)),shown*near);
      d.sun=mix(d.sun,1.,shown*(1.-near));
    } else d.open*=mix(1.,.86,most*near);
    // Pale dust all round throws light back into so small a shadow.
    d.sun=mix(d.sun,.42+.58*lit,max(shown,most)*near);
  }
  // Hollows and ruts turn towards the sun and away from it.
  float e=.05+px, h=hollows(p);
  d.tilt-=.9*vec2(hollows(p+vec2(e,0.))-h,hollows(p+vec2(0.,e))-h)/e;
  if(uneven>0.&&px<.06){
    float w=.02+px;
    d.tilt-=.024*uneven*(1.-.7*far*crisp)*(1.-smoothstep(.03,.06,px))*vec2(lies(p+vec2(w,0.),own)-slow,lies(p+vec2(0.,w),own)-slow)/w;
  }
  return d;
}
`
