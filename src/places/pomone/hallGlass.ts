import * as T from 'three'
import { siteOf } from '../../renderer/site.ts'
import { pomoneFront } from '../../world/model.ts'

// The show cases and the pool of Pomone's hall. The hall is dark, so all that its glass gives back
// is what stands bright round it: the windows of the salon and the dining room, the doors and the
// curtain over them. Each dot sends one ray to those few panes of light. Painted streaks stood
// still while one walked, and glowed ten times as bright as the room.

// Middle, half width, foot and head, and how bright. Metres in the frame of the hall, the floor
// at 0. Those behind hangings only as far as these leave them open. A wall of lights stands across
// the hall (z) or beside it (x), and those of other rooms are seen through an opening.
type Light = { middle: number; half: number; foot: number; head: number; tone: number }
type Wall = {
  across: 'x' | 'z'
  at: number
  opening?: { at: number; from: number; to: number; head: number }
  lights: Light[]
}
export const hallLights: Wall[] = [
  // The salon.
  {
    across: 'z',
    at: -9.73,
    opening: { at: -5.15, from: -1.9, to: 1.9, head: 3.3 },
    lights: [-2.16, 0, 2.16].map((middle) => ({
      middle,
      half: 0.47,
      foot: 0.02,
      head: 2.94,
      tone: 0.62,
    })),
  },
  // The dining room.
  {
    across: 'x',
    at: 9.71,
    opening: { at: 5.24, from: -1.96, to: 2.11, head: 3.3 },
    lights: [{ middle: 0, half: 1.45, foot: 0.34, head: 2.6, tone: 0.5 }],
  },
  // The doors and the curtain over them.
  {
    across: 'z',
    at: 6.79,
    lights: [
      ...[-2.36, 0.7, -0.7, 1.54, 2.36].map((middle) => ({
        middle,
        half: middle === 1.54 ? 0.43 : Math.abs(middle) > 2 ? 0.26 : 0.31,
        foot: 0.07,
        head: 2.93,
        tone: 0.2,
      })),
      { middle: 0, half: 2.5, foot: 4.6, head: 8.8, tone: 0.2 },
    ],
  },
]
// The well of the gallery, over which the lantern stands.
const well = { x: 0.06, z: 0.95, reach: 3.3, y: 3.85 },
  blinds = { from: 8.56, to: 10.1, reach: 4.4, tone: 0.09 }

const n = (v: number) => v.toFixed(4)
const wall = ({ across, at, opening, lights }: Wall) => {
  const along = across === 'z' ? 'x' : 'z'
  const sees = opening
    ? `vec3 past=at+ray*((${n(opening.at)}-at.${across})/ray.${across});
    free*=step(${n(opening.from)},past.${along})*step(past.${along},${n(opening.to)})*step(past.y,${n(opening.head)});`
    : ''
  const each = lights.map(
    (l) =>
      `shows+=free*${n(l.tone)}*hallWithin(hit.x+${n(-l.middle)},${n(l.half)},soft.x)*hallWithin(hit.y+${n(-(l.foot + l.head) / 2)},${n((l.head - l.foot) / 2)},soft.y);`,
  )
  return `if(ray.${across}*(${n(at)}-at.${across})>1e-5){
    vec2 hit=(at+ray*((${n(at)}-at.${across})/ray.${across})).${along}y;
    vec2 soft=fwidth(hit)*.5+.02+ruffled;
    float free=mix(1.,open,step(${n(well.y)},hit.y));
    ${[sees, ...each].join('\n    ')}
  }`
}
const mirror = `
varying vec3 vHall,vHallEye;
float hallWithin(float v,float half1,float soft){return smoothstep(soft,-soft,abs(v)-half1);}
// Water under a jet is never still, so what it mirrors has no edges. These are ruffled metres wide.
vec3 hallMirror(vec3 at,vec3 ray,float ruffled){
  float shows=0.;
  // Past the edge of the well a ray meets the gallery's floor.
  vec3 over=at+ray*((${n(well.y)}-at.y)/max(ray.y,1e-4));
  float open=ray.y>0.?smoothstep(.1,-.1,length(over.xz-vec2(${n(well.x)},${n(well.z)}))-${n(well.reach)}):0.;
  ${hallLights.map(wall).join('\n  ')}
  // The lantern's blinds, on a ring for its eight sides.
  float flat1=max(length(ray.xz),1e-4);
  vec2 way=ray.xz/flat1,from=at.xz-vec2(${n(well.x)},${n(well.z)});
  float b=dot(from,way),far=sqrt(max(0.,b*b-dot(from,from)+${n(blinds.reach ** 2)}))-b,high=at.y+ray.y*far/flat1;
  shows+=open*${n(blinds.tone)}*smoothstep(${n(blinds.from - 0.1)},${n(blinds.from + 0.1)},high)*smoothstep(${n(blinds.to + 0.1)},${n(blinds.to - 0.1)},high);
  // Ruffled water throws half of it elsewhere.
  if(ruffled>0.) shows*=.5;
  // The dim walls give back a little everywhere.
  return shows*vec3(1.,.95,.84)+vec3(.004,.0032,.0024);
}
`

// The colour of a corner says in its last number how much the sheet gives back when seen square on.
export function hallGlass(frame: T.Matrix4) {
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  m.name = 'Pomone hall glass'
  const floor = new T.Matrix4().makeTranslation(0, pomoneFront.landing, 0)
  const intoHall = { value: frame.clone().multiply(floor).invert() }
  m.customProgramCacheKey = () => 'pomone-hall-glass'
  m.onBeforeCompile = (s) => {
    s.uniforms.intoHall = intoHall
    s.vertexShader =
      'uniform mat4 intoHall;varying vec3 vHall,vHallEye;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 inFair;${siteOf('inFair', 'transformed')}
        vHall=(intoHall*vec4(inFair,1.)).xyz;
        vHallEye=(intoHall*vec4(cameraPosition,1.)).xyz;`,
      )
    s.fragmentShader =
      mirror +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec3 look=normalize(vHall-vHallEye),facing=normalize(cross(dFdx(vHall),dFdy(vHall)));
        facing*=-sign(dot(facing,look)+1e-6);
        // Drawn plate glass is a little wavy.
        float along=vHall.x+vHall.z;
        vec3 ray=reflect(look,normalize(facing+.002*vec3(sin(vHall.y*7.+2.*along),sin(along*11.),sin(vHall.y*9.+3.*along))));
        float sent=vColor.a+(1.-vColor.a)*pow(1.-clamp(-dot(look,facing),0.,1.),5.);
        outgoingLight=hallMirror(vHall,ray,vColor.a<.05?.5:0.);
        diffuseColor.a=sent;
        #include <opaque_fragment>`,
      )
  }
  return m
}
