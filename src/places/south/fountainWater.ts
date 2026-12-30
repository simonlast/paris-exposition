// The water of Lalique's basin, never at rest: sixteen jets land in each of eight places round
// the shaft. Each drop sends out a ring, and from each place low waves run to the rim. Where
// the drops are thickest the water is full of air and pale.
import { fountain } from './courtSites.ts'

const f = (x: number) => x.toFixed(4)
// Needs waterDice, waterNoise and breeze of src/renderer/water.ts.
export const fountainWaterGLSL = `
  // How thickly drops fall here, 1 in the middle of a place. xy is the way to that middle.
  vec3 fallHere(vec2 p){
    float eighth=.7853982,turn=(floor(atan(p.x,p.y)/eighth)+.5)*eighth;
    vec2 out_=vec2(sin(turn),cos(turn)),side=vec2(out_.y,-out_.x);
    float along=dot(p,out_)-3.42,across=dot(p,side);
    return vec3(p-3.42*out_,exp(-along*along*6.-across*across*11.));
  }
  // The slope of the water at \`p\` metres from the shaft, and in z the air in it. \`pixel\` is the
  // size of a pixel there: what is finer than that is left out. w is how far the crests
  // gather the light on the floor.
  vec4 stirred(vec2 p,float pixel){
    vec2 slope=vec2(0.);float focus=0.;
    vec3 here=fallHere(p);
    // One drop at a time in each square of a hand's width, three squares deep.
    float grid=.17,fine=smoothstep(.03,.01,pixel);
    if(fine>0.&&length(here.xy)<1.5){
      vec2 cell=floor(p/grid);
      for(int i=0;i<9;i++){
        vec2 own=cell+vec2(i%3-1,i/3-1);
        float dice=waterDice(own+3.),beat=breeze*(1.5+dice)+7.*dice,since=fract(beat);
        vec2 at=own+vec2(floor(beat)*.37,dice);
        vec2 way=p-(own+.15+.7*vec2(waterDice(at+1.),waterDice(at+9.)))*grid;
        float d=max(length(way),.001),front=.2*since;
        float falls=step(waterDice(at+5.),3.*fallHere((own+.5)*grid).z+.01);
        float ring=sin((d-front)*190.)*exp(-pow((d-front)*42.,2.))*(1.-since)*smoothstep(0.,.1,since);
        slope+=falls*fine*.42*ring*way/d;
      }
    }
    // Waves that run out from the three places nearest to here and cross each other.
    float eighth=.7853982,round_=atan(p.x,p.y)/eighth,first=floor(round_)+.5;
    float broad=smoothstep(.16,.04,pixel);
    for(int i=-1;i<=1;i++){
      float turn=(first+float(i))*eighth,name=mod(first+float(i)+8.,8.);
      // The farthest of the three counts for nothing, so there is no seam where they change.
      float part_=smoothstep(1.5,.8,abs(first+float(i)-round_));
      vec2 way=p-3.42*vec2(sin(turn),cos(turn));
      float d=length(way),own=waterNoise(p*2.3+name*7.+breeze*.5),swell=waterNoise(p*vec2(3.1,2.7)-way/max(d,.05)*breeze*.9+name*3.);
      float fall=smoothstep(.1,.5,d)*exp(-.5*d)*swell*swell*2.2;
      float quick=d*47.-breeze*15.+11.*own,slow=d*23.-breeze*10.+8.*own+name*3.;
      fall*=broad*part_*1.45;
      slope+=way/max(d,.05)*fall*(.075*sin(quick)+.06*sin(slow));
      focus+=fall*(.4*cos(quick)+.3*cos(slow));
    }
    // Between them a small chop that keeps no direction.
    float e=.03;
    vec2 q=p*6.5+vec2(.9,-.7)*breeze+waterNoise(p*2.+breeze*.5);
    float n=waterNoise(q);
    slope-=vec2(waterNoise(q+vec2(e,0.))-n,waterNoise(q+vec2(0.,e))-n)/e*broad*(.07+.16*here.z);
    float froth=waterNoise(p*31.+vec2(3.,-2.)*breeze)*.6+.4*waterNoise(p*67.-vec2(4.,3.)*breeze);
    return vec4(slope,here.z*smoothstep(.75-.5*here.z,1.,froth+.25*here.z),focus);
  }`
export const inBasin = `length(p)<${f(fountain.rim * 1.1)}`
/** Whether a piece of water that lies here is that of the basin. */
export const basinAt = (x: number, z: number) => Math.hypot(x - fountain.x, z - fountain.z) < 0.5
export const basinMiddle = `vec2(${f(fountain.x)},${f(fountain.z)})`
