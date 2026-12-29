// A picture in motion is drawn with fewer dots than the screen has and filled in from the pictures
// before (steady.ts). A wide dot reads coarser sizes of a picture and lets patterns fade, so gravel and
// stucco lost their grain for good, whatever came before. So each dot looks as closely as one of the
// screen's: what it misses beside itself, the next pictures see.
import { Vector2 } from 'three'

/** How wide a dot of the screen is for one of the scene's, and how many sizes finer that is. */
export const dotGrain = { value: new Vector2(1, 0) }
/** Tells the finishes with how many dots the scene is drawn for one of the picture's, along a side. */
export const drawGrain = (across: number) => void dotGrain.value.set(across, Math.log2(across))

/** For the head of a finish, behind what three.js puts there. `texture2D` takes a picture and a place from
 * here on. With a third number write `texture`, or a browser without WebGPU leaves the whole finish out. */
export const grainGLSL = `
uniform highp vec2 dotGrain;
#undef texture2D
#define texture2D(s,p) texture(s,p,dotGrain.y)
#define dFdx(p) (dFdx(p)*dotGrain.x)
#define dFdy(p) (dFdy(p)*dotGrain.x)
#define fwidth(p) (fwidth(p)*dotGrain.x)
`
