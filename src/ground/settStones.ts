import { layer } from './tiling.ts'

// Street stones about 14 by 22 cm, laid in rows. A45523S shows them close up:
// worn granite with dark joints, and pale dust that lies in runs along the rows
// and covers whole patches. Only at the edge of a patch do single stones differ.
// Shape, joints and tone share one grid, so no tint cuts through a stone.
// Needs scanPars, hexTiling, wearMap and dustRoad.
export const settStones = `
float dice1(vec2 c){vec3 q=fract(c.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
// 'at' is metres along and across the rows, 'dusted' from 0 to 1 how much dust
// lies here. 'cut' is the length of a stone and how far the joints between rows
// have opened, both in metres, then how much swept stones differ from dusty ones. 'height' is 1 on a stone and 0 in a joint.
Ground settBed(vec2 at,vec2 dx,vec2 dy,float dusted,vec3 cut){
  const int SMOOTH=${layer('granite')}, FILL=${layer('dust')};
  float px=max(length(dx),length(dy)), seen=1.-smoothstep(.03,.11,px);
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
  half_.y-=.5*cut.y*(.6+.8*own);
  // Corners are knocked off, each by its own amount.
  float knock=.004+.022*pow(dice1(stone+sign(q)*.31+7.),2.);
  vec2 corner=abs(q)-half_+knock;
  float rim=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-knock+.003*(texture(wearMap,at*4.7+own*9.).g-.5);
  float top=smoothstep(.002+.7*px,-.003-.7*px,rim);
  Ground g=hexGround(at*1.3+vec2(own,other)*7.,dx*1.3,dy*1.3,SMOOTH);
  float grain=dot(g.colour,vec3(.33))/.43;
  // Dust: whole patches, and single stones where a patch thins out. Swept stone stays
  // pale: dark stone beside pale dust looks damp, and nothing is (Simon, 23 December).
  float lies=smoothstep(-.42,.42,dusted-.3-.4*own+.22*(grain-1.));
  lies=mix(smoothstep(.02,.98,dusted),lies,seen);
  vec3 bare=vec3(.298,.284,.26)*mix(1.,.84+.32*other,seen), pale=dustTone*mix(.84,.74+.2*other,seen);
  pale*=1.+.1*cut.z;
  g.colour=mix(bare,pale,lies)*mix(1.,.72+.28*grain,.85);
  // Too far to tell one stone from the next, a street still looks uneven.
  // Two turned samples whose periods don't meet, or the picture's repeat shows as stripes.
  vec2 turned=mat2(.829,.559,-.559,.829)*at;
  g.colour*=mix(1.+.2*(texture(wearMap,turned*.173).g+texture(wearMap,turned.yx*.0619+.37).b-1.),1.,seen);
  Ground fill=hexGround(at,dx,dy,FILL);
  // Joints hold packed dirt, higher and paler where dust lies.
  vec3 dirt=dustTone*mix(.2,.62,dusted)*(.5+.5*fill.colour/.4);
  // Hooves and hubs polish the crown. Dirt stays on the shoulders.
  float crown=1.-smoothstep(-.05,-.004,rim);
  g.colour*=mix(1.,.84+.2*crown,seen);
  g.colour=mix(g.colour,dirt,(1.-top)*mix(.35,1.,seen));
  // The head of each stone is a low dome, and no two sit quite level.
  vec2 lean_=vec2(own-.5,other-.5)*.15+q/size*vec2(.17,.24);
  vec2 slope=normalize(max(corner,0.)*sign(q)+1e-5)*smoothstep(-.022,.0,rim)*.5;
  g.tilt=(g.tilt*.5+(lean_+slope)*seen)*top+fill.tilt*.6*(1.-top);
  g.height=top*(.55+.45*crown*(.6+.4*other));
  return g;
}
`
