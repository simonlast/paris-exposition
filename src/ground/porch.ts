import { layer } from './tiling.ts'
import { east, line, pitch } from '../places/south/towerSites.ts'

// The paved floor under both long galleries: large pale slabs, two to a bay and three
// deep, with thin joints (A45557S, A45594S). Each was laid by hand, so each lies a few
// millimetres off, and its joints were filled by eye. The plates show their size and
// tone. How far each is off, and where the dust lies, is inferred.
export const porchFloorLift = 0.107
// The kerb along the path is a row of its own, in metres from the post line.
export const porchEdge = { slabs: 0.19, kerb: 0.443 }
// The gravel of the path lies half way up the kerb and falls away from it: about 6 cm of
// stone show in A46158S, and next to nothing in A45557S.
export const gravelBank = { height: 0.045, width: 0.6 }

const f = (n: number) => n.toFixed(3)
// Needs scanPars, hexTiling, wearMap and dustRoad.
export const porchFloors = `
// Metres in from the kerb's outer edge, and the depth of one row. 0 off the porches.
vec2 porchFloor(vec3 at){
  if(at.y<.07||at.y>.16||at.z<285.||at.z>490.) return vec2(0.);
  float e=at.x-${f(line.east.post - porchEdge.kerb)}, w=${f(line.west.post + porchEdge.kerb)}-at.x;
  if(e>-.02&&e<5.3) return vec2(max(e,.001),${f((0.19 - east.wall) / 3)});
  if(w>-.02&&w<5.3) return vec2(max(w,.001),1.270);
  return vec2(0.);
}
float porchDice(vec2 c){return fract(sin(dot(c,vec2(12.989,78.233)))*43758.5);}
Ground porchSlabs(vec2 p,vec2 dx,vec2 dy,vec2 in_,vec4 wear){
  const int FACE=${layer('granite')}, GRIT=${layer('stones')};
  float bay=(p.y-(p.x>0.?${f(line.east.start)}:${f(line.west.start)}))/${f(pitch)}, px=max(length(dx),length(dy));
  // The kerb is laid in shorter stones, whose joints miss those of the slabs.
  const float KERB=${f(porchEdge.kerb - porchEdge.slabs)};
  bool kerb=in_.x<KERB;
  vec2 size=kerb?vec2(KERB,${f(pitch / 4)}):vec2(in_.y,${f(pitch / 2)});
  vec2 at=vec2(kerb?in_.x:in_.x-KERB,bay*${f(pitch)}+(kerb?${f(pitch / 8)}:0.))/size, row=floor(at), part=(at-row)*size;
  if(kerb) row+=vec2(-7.,113.);
  in_.x-=KERB;
  float side=p.x>0.?0.:57.;
  float own=porchDice(row+side), other=porchDice(row+side+31.7), third=porchDice(row+side+71.3);
  vec4 fine=texture(wearMap,p*1.9), broad=texture(wearMap,p.yx*.31+own);
  // Joints of 5 to 13 mm, wider at one end, with nicked edges.
  vec2 wide=.0025+.004*vec2(own,other)+.0015*(part/size.yx-.5)+.003*max(0.,fine.b-.6);
  vec2 edge=min(part,size-part);
  vec2 cut=(1.-smoothstep(wide,wide+.002+.7*px,edge))*min(vec2(1.),2.*wide/max(px,1e-4));
  float joint=max(cut.x,cut.y);
  // The arris is worn round and paler than the face.
  vec2 round_=1.-smoothstep(wide,wide+.014,edge);
  Ground g=hexGround(p*.9+vec2(own,other)*5.,dx*.9,dy*.9,FACE);
  float grain=dot(g.colour,vec3(.33))/.43;
  vec3 face=vec3(.505,.487,.45)*(.85+.25*own)*mix(vec3(1.),vec3(1.015,1.,.965),third)*(.72+.28*grain);
  // Clouds in the cast, and stains that stop at the joint.
  face*=.93+.14*broad.b;
  // Feet keep a band along the middle clean. Dust stays by the wall, in the lee of
  // the posts and in the joints. No streaks: they made planks of the slabs.
  float deep=p.x>0.?${f(0.19 - east.wall)}:${f(0.19 - (line.west.wall - line.west.post))};
  vec2 post=vec2(in_.x-.19,(fract(bay+.5)-.5)*${f(pitch)});
  float foot=1.-smoothstep(.2,.62,length(max(abs(post)-.12,0.))+.3*(broad.g-.5));
  float wall=1.-smoothstep(.02,.42,deep-in_.x+.25*(broad.b-.5));
  float swept=texture(wearMap,p*.39+vec2(own,third)).b, trod=smoothstep(.5,1.5,in_.x)*(1.-smoothstep(deep-1.5,deep-.6,in_.x));
  float dust=clamp(.95*foot+1.05*wall+.34*(1.-trod)*smoothstep(.35,.8,swept)+.16*smoothstep(.5,.85,swept),0.,.9);
  dust*=.55+.6*fine.b;
  g.colour=mix(face,dustTone*(.72+.2*fine.g),.88*dust);
  // Gravel from the path is carried in over the edge, a grain here and there.
  float strewn=(1.-smoothstep(.1,1.1,in_.x))*.55+.62*foot+.6*wall;
  Ground grit=hexGround(p,dx,dy,GRIT);
  float lies_=smoothstep(-.04,.05,grit.height-1.+strewn*(.35+.75*broad.r));
  g.colour*=1.+.07*max(round_.x,round_.y)*(1.-joint);
  float fill=mix(.6,.9,smoothstep(.3,.75,texture(wearMap,p*.63+.4).b+.5*dust));
  g.colour=mix(g.colour,dustTone*fill,joint);
  g.colour=mix(g.colour,dustTone*(.45+.55*grit.colour/.4),.85*lies_);
  // Each slab leans its own way by up to 4 mm in a metre, and dips where it settled.
  vec2 lean_=(vec2(own,third)-.5)*.011+(part/size-.5)*.008*other;
  vec2 lip=round_*sign(part-.5*size)*.3*(1.-joint);
  g.tilt=g.tilt*.4+lean_+lip*(1.-smoothstep(.004,.02,px));
  g.tilt=mix(g.tilt,grit.tilt,lies_);
  g.height=mix(mix(1.,.45,joint*(1.-dust)),1.,lies_);
  return g;
}
`
