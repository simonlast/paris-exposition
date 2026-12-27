import * as T from 'three'
import { beforehand } from '../loading/beforehand/index.ts'
import { horizonGLSL } from './air.ts'
import { middle, reach, size, span } from './hazeMap.ts'

// How thick the haze over the city beyond the fair gets when you look at it
// from the air: 0 leaves it alone, 1 is the full weight. The one number to turn.
export const fade = 1
// Eye heights in metres where the haze begins and where it is complete.
const from = 35,
  full = 380

export const risen = (y: number) => fade * T.MathUtils.smoothstep(y, from, full)

// Metres outside the fair, as a small soft map.
export function surroundings() {
  const map = new T.DataTexture(beforehand('haze'), size, size, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Hazes one pixel of the finished frame. `metres` is a point of the scene.
// The air thickens a little past the fence and then ever faster, so the far
// rim is only haze and the city has no end. It is lit like the rest of the
// air: warm towards the sun, blue away from it, and the colour of the sky
// where the two meet.
export const surroundingsGLSL = `
   uniform sampler2D outside;
   ${horizonGLSL}
   uniform float skyHeld;
   vec3 recede(vec3 c,vec3 metres,vec3 eye,float amount){
    vec2 at=(metres.xz-vec2(${middle[0].toFixed(1)},${middle[1].toFixed(1)}))/${span.toFixed(1)}+.5;
    float away=-${reach.toFixed(1)}*log(max(.004,1.-texture2D(outside,at).x));
    // Past the map, count from its rim.
    away+=length(max(vec2(0.),abs(at-.5)-.5))*${span.toFixed(1)};
    float near=1.-exp(-pow(away/170.,1.5)), far=away/480.;
    float a=1.-exp(-amount*(.62*near+far*far));
    vec3 d=normalize(metres-eye);
    // What stands against the open sky keeps its shape.
    a*=1.-.65*smoothstep(0.,.06,d.y);
    vec3 veil=horizonLight(d);
    // Over ground seen steeply the veil is mostly skylight, and dimmer.
    veil=mix(veil,vec3(.565,.578,.575)*mix(1.,dot(veil,vec3(.333))/.6,.5),smoothstep(.02,.6,-d.y));
    // Colour goes first, then contrast, as in air full of light.
    float grey=dot(c,vec3(.2126,.7152,.0722));
    c=mix(c,vec3(grey),a*.4);
    return mix(c,skyHeld*veil,a);
   }
`
