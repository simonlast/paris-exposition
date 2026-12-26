// The water of Lalique's basin, never at rest: sixteen jets land in each of eight places round
// the shaft. From there waves run over the whole basin, cross, and come back from its rim and from
// the stone arms (src/renderer/swell.ts). Single drops add small rings (rippleLoop.ts).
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
      { long: 0.6, steep: 0.038 },
      { long: 0.45, steep: 0.04 },
      { long: 0.35, steep: 0.04 },
      { long: 0.28, steep: 0.038 },
      { long: 0.22, steep: 0.034 },
      { long: 0.17, steep: 0.028 },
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
  // How thickly drops fall here, 1 in the middle of a place.
  float fallHere(vec2 p){
    float turn=(floor(atan(p.x,p.y)/${f(eighth)})+.5)*${f(eighth)};
    vec2 out_=vec2(sin(turn),cos(turn));
    float along=dot(p,out_)-${f(lands)},across=dot(p,vec2(out_.y,-out_.x));
    return exp(-along*along*3.-across*across*5.);
  }
  // The slope of the water at \`p\` metres from the shaft, and in z the air in it. \`dx\` and
  // \`dy\` are how far the next pixels lie.
  vec3 stirred(vec2 p,vec2 dx,vec2 dy){
    float here=fallHere(p);
    vec2 slope=swellSlope(p,breeze,dx,dy);
    // Rings of single drops: dense where the jets land, and none a few steps farther out. The
    // second layer lies turned and runs at another pace, so nothing is seen to repeat.
    const mat2 turned=mat2(.8,.6,-.6,.8);
    slope+=1.2*here*ripple(p,breeze,dx,dy);
    slope+=.8*here*(ripple(turned*p*.83+.37,breeze*.91+.5,turned*dx*.83,turned*dy*.83)*turned);
    float froth=waterNoise(p*31.+vec2(3.,-2.)*breeze)*.6+.4*waterNoise(p*67.-vec2(4.,3.)*breeze);
    return vec3(slope,here*smoothstep(.75-.5*here,1.,froth+.25*here));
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
    return is.w*(slope+.9*here*ripple(p*1.3,breeze*1.1,dx*1.3,dy*1.3));
  }`
export const inBasin = `length(p)<${f(fountain.rim * 1.1)}`
export const basinMiddle = `vec2(${f(fountain.x)},${f(fountain.z)})`
