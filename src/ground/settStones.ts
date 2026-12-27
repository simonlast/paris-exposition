import { layer } from './tiling.ts'

// Street stones about 14 by 22 cm, laid in rows. A45523S shows them close up:
// worn granite with dark joints, and pale dust that lies in runs along the rows
// and covers whole patches. Only at the edge of a patch do single stones differ.
// Shape, joints and tone share one grid, so no tint cuts through a stone.
// Needs scanPars, hexTiling, wearMap and dustRoad.
export const settStones = `
float dice1(vec2 c){vec3 q=fract(c.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
// Tone and wear of the stones under one long pixel: four of them, or a street smears
// from 15 m on. The photographs keep single stones to the far kerb (A46338S, A47920).
vec2 settsAfar(vec2 at,vec2 across,float cut,float share){
  vec2 sum=vec2(0.);
  for(int i=0;i<4;i++){
    vec2 to=at+across*(float(i)*.25-.375);
    float row=floor(to.y/.145);
    vec2 stone=vec2(floor(to.x/cut+.5*row+.6*dice1(vec2(row,3.7))),row);
    sum+=vec2(dice1(stone+53.),smoothstep(-.16,.14,share-dice1(stone+87.)));
  }
  return .25*sum;
}
// 'at' is metres along and across the rows, 'dusted' from 0 to 1 how much dust
// lies here. 'cut' is the length of a stone and how far the joints between rows
// have opened, both in metres, then 1 for the grey granite with pale worn stones of the square inside the main gate. 'height' is 1 on a stone and 0 in a joint.
Ground settBed(vec2 at,vec2 dx,vec2 dy,float dusted,vec3 cut){
  const int SMOOTH=${layer('granite')}, FILL=${layer('dust')};
  float px=max(length(dx),length(dy)), seen=1.-smoothstep(.04,.13,px);
  // Rows sag and wander a little, as they do where carts have run.
  vec2 bent=at+vec2(0.,.06*(texture(wearMap,at*.04).b-.5));
  float row=floor(bent.y/.145);
  float along=bent.x/cut.x+.5*row+.6*dice1(vec2(row,3.7));
  float n=floor(along), from=n+.3*(dice1(vec2(n,row))-.5), to=n+1.+.3*(dice1(vec2(n+1.,row))-.5);
  if(along<from){ n-=1.; to=from; from=n+.3*(dice1(vec2(n,row))-.5); }
  else if(along>to){ n+=1.; from=to; to=n+1.+.3*(dice1(vec2(n+1.,row))-.5); }
  vec2 stone=vec2(n,row), size=vec2((to-from)*cut.x,.145);
  float own=dice1(stone+19.), other=dice1(stone+53.);
  vec2 q=vec2((along-from)*cut.x,bent.y-row*.145)-.5*size;
  // Worn corners, and joints of about a centimetre that differ from stone to stone.
  vec2 half_=.5*size-.0025-.0035*vec2(own,other);
  half_.y-=.5*cut.y*(.35+1.3*own)+.003*cut.z*other;
  // Where joints are wide, each stone sits a little out of its row (A45561S).
  q.y+=.55*cut.y*(other-.5);
  // Corners are knocked off, each by its own amount.
  float knock=.004+.009*cut.z+(.022+.008*cut.z)*pow(dice1(stone+sign(q)*.31+7.),2.);
  vec2 corner=abs(q)-half_+knock;
  float rim=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-knock+(.003+.006*cut.z+.45*cut.y)*(texture(wearMap,at*4.7+own*9.).g-.5);
  float top=smoothstep(.002+.7*px,-.003-.7*px,rim);
  Ground g=hexGround(at*1.3+vec2(own,other)*7.,dx*1.3,dy*1.3,SMOOTH);
  float grain=dot(g.colour,vec3(.33))/.43;
  // Dust: whole patches, and single stones where a patch thins out. Swept stone stays
  // pale: dark stone beside pale dust looks damp, and nothing is (Simon, 23 December).
  float lies=smoothstep(-.42,.42,dusted-.3-.4*own+.22*(grain-1.));
  lies=mix(smoothstep(.02,.98,dusted),lies,seen);
  vec3 bare=vec3(.298,.284,.26)*mix(1.,.84+.32*other,seen), pale=dustTone*mix(.84,.74+.2*other,seen);
  float share=0.;
  if(cut.z>0.){
    vec2 mid=mix(at,bent-q,seen);
    float many=.62*textureGrad(wearMap,mid*vec2(.052,.083)+.21,dx*.052,dy*.083).b+.38*textureGrad(wearMap,mid.yx*vec2(.43,.27)+.6,dx.yx*.43,dy.yx*.27).b;
    share=.03+.94*smoothstep(.44,.6,many);
  }
  float still=1.-smoothstep(.35,.8,px);
  vec2 afar=vec2(.5);
  if(seen<1.&&still>0.) afar=settsAfar(bent,dot(dx,dx)>dot(dy,dy)?dx:dy,cut.x,share);
  // Inside the gate it was grey granite (A46338S), under a thin, even film of dust.
  bare=mix(bare,vec3(.146,.149,.151)*mix(1.,.88+.24*other,seen),cut.z);
  pale=mix(pale,vec3(.16,.163,.165)*mix(1.,.92+.16*other,seen),cut.z);
  g.colour=mix(bare,pale,lies)*mix(1.,.72+.28*grain,.85);
  // Granite came from more than one quarry: some stones are warmer, some bluer.
  g.colour*=mix(vec3(1.),vec3(.98+.04*own,1.,1.02-.04*own),cut.z*seen);
  g.colour*=1.+(.5-.25*cut.z)*(afar.x-.5)*(1.-seen)*still;
  if(cut.z>0.){
    // Whole patches are worn or dusted nearly white, stone by stone at their edges, and
    // between them the granite lies bare: .34 against .11 of the light in June, dry (A45523S).
    // The bare stone is a little paler here, so that nobody takes it for damp. The
    // patches still show where no stone can be told apart.
    float chance=dice1(stone+87.);
    float worn=mix(share,smoothstep(-.16,.14,share-chance),seen);
    worn=mix(worn,mix(share,afar.y,.9),(1.-seen)*still)*(.7+.3*grain);
    g.colour=mix(g.colour,vec3(.305,.306,.3),cut.z*worn);
  }
  // Too far to tell one stone from the next, a street still looks uneven.
  // Two turned samples whose periods don't meet, or the picture's repeat shows as stripes.
  vec2 turned=mat2(.829,.559,-.559,.829)*at;
  g.colour*=mix(1.+.2*(texture(wearMap,turned*.173).g+texture(wearMap,turned.yx*.0619+.37).b-1.),1.,seen);
  Ground fill=hexGround(at,dx,dy,FILL);
  // Joints hold packed dirt, higher and paler where dust lies.
  vec3 dirt=dustTone*mix(.3,.62,dusted)*(.5+.5*fill.colour/.4);
  // Hooves and hubs polish the crown. Dirt stays on the shoulders.
  float crown=1.-smoothstep(-.05,-.004,rim);
  g.colour*=mix(1.,mix(.84+.2*crown,.9+.12*crown,cut.z),seen);
  // Inside the gate dust has filled many joints level with the stones, whole runs of them.
  float level=cut.z*smoothstep(.28,.58,.6*texture(wearMap,at*.23+.7).b+.4*texture(wearMap,at.yx*.9+.1).b);
  dirt=mix(dirt*mix(1.,.8,cut.z),vec3(.17,.17,.163),.6*level);
  // A wide joint is darkest down its middle.
  dirt*=mix(1.,mix(1.25,.7,smoothstep(.0,.35*cut.y+.002,rim)),step(.01,cut.y)*seen);
  g.colour=mix(g.colour,dirt,(1.-top)*mix(.35,1.,seen)*(1.-.3*level));
  // The head of each stone is a low dome, and no two sit quite level.
  vec2 lean_=vec2(own-.5,other-.5)*.15+q/size*vec2(.17,.24);
  vec2 slope=normalize(max(corner,0.)*sign(q)+1e-5)*smoothstep(-.022,.0,rim)*.5;
  g.tilt=(g.tilt*.5+(lean_+slope)*seen*(1.-.35*cut.z))*top+fill.tilt*.6*(1.-top);
  g.height=top*(.55+.45*crown*(.6+.4*other));
  return g;
}
`
