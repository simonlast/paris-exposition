// The water of Lalique's basin, never at rest: sixteen jets land in each of eight places round
// the shaft. From there waves run over the whole basin, cross, and come back from its rim and from
// the stone arms (src/renderer/swell.ts). Single drops add small rings (rippleLoop.ts).
import { froth } from '../../renderer/froth.ts'
import { pace } from '../../renderer/swell.ts'
import { prepareRipples, rippleGLSL, type Ripples } from '../../renderer/ripples.ts'
import { fountain } from './courtSites.ts'
import { court, wallBasins } from './gardenSites.ts'

const f = (x: number) => x.toFixed(4)
const eighth = Math.PI / 4
const roll = (n: number) => {
  const v = Math.sin(n * 127.1 + 3) * 43758.5453
  return v - Math.floor(v)
}
// How far from the middle the jets land.
const lands = 3.42,
  // The middle of a side of the basin.
  rim = fountain.rim - 0.33

type P = [number, number]
// The basin's eight sides, and the four arms of stone that stand in it (`tip` and `heart` in
// lalique.ts).
const edge = Array.from({ length: 8 }, (_, k): P => {
  const turn = (k + 0.5) * eighth,
    out = rim / Math.cos(eighth / 2)
  return [Math.sin(turn) * out, Math.cos(turn) * out]
})
const arms = [1, 3, 5, 7].map((k) => {
  const c = Math.cos(k * eighth),
    s = Math.sin(k * eighth)
  const plan: P[] = [
    [0, -0.67],
    [4.7, -0.42],
    [4.7, 0.42],
    [0, 0.67],
  ]
  return plan.map(([u, v]): P => [u * c - v * s, u * s + v * c])
})
const falls = Array.from({ length: 128 }, (_, i) => {
  const turn = ((i % 8) + 0.5) * eighth,
    out = lands + 0.45 * (roll(i) + roll(i + 0.2) - 1),
    aside = 0.4 * (roll(i + 0.4) - 0.5)
  return {
    x: Math.sin(turn) * out + aside * Math.cos(turn),
    z: Math.cos(turn) * out - aside * Math.sin(turn),
    place: i % 8,
  }
})
export const fountainRipples = (): Ripples => ({
  at: [fountain.x, 0.07, fountain.z],
  small: {
    size: 256,
    wide: 1.6,
    frames: 64,
    seconds: 1.6,
    dent: 0.0055,
    fade: 1.8,
    steep: 0.15,
    drops: Array.from({ length: 260 }, (_, i) => ({
      x: 1.6 * roll(i + 0.1),
      z: 1.6 * roll(i + 0.3),
      at: 1.6 * roll(i + 0.7),
      hits: 0.25 + roll(i + 0.9) ** 2,
    })),
  },
  swell: {
    size: 512,
    wide: 14.7,
    rim: edge,
    stones: arms,
    falls,
    runs: 14,
    waves: [
      { long: 1.1, steep: 0.03 },
      { long: 0.8, steep: 0.034 },
      { long: 0.6, steep: 0.044 },
      { long: 0.45, steep: 0.05 },
      { long: 0.35, steep: 0.052 },
      { long: 0.28, steep: 0.052 },
      { long: 0.22, steep: 0.05 },
      { long: 0.17, steep: 0.046 },
    ],
  },
})
// One loop serves all basins. Fountains name this as their `basin`.
let stirs = false
export function stirBasins() {
  if (!stirs) prepareRipples(fountainRipples())
  stirs = true
}

