// The water of Lalique's basin, never at rest: sixteen jets land in each of eight places round
// the shaft. Its waves are worked out ahead (src/renderer/rippleLoop.ts), those of the whole
// basin from the places where the jets land, and the small rings of single drops.
import type { Drop } from '../../renderer/rippleLoop.ts'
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
  rim = fountain.rim * Math.cos(eighth / 2)

function falls() {
  const drops: Drop[] = []
  for (let i = 0; i < 720; i++) {
    const turn = ((i % 8) + 0.5) * eighth,
      out = lands + 0.45 * (roll(i) + roll(i + 0.2) - 1),
      aside = 0.4 * (roll(i + 0.4) - 0.5),
      at = 4.8 * roll(i + 0.7),
      hits = 0.3 + roll(i + 0.9)
    const x = Math.sin(turn) * out + aside * Math.cos(turn),
      z = Math.cos(turn) * out - aside * Math.sin(turn)
    drops.push({ x, z, at, hits })
    // The rim throws waves back, as if they came from as far behind it.
    for (const side of [Math.floor(i % 8), (i % 8) + 1]) {
      const nx = Math.sin(side * eighth),
        nz = Math.cos(side * eighth),
        far = 2 * (rim - x * nx - z * nz)
      drops.push({ x: x + far * nx, z: z + far * nz, at, hits: 0.7 * hits })
    }
  }
  return drops
}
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
  whole: {
    size: 256,
    wide: 18,
    frames: 64,
    seconds: 4.8,
    dent: 0.055,
    fade: 0.3,
    steep: 0.085,
    drops: falls(),
    chop: { steep: 0.055, from: 0.15, to: 0.9 },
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
    vec2 slope=rippleWhole(p,breeze,dx,dy);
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
  // The waves of the great basin, taken smaller, and rings of drops where the threads land.
  vec2 stirredBasin(vec2 p,vec4 is,vec2 dx,vec2 dy){
    float far=length(p)-is.z,here=exp(-far*far*40.);
    vec2 slope=.75*rippleWhole(p*2.6+vec2(4.7,1.3),breeze*1.6,dx*2.6,dy*2.6);
    return is.w*(slope+.9*here*ripple(p*1.3,breeze*1.1,dx*1.3,dy*1.3));
  }`
export const inBasin = `length(p)<${f(fountain.rim * 1.1)}`
export const basinMiddle = `vec2(${f(fountain.x)},${f(fountain.z)})`
