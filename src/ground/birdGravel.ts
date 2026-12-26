import { standingGLSL } from '../renderer/standing.ts'
import { origin, parterre, strip, villeFrame } from '../places/outer/villePlan.ts'
import { worn } from '../renderer/worn.ts'

// The path in the garden of the birds, read from A45409S at full size: crushed limestone from
// nearly white to dark grey, single stones the size of a walnut, leaf scraps and twigs, and two
// places where stones and earth lie mixed: at the corner of the bed and at the end of the red
// border. The plate shows them dark. Ours are earth with crumbs on it, ragged and bone dry.
// It reads no picture. Each stone carries its own light side, dark foot and shade on the dust.
export const birdGravelGLSL = `
${standingGLSL}
float sprinkle(vec2 p){
  vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(stoneRoll(i).x,stoneRoll(i+vec2(1.,0.)).x,f.x),mix(stoneRoll(i+vec2(0.,1.)).x,stoneRoll(i+1.).x,f.x),f.y);
}
// q: metres in the site. bed: the same place in the frame of the building. dot_: width of a dot
// of the picture at this distance, across the line of sight.
vec3 birdGravel(vec2 q,vec2 bed,vec3 look,float dot_,out vec3 tilt){
  mat2 aside=mat2(.8,.6,-.6,.8);
  float broad=sprinkle(q*.9+3.),hand=sprinkle(aside*q*4.3),finger=sprinkle(aside*q*17.);
  float rag=.55*(hand-.5)+.45*(finger-.5);
  // Where earth shows between the stones.
  float corner_=1.-length((bed-vec2(44.3,-3.1))/vec2(1.75,.8)),foot_=1.-length((bed-vec2(49.7,-1.25))/vec2(1.7,.6));
  float beside_=1.-smoothstep(.0,.95,-.95-bed.y);
  float earth=max(max(.95*smoothstep(-.12,.5,corner_+rag),.6*smoothstep(-.3,.6,foot_+1.7*rag)),.7*smoothstep(.2,1.,beside_+1.2*rag));
  // Soil swept from the bed lies in an uneven line along its kerb.
  vec2 past_=max(max(vec2(${parterre.left.toFixed(2)},${parterre.back.toFixed(2)})-bed,bed-vec2(${parterre.right.toFixed(2)},${parterre.front.toFixed(2)})),0.);
  earth=max(earth,.75*(1.-smoothstep(.02,.14+.42*hand*hand,length(past_)-.03+.12*(finger-.5))));
  earth=max(earth,.12*smoothstep(.56,.82,broad+.5*rag));
  // Feet and the rake keep the middle clear. What is loose lies in drifts where the earth shows:
  // along the borders and the kerb, thick here and thin there.
  float drift=smoothstep(.1,.45,earth)*(.3+.7*smoothstep(.32,.6,.6*hand+.4*broad));
  float fine_=1.-smoothstep(.008,.016,dot_),mid_=1.-smoothstep(.013,.028,dot_),big_=1.-smoothstep(.019,.038,dot_);
  Stones s_=Stones(1e3,0.,vec3(0.,1.,0.),.5);
  // Each layer lies turned against the others, and the line of sight turns with it.
  vec3 look2=vec3(aside*look.xz,look.y).xzy,look3=vec3(aside*aside*look.xz,look.y).xzy;
  int sort_=0;float far_=1e3;
  if(fine_>0.) standing(q,look,.0135,mix(.95,.78,earth),s_);
  if(s_.far<far_){far_=s_.far;sort_=1;}
  if(mid_>0.) standing(aside*q+3.7,look2,.021,mix(.32,.32,earth),s_);
  if(s_.far<far_){far_=s_.far;sort_=2;s_.normal.xz=s_.normal.xz*aside;}
  if(big_>0.) standing(aside*aside*q+9.1,look3,.031,.004+.34*drift,s_);
  if(s_.far<far_){far_=s_.far;sort_=3;s_.normal.xz=s_.normal.xz*aside*aside;}
  float shown_=sort_==3?big_:sort_==2?mid_:fine_;
  vec3 mean=mix(vec3(.345,.311,.265),vec3(.185,.16,.132),earth);
  float t=s_.tone;
  vec3 rock;
  if(sort_==0) rock=mix(vec3(.29,.258,.215),vec3(.125,.105,.086),earth);
  else{
    rock=t<.08?vec3(.17,.154,.134):t<.30?vec3(.29,.265,.232):t<.70?vec3(.375,.342,.296):t<.93?vec3(.475,.44,.388):vec3(.38,.295,.215);
    if(sort_<3) rock=mix(rock,vec3(.365,.33,.282),sort_==1?.5:.25);
    // Crumbs of earth and curled leaves among the largest pieces.
    if(sort_==3&&t<.12+.45*drift) rock=mix(vec3(.075,.06,.046),vec3(.16,.125,.09),fract(t*37.));
    else rock=mix(rock,rock*vec3(.62,.575,.52),earth*(sort_==1?1.:.45));
    // Light from the open sky: full on top, less on the sides, little at the foot.
    rock*=mix(.62,1.08,smoothstep(.0,.75,s_.height))*(.80+.26*s_.normal.y+.12*dot(s_.normal.xz,vec2(.6,.8)));
    // Dust has settled on what lies flat.
    rock=mix(rock,vec3(.385,.35,.30)*(1.-.5*earth),.3*smoothstep(.6,.95,s_.normal.y));
  }
  // Leaf scraps, bark and twigs, lying on top.
  float scrap=0.;vec3 scrapTone=vec3(0.);
  for(int k=0;k<2;k++){
    vec2 g=(k==0?q:aside*q)*(k==0?11.:19.)+float(k)*7.3,id=floor(g),in_=fract(g)-.5;
    vec4 roll=stoneRoll(id+float(k)*31.);
    float a=roll.x*6.283;in_-=.5*(roll.yz-.5);
    vec2 o=mat2(cos(a),-sin(a),sin(a),cos(a))*in_;
    o.y+=.5*o.x*o.x;
    float bit=1.-smoothstep(.75,1.,length(o/vec2(.13+.16*roll.y,.03+.07*roll.z)));
    float many=(k==0?.01:.015)+.5*drift;
    if(roll.w<many&&bit>scrap){scrap=bit;scrapTone=mix(vec3(.075,.058,.042),vec3(.20,.145,.085),fract(roll.w*57.));}
  }
  rock=mix(rock,scrapTone,scrap*(1.-smoothstep(.02,.045,dot_)));
  // Farther off than single stones can be seen, handfuls still differ.
  mean*=1.+.10*(hand-.5)+.12*(finger-.5);
  tilt=vec3(s_.normal.x,0.,s_.normal.z)*(.35*shown_/max(.45,s_.normal.y));
  return mix(mean,rock,shown_)*(1.+.10*(broad-.5));
}
`

// The strip of lawn between the grey border and the hedge. The plate has it dense, deep olive to
// fresh green in broad soft patches, half as bright as the other lawns of the fair, and no blade
// stands out as straw. `tuft` is tussock() at the place, `blade` how light this blade is.
export const birdLawn = (colour: string, at: string, tuft: string, blade: string) =>
  worn
    ? `{
      vec2 bed_=${villeFrame}*(${at}-vec2(${origin.x},${origin.z}));
      if(bed_.x>${strip.left.toFixed(2)}&&bed_.x<${strip.right.toFixed(2)}&&bed_.y>${(strip.lawn - 0.1).toFixed(2)}&&bed_.y<${(strip.hedge + 0.2).toFixed(2)}){
        float broad_=.5+.28*sin(1.9*bed_.x+1.3*sin(2.7*bed_.y+.8*bed_.x))+.22*sin(4.3*bed_.x-3.1*bed_.y+2.);
        ${colour}=mix(vec3(.090,.100,.036),vec3(.132,.147,.049),smoothstep(.1,.9,broad_))*(.86+.28*${tuft}.x)*${blade};
      }
    }`
    : ''