// Needs waterNoise and breeze of src/renderer/water.ts.
export const fountainWaterGLSL = `${rippleGLSL(fountainRipples())}
  // The nearest of the eight places where jets land: how far along and across it \`p\` lies.
  vec3 fallsAt(vec2 p){
    float place=floor(atan(p.x,p.y)/${f(eighth)}),turn=(place+.5)*${f(eighth)};
    vec2 out_=vec2(sin(turn),cos(turn));
    return vec3(dot(p,out_)-${f(lands)},dot(p,vec2(out_.y,-out_.x)),place);
  }
  // Sixteen jets bring four litres a second to each place, some at 16 metres a second. They
  // drag air to the floor of the basin. It comes up as a cloud of bubbles that wells outwards,
  // and lies on top as foam that is closed in the middle and tears into lace as it drifts off.
  // \`far\` is how far out a point lies, 1 where the foam is about to end. x is the foam that
  // hides the water, y how high it stands, z the bubbles under water.
  vec3 churned(vec3 at,vec2 dx,vec2 dy,out float far){
    vec2 q=at.xy,own=vec2(.37,.71)*at.z;
    float out_=length(q*vec2(.8,1.));
    // No eddy carries foam or bubbles this far.
    far=out_/1.35;
    // Nor over the line where the next place begins.
    float edge=smoothstep(0.,.3,.414*(q.x+${f(lands)})-abs(q.y));
    if(out_>3.2||edge<=0.){ far=3.; return vec3(0.); }
    dx*=${f(1 / froth.wide)};dy*=${f(1 / froth.wide)};
    // Eddies push the edge out here and in there, and never rest.
    vec2 eddies=vec2(textureGrad(foam,q*.38+own+vec2(.021,-.017)*breeze,dx*.38,dy*.38).z,
      textureGrad(foam,q*.9-own-vec2(.05,.04)*breeze,dx*.9,dy*.9).z);
    float eddy=eddies.x+eddies.y-1.;
    far=mix(3.,out_*(1.-.75*eddy)/1.35,edge);
    // The raft rides outwards. Two layers take turns, each let go while it can't be seen.
    vec2 ride=q/max(.02,length(q))*.62*smoothstep(0.,.35,out_)*exp(-.9*out_);
    vec2 raft=vec2(0.);
    for(int i=0;i<2;i++){
      float round_=breeze/1.7+.5*float(i)+.13*at.z,go=fract(round_),turn=floor(round_)+.5*float(i);
      vec2 on=(q-ride*(go-.5)*1.7)*${f(1 / froth.wide)}+own+turn*vec2(.29,.53)+(eddies-.5)*.3*smoothstep(.1,.8,out_);
      raft+=(1.-abs(2.*go-1.))*textureGrad(foam,on,dx,dy).xy;
    }
    float tears=mix(.12,1.12,smoothstep(.0,1.,far));
    // What drifts far is thin, and full of holes finer than a bubble's wall.
    float lies=mix(1.,.4,smoothstep(.45,1.,far))*smoothstep(tears-.26,tears+.2,raft.x)*edge;
    float under=exp(-far*far*2.4)*clamp(.8+1.2*eddy,0.,1.);
    return vec3(stirred*lies,raft.y,stirred*under);
  }
  // The slope of the water at \`p\` metres from the shaft, where \`waves\` are those of the whole
  // basin there. \`dx\` and \`dy\` are how far the next pixels lie.
  vec2 stirredSlope(vec2 p,vec2 waves,float far,vec2 dx,vec2 dy){
    // Steep where it boils, and rings of single drops round it: dense where the jets land, and
    // none a few steps farther out. The second layer lies turned and runs at another pace, so
    // nothing is seen to repeat.
    float here=stirred*exp(-far*far*1.1);
    vec2 slope=(1.+2.2*here)*waves;
    if(here>.02){
      const mat2 turned=mat2(.8,.6,-.6,.8);
      slope+=here*ripple(p,breeze,dx,dy);
      slope+=.7*here*(ripple(turned*p*.83+.37,breeze*.91+.5,turned*dx*.83,turned*dy*.83)*turned);
    }
    return slope;
  }`

// Small basins of Vacherot's garden into which threads of water fall: the middle, how far from
// it they land, and how much they stir. The water of A46722S is bright in a ring under the
// curtain.
const small = [
  { x: court.x, z: court.z, lands: 0.76, much: 1, reach: 2 },
  ...wallBasins.map(([x, z]) => ({ x, z, lands: 0.5, much: 0.6, reach: 1.1 })),
]
export const stirredBasinsGLSL = `
  // The middle, how far from it the threads land, and how much they stir.
  vec4 smallBasin(vec2 at){
    float far;
    ${small
      .map(
        ({ x, z, lands, much, reach }) =>
          `far=length(at-vec2(${f(x)},${f(z)}));
    if(far<${f(reach)}) return vec4(${f(x)},${f(z)},${f(lands)},${f(much)}*smoothstep(${f(reach)},${f(0.55 * reach)},far));`,
      )
      .join('\n    ')}
    return vec4(0.);
  }
  // Rings that run from the threads to both sides, and those the rim sends back, with the rings
  // of drops where the threads land.
  vec2 stirredBasin(vec2 p,vec4 is,vec2 dx,vec2 dy){
    float r=max(.02,length(p)),far=r-is.z,here=exp(-far*far*40.),turn=atan(p.x,p.y),run=0.;
    float soft=length(abs(dx)+abs(dy));
    ${[0.34, 0.23, 0.16, 0.11, 0.075]
      .map((long, i) => {
        const k = f((2 * Math.PI) / long),
          at = `breeze*${f(pace(long))}+${f(i * 2.1)}+1.5*sin(turn*${(i % 3) + 1}.+${f(i)}+breeze*.23)`
        return `run+=smoothstep(.5,.2,soft*${f(1 / long)})*(${f(0.115 - 0.01 * i)}*exp(-abs(far)*${f(0.9 + 0.5 * i)})*sin(abs(far)*${k}-${at})-.045*sin((2.1-r-is.z)*${k}-${at}));`
      })
      .join('\n    ')}
    vec2 slope=run*sign(far)*p/r;
    return stirred*is.w*(slope+.9*here*ripple(p*1.3,breeze*1.1,dx*1.3,dy*1.3));
  }`
export const inBasin = `length(p)<${f(fountain.rim * 1.1)}`
export const basinMiddle = `vec2(${f(fountain.x)},${f(fountain.z)})`
