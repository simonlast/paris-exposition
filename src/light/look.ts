// The one look of the fair: sun, sky, exposure and film for the walk and for every
// photograph. Simon accepted it on 24 December 2026 from round 3 of six views side by side.
// A view gives only the height of its sun, how much of the sky is cloud, and its haze.
// Nothing here may be tuned for a single place. Light is measured against the open clear
// sky: ground of paint 1 under that sky alone, without the sun, has the brightness 1.
// `mist` hangs low under trees, as a share of the light lost in a metre.
export type Weather = { cloud: number; haze: number; mist?: number }

// 21 June, 9:30 by the clock, a clear summer morning. Haze is the share of light lost per metre.
export const walkWeather: Weather = { cloud: 0.05, haze: 0.00023 }

export const globalLook = {
  // The sun against the open sky, and how fast it fades towards the horizon.
  sun: 5.94,
  // How warm the sun is, and how blue the sky, against the plain colours below.
  warm: 1.75,
  cool: 0.7,
  // Light inside a crown falls to this share of what its outer leaves get.
  inner: 0.19,
  // Exposure. `key` is the tone of the middle of the view, `adapt` how far the eye evens out
  // dark and bright views, `hold` the most that the eighth brightest part may reach.
  key: 0.175,
  adapt: 0.42,
  hold: 0.85,
  // A photograph without sky is printed until that part reaches at least this. In the plates of
  // covered walks and rooms it always has the same pale tone, where the eye would see dusk.
  print: 0.5,
  // Film: balance, contrast round middle grey, foot, lift of the black, and a shoulder from `knee` on.
  // Each doubling of the light above it adds the same step, `soft` times .7, so that pale ground, plaster
  // and stone in the sun stay apart and below white. Simon found the one before a touch blown out
  // (27 December 2026): it pressed them all together near its end.
  balance: [1.032, 1, 0.95] as [number, number, number],
  gamma: 1.24,
  foot: 0.0005,
  black: 0.005,
  // So much darker lies shade in the open air, for more contrast (Simon, 27 December 2026: "slightly darker in the
  // shade"). Neither what the sun lights nor the deepest dark changes, so nothing pales and nothing drowns.
  shade: 0.28,
  knee: 0.2,
  soft: 0.2,
  keep: 0.35,
}

// The painted sky of the walk, and the air before far things, against the light on the ground.
// Painted as they are they shine 2.5 times as bright as in the accepted pictures, whose palest
// parts of the sky had the brightness 1.2, and views from above turned to milk. The sky keeps
// more, or its clouds look like rain once the exposure is held for sunlit stone.
export const walkSky = 0.65
// The film pales the blue of the walk's sky with everything else that is bright. So much more colour
// gives it back, and leaves the clouds white.
export const walkBlue = 1.18
export const walkAir = 0.45
// The sun of the walk as red, green and blue, and the white balance of its film. With the warm sun and
// film of the photographs, which mostly lie under cloud, white stone in full sun came out cream.
// Simon found that too warm on 26 December 2026.
export const walkSun = [0.923, 0.867, 0.79] as const
export const walkWhites = [0.99, 1.01, 1.05] as const
// `hold` for the walk. Where sunlit stone and gravel fill the view, its carving went flat and pale
// at what suits a photograph, whose frame seldom holds so much of them.
const walkHold = 0.76
// The most the eye opens high above the ground: as for white plaster in the sun, in units of `looked`. Sun and
// sky together light level ground 2.1 times as much as the sky alone, and plaster has paint .9. Held for pale
// gravel, .6, walls and roofs from above were half a stop brighter than on foot, and no crown needs that.
export const aloftHold = walkHold / (0.9 * 2.1)

// How far the eye opens in a street half in the sun, in the same units. With everything evened out a wall in the
// shade came out as pale as one in the sun (27 December 2026).
export const sunnyEye = 0.4
// And how much of what a view wholly in the shade lacks beyond that the eye still makes up for. With .75 the front
// of Saint-Pons (A45606S) had two thirds of the light it has on its plate, and judges found it too dark.
export const shadedEye = 0.9

// The light of a day. `up` is the sine of the sun's height. `sun` is its light on a face
// turned towards it, `sky` that of the open sky on level ground, both as red, green, blue.
export function dayLight(up: number, cloud: number) {
  const air = 1 / Math.max(0.08, up)
  const strength = globalLook.sun * 0.7 ** (air ** 0.678 - 0.75) * (1 - cloud)
  const height = Math.min(1, Math.max(0, ((Math.asin(up) * 180) / Math.PI - 8) / 40))
  const tint = [1.17 - 0.1 * height, 1, 0.76 + 0.14 * height]
  const { warm, cool } = globalLook
  const clear = [0.94, 1, 1.12],
    grey = [0.98, 1, 1.06],
    blue = [1 - 0.05 * cool, 1, 1 + 0.07 * cool]
  return {
    sun: tint.map((c) => strength * (1 + (c - 1) * warm)),
    sky: clear.map((c, i) => (c + (grey[i] - c) * cloud) * blue[i]),
  }
}

// The exposure of a view. `middle` is exp(mean(log(brightness + .01))) over everything but the
// sky, `bright` the brightness that twelve parts in a hundred of it pass.
export function exposureOf(middle: number, bright: number) {
  const { key, adapt, hold } = globalLook
  const even = (key / middle) * (middle / 0.2) ** (1 - adapt)
  return (even ** -4 + (hold / bright) ** -4) ** -0.25
}

