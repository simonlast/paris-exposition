import * as T from 'three'
import { beyond } from '../fair.ts'

// How far the city beyond the fair fades when you look at it from the air:
// 0 leaves it alone, 1 dissolves it. This is the one number to turn.
export const fade = 0.6
// Eye heights in metres where the fade begins and where it is complete.
const from = 35,
  full = 420
// Distance outside the fair, in metres, over which the fade builds up.
const reach = 260

export const risen = (y: number) => fade * T.MathUtils.smoothstep(y, from, full)

// Metres outside the fair, drawn once as a small soft map. The outline has
// sharp corners. Averaging it over a few cells keeps them from showing.
const size = 128,
  span = 3200,
  middle = [-230, 100]
export function surroundings() {
  const raw = new Float32Array(size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const away = beyond(
        middle[0] + ((i + 0.5) / size - 0.5) * span,
        middle[1] + ((j + 0.5) / size - 0.5) * span,
      )
      raw[j * size + i] = 1 - Math.exp(-((away / reach) ** 1.5))
    }
  const data = new Uint8Array(size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let sum = 0,
        weight = 0
      for (let v = -2; v <= 2; v++)
        for (let u = -2; u <= 2; u++) {
          const x = Math.min(size - 1, Math.max(0, i + u)),
            y = Math.min(size - 1, Math.max(0, j + v))
          const w = 1 / (1 + u * u + v * v)
          sum += raw[y * size + x] * w
          weight += w
        }
      data[j * size + i] = Math.round((sum / weight) * 255)
    }
  const map = new T.DataTexture(data, size, size, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Fades one pixel of the finished frame. `metres` is a point of the scene.
export const surroundingsGLSL = `
   uniform sampler2D outside;
   vec3 recede(vec3 c,vec3 metres,float amount){
    vec2 at=(metres.xz-vec2(${middle[0].toFixed(1)},${middle[1].toFixed(1)}))/${span.toFixed(1)}+.5;
    float a=amount*texture2D(outside,at).x;
    // Colour goes first, then contrast, as in air full of light.
    float grey=dot(c,vec3(.2126,.7152,.0722));
    c=mix(c,vec3(grey),a*.45);
    return mix(c,vec3(.535,.54,.535),a);
   }
`
