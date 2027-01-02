import * as T from 'three'
import type { Shiny } from './reflections.ts'

const waters: Shiny[] = []
/**
 * Tells of a piece of still water, in world space, so that it gets a mirror (reflections.ts). `sunk`: so far below the
 * sheet at the rim that it is drawn on.
 */
export function addWater(shape: T.BufferGeometry, place: T.Matrix4, sunk = 0) {
  const { position } = shape.attributes
  const at = Array.from({ length: position.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(place),
  )
  // A fountain with steps has water at several heights.
  const levels: T.Vector3[][] = []
  for (const p of at) {
    const same = levels.find(([q]) => Math.abs(q.y - p.y) < 0.05)
    if (same) same.push(p)
    else levels.push([p])
  }
  for (const own of levels) {
    const top = Math.max(...own.map(({ y }) => y)),
      level = top - sunk
    const piece = outlineOf(own.map(({ x, z }) => [x, z])).map(([x, z]) => new T.Vector3(x, level, z))
    if (piece.length < 3) continue
    waters.push({
      normal: new T.Vector3(0, 1, 0),
      offset: level,
      pieces: [piece],
      stepped: 0.05,
      // The ground has no hole where a sunken basin lies, and slabs have no sides to be seen from below.
      rim: sunk ? sunk + 0.04 : 0,
      sends: 0.02,
      astray: 0.016,
    })
  }
}
/** All still water of a scene. */
export function stillWaters(scene: T.Scene) {
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.name === 'Still water')
      addWater(o.geometry, o.matrixWorld, o.material.uniforms.basin.value.y)
  })
  return waters
}
type P = [x: number, z: number]
/** The outline of points on a plane, without dents. */
export function outlineOf(points: P[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: P[]) => {
    const line: P[] = []
    for (const p of list) {
      while (line.length > 1) {
        const [a, b] = [line[line.length - 2], line[line.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-6) break
        line.pop()
      }
      line.push(p)
    }
    return line.slice(0, -1)
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

// The look of every still pool: what it mirrors, how strongly, and what shows below.
// Seen from low down water is a mirror. Looking down at your feet you see the bottom.
export const waterUniforms = { breeze: { value: 0 } }

/** Goes after the mirrors (`mirrorsFor` in reflections.ts). */
export const waterGLSL = `
  uniform float breeze;
  float waterDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float waterNoise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(waterDice(i),waterDice(i+vec2(1,0)),f.x),mix(waterDice(i+vec2(0,1)),waterDice(i+1.),f.x),f.y);
  }
  // The way the surface faces. Sheltered water lies so flat that columns stay straight in
  // it. Now and then a breath of air runs over a part of it.
  vec3 waterFace(vec2 p){
    vec2 q=p+vec2(.31,-.12)*breeze;
    float breath=smoothstep(.62,.95,waterNoise(p*.23+vec2(.11,.04)*breeze)*.7+.3*waterNoise(p*.9-vec2(.2,.1)*breeze));
    float e=.02;
    vec2 k=q*vec2(5.,6.3)+1.7*waterNoise(q*1.7);
    float n=waterNoise(k);
    vec2 slope=vec2(waterNoise(k+vec2(e,0.)),waterNoise(k+vec2(0.,e)))-n;
    return normalize(vec3(slope/e*(.00035+.004*breath),1.).xzy);
  }
  // \`look\` runs from the eye to the water, \`lit\` is what a white floor would send back
  // and \`murk\` the color of deep water here.
  vec3 waterSeen(vec3 at,vec3 look,vec3 up,vec3 mirror,vec3 lit,vec3 murk){
    float down=clamp(-dot(look,up),0.,1.);
    // A little more than the law gives, because film shows less of a dark bottom than of
    // what lies on it.
    float back=min(1.,1.3*(.02+.98*pow(1.-down,5.)));
    vec3 under=refract(look,up,.75);
    float path=.42/max(.3,-under.y);
    vec2 spot=at.xz+under.xz*path;
    // Silt lies in soft drifts over the stone.
    float drift=waterNoise(spot*2.3)*.55+waterNoise(spot*6.1+4.)*.3+waterNoise(spot*17.)*.15;
    vec3 ground=mix(vec3(.58,.51,.35),vec3(.2,.19,.12),smoothstep(.3,.68,drift));
    ground*=.86+.28*waterNoise(spot*43.);
    vec3 body=mix(murk,ground,exp(-path*vec3(6.4,6.1,7.2)))*lit;
    vec3 c=mix(body,mirror,back);
    // Dust, pollen and a few petals drift on top in loose trails.
    float trail=smoothstep(.55,.8,waterNoise(at.xz*vec2(.8,1.3)+3.)*.65+.35*waterNoise(at.xz*3.7));
    vec2 cell=at.xz*26.,own=floor(cell);
    float dice=waterDice(own+7.);
    vec2 rest=fract(cell)-.5-.55*(vec2(waterDice(own+1.),waterDice(own+2.))-.5);
    float speck=step(.985-.05*trail,dice)*smoothstep(.2,.1,length(rest*vec2(1.,1.+waterDice(own+3.)*1.4)));
    float close=smoothstep(14.,4.,distance(at,cameraPosition));
    return mix(c,vec3(.24,.21,.13)*lit,speck*close*.8+trail*.012);
  }`