const f = (v: number) => v.toFixed(5)
// From exposed linear light to linear light on the screen. `open` is 1 in the open air and 0 indoors.
export const filmGLSL = `
   vec3 lookShoulder(vec3 y){
    const float knee=${f(globalLook.knee)},soft=${f(globalLook.soft)};
    return min(y,knee+soft*log(1.+max(y-knee,0.)/soft));
   }
   vec3 lookFilm(vec3 c,float open){
    c*=vec3(${globalLook.balance.map(f)});
    float light=max(dot(c,vec3(.2126,.7152,.0722)),1e-6);
    float y=.18*pow(light/.18,${f(globalLook.gamma)});
    y*=y/(y+${f(globalLook.foot)});
    y*=1.-${f(globalLook.shade)}*open*smoothstep(0.,.06,light)*(1.-smoothstep(.05,.4,light));
    c*=y/light;
    c=clamp(mix(lookShoulder(c),min(c*(lookShoulder(vec3(y)).x/max(y,1e-6)),1.),${f(globalLook.keep)}),0.,1.);
    return c*${f(1 - globalLook.black)}+${f(globalLook.black)};
   }
`
// The exposure rule on the graphics card, from 384 small spots of the frame: with every part counted the same (x),
// and with the middle of the frame counting most, where one looks (y). It reads `spots`, which `spotGLSL` has
// filled. `unit` is the brightness of ground of paint 1 under the open sky alone.
// A step of ten centimetres under trees moves the sky between the leaves from spot to spot. So a spot counts by
// how little sky it holds, and the brightest parts are read from a histogram with soft steps. When a spot was left
// out for any sky at all, and one single spot was taken for the brightest part, the whole picture wavered by a tenth.
const cells = 32
/** How many spots lie side by side and one above the other. */
export const spotGrid = [24, 16] as const
const [aside, above] = spotGrid
// Each spot is a dot of its own, so that the card reads many at once: how bright the frame is there (x), and
// how much sky it holds (y). One dot that reads all of them has to wait for each.
export const spotGLSL = `
   vec2 spotSeen(vec2 u){
    vec2 size=vec2(textureSize(frame,0)),spot=vec2(1.,size.x/size.y)/256.;
    float open=0.;
    for(int k=0;k<4;k++)open+=.25*step(1.,textureLod(zBuffer,u+spot*(vec2(k&1,k>>1)*2.-1.),0.).x);
    return vec2(dot(textureLod(frame,u,log2(size.x)-6.).rgb,vec3(.2126,.7152,.0722)),open);
   }
`
export const exposureGLSL = `
   vec2 lookExposures(float unit){
    float sky=0.,land=0.;
    vec2 sum=vec2(0.),count=vec2(0.),heap[${cells + 1}];
    for(int k=0;k<${cells + 1};k++)heap[k]=vec2(0.);
    for(int i=0;i<${aside * above};i++){
     ivec2 at=ivec2(i%${aside},i/${aside});
     vec2 u=(vec2(at)+.5)/vec2(${f(aside)},${f(above)}),seen=texelFetch(spots,at,0).xy;
     float open=seen.y;
     sky+=open/4.;
     if(open==1.)continue;
     float l=seen.x/unit,own=(1.-open)*(1.-open)*(1.-open);
     vec2 aside=(u-vec2(.5,.45))/vec2(.28,.3),worth=own*vec2(1.,.12+exp(-dot(aside,aside)));
     land+=own/${f(aside * above)};
     sum+=log(l+.01)*worth;count+=worth;
     // Twelve doublings of the light, from 2^-9 on.
     float place=clamp((log2(max(l,1e-6))+9.)*${f((cells - 1) / 12)},0.,${f(cells - 1.001)});
     int cell=int(place);
     heap[cell]+=worth*(1.-fract(place));heap[cell+1]+=worth*fract(place);
    }
    if(land<.02)return vec2(${f(walkHold)}/(2.*unit));
    // An empty step runs off to infinity here, and nought times that is no number, so views with little sky lose both
    // limits below, on a Mac as in the software browser. The brightness of the walk was chosen that way. With the step
    // clamped the limits hold, and Moser's garden comes out at 69 % of it: the rule has to be set anew together with that.
    vec2 bright=vec2(8.),top=vec2(8.),below=vec2(0.);
    for(int k=0;k<${cells};k++){
     vec2 upTo=below+heap[k],wide=max(heap[k],vec2(1e-6));
     vec2 one=vec2(lessThan(below,.88*count))*vec2(greaterThanEqual(upTo,.88*count));
     vec2 two=vec2(lessThan(below,.97*count))*vec2(greaterThanEqual(upTo,.97*count));
     bright=mix(bright,exp2((float(k)-.5+(.88*count-below)/wide)*${f(12 / (cells - 1))}-9.),one);
     top=mix(top,exp2((float(k)-.5+(.97*count-below)/wide)*${f(12 / (cells - 1))}-9.),two);
     below=upTo;
    }
    vec2 middle=exp(sum/count);
    vec2 even=${f(globalLook.key)}/middle*pow(middle/.2,vec2(${f(1 - globalLook.adapt)}));
    // Without sky it is printed as light as a photograph is. That comes in little by little
    // while one turns, over the last sixteenth of sky.
    vec2 print=min(1./max(bright,1e-4),2./max(top,1e-4))*${f(globalLook.print)}*clamp(1.-sky/6.,0.,1.);
    // No more than twice: a dark wall under a roof once came out fifty times as bright as beside a window.
    print=min(print,2.*even);
    even=pow(pow(even,vec2(4.))+pow(print,vec2(4.)),vec2(.25));
    even=pow(pow(even,vec2(-4.))+pow(${f(walkHold)}/max(bright,1e-4),vec2(-4.)),vec2(-.25))/unit;
    // Hardly any land under a wide sky says little.
    return mix(vec2(${f(walkHold)}/(2.*unit)),even,smoothstep(.02,.06,land));
   }
`
