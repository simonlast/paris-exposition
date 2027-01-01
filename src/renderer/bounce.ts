import * as T from 'three'
import { unzipBeside } from '../loading/beside.ts'
import grid from '../baked/bounceGrid.json' with { type: 'json' }
import { galleryAt } from '../world/model.ts'
import type { Run } from './bounceTexels.ts'
import { onlyOnCard } from './pictures.ts'

// Directional indirect light for the whole site, traced offline by
// tools/bounce.py. One texture each for bounced colour with sky visibility,
// the direction of the bounce, and the direction of the open sky.
// Two wings along the right bank follow the main block as extra slices in z.
// Rooms come last, each a small turned box with probes a hand's breadth apart.
const [nx, ny, main] = grid.counts
const site = main + 2 * grid.wings
const nz = grid.rooms.reduce((n, r) => n + r.slices, site)

type Part = { url: string; runs?: Run[]; soft?: Run[] }
export async function loadBounce({ url, runs, soft }: Part) {
  const texels = await unzipBeside(url, { nx, ny, slices: nz, runs, soft, room: true })
  const map = new T.Data3DTexture(texels, 3 * nx, ny, nz)
  map.format = T.RGBAFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return onlyOnCard(map)
}

/** Adds slices that came later. The card takes them a part at a time, so that no picture waits. */
export async function moreBounce(
  renderer: T.WebGLRenderer,
  map: T.Data3DTexture,
  { url, runs = [] }: Part,
  /** Whether somebody waits for it before a picture that nobody sees yet. Then it comes in one go. */
  hurries = () => false,
) {
  const texels = await unzipBeside(url, { nx, ny, slices: nz, runs })
  const layer = 3 * nx * ny * 4
  let at = 0,
    sent = 0
  for (const [from, to] of runs)
    for (let z = from; z < to;) {
      if (sent >= 64) {
        sent = 0
        if (!hurries()) await new Promise((done) => setTimeout(done, 16))
      }
      const many = Math.min(64 - sent, to - z)
      const part = new T.Data3DTexture(texels.subarray(at, (at += many * layer)), 3 * nx, ny, many)
      renderer.copyTextureToTexture(part, map, null, new T.Vector3(0, 0, z))
      z += many
      sent += many
    }
}

const cell = grid.extent.map((v, i) => v / grid.counts[i])
const half = grid.extent[0] / 2
const shift = (nx - 2) * cell[0]
// A room with hallways is wide only between two points along x. The court
// beside them is outside, and must not take light from the room.
const halls: Record<string, { from: number; to: number; neck: number; end: number }> = {
  'Polish painted hall': { from: -3.88, to: 6.14, neck: 1.8, end: 8.93 },
}
// Rooms without a front wall. Between these two depths their own light gives way
// to that of the street, and a wall further out belongs to the street alone.
// Depths count along z of the room, or along the way that is named.
const fronts: Record<string, [from: number, to: number, way?: string]> = {
  'Eastern covered walk': [1.8, 2.5],
  'Passage of Tunisia': [2.4, 3.44],
  'Porch of Algeria': [0.3, 1.16],
  'Porch of West Africa': [2.3, 3.1],
  // The passage opens to the west, 2.7 m inside its box.
  'Art en Alsace': [6, 7.4, '-d.x'],
  // The arch opens to the west. Its box also holds the outer face of the piers.
  'Porch of the Petit Palais': [-0.6, 0.7, '-d.x'],
  // From the glass to a foot behind it. Reveals and frames belong to the street.
  'Eastern shops of the bridge': [2.2, 2.58],
  'Western shops of the bridge': [2.2, 2.58],
}
const airy = [
  'Eastern covered walk',
  'Art en Alsace',
  'Passage of Tunisia',
  'Porch of Algeria',
  'Porch of West Africa',
]
// Rooms with thick walls, whose own few points left ceilings and corners black beside a long trace. The
// cells of the walk's light fill them (`indoors` in tools/light/air/air.py). Where a wall is thin,
// the day from behind it would show in patches, so all others keep their own.
const traced = ['Polish painted hall']
// Open porches inside the box of a house. The points of the house know them best, as those of the
// street stand metres apart and half of them in the dark behind the wall. But a photograph's
// stronger sky reaches them too: A48013.
const porches: Record<string, string> = { 'House of Alsace': 'd.x>2.6&&d.z<-4.7' }
// Pomone's crown has cut corners. Outside the slanting walls it is day, 5.6 m
// from the middle, though still inside the square block of probes.
const corners: Record<string, number> = { 'Pomone lantern': 5.6 }
// Rooms measured to the very face of their walls, which then lay half inside. Metres added all round.
const wider: Record<string, number> = {
  'Dining room of the Collectionneur': 0.05,
  'Study of the Collectionneur': 0.05,
  'Bedroom of the Collectionneur': 0.05,
  'Bathroom of the Collectionneur': 0.05,
}
// Every other box may end on the very face of a wall too. Rounding then gave each dot the light of the
// room or of the street by chance, in stripes that came and went with every step (post office).
const least = 0.02
// Boxes that reach through the wall and also hold its outer face, which the light of the room
// left black or brown in full day (Austria and the materials gallery, live in 36 and 37). How
// deep that face lies in the box, in metres, on its sides west, east, north and south as the
// box is turned. Measured by rays from outside.
export const skins: Record<string, [number, number, number, number]> = {
  'Polish painted hall': [0.08, 1, 0, 0],
  'Pomone side rooms': [0.21, 0, 0, 0],
  'Pomone salon': [0, 0, 0.3, 0],
  'Lalique hall': [0, 0, 0, 0.14],
  'Boudoir of the Collectionneur': [0, 0.12, 0, 0],
  'British gallery': [0, 0, 0.04, 0.04],
  'Materials gallery, east': [0, 0, 1, 1],
  'Hall of Franche-Comté': [0, 0, 0.8, 0.7],
  'Hall of Algeria': [0, 0.06, 0, 0],
  'Hall of Austria': [0.24, 0.22, 0.16, 0.14],
  'Austrian reception room': [0, 0, 0, 0.26],
  'Austrian show halls': [0, 0.28, 0.12, 0],
  'Austrian paper room': [0, 0.27, 0.42, 0],
  'Porch of West Africa': [0.65, 0.65, 0, 0],
}
// The two Danish pavilions end in a bow of glass, and in a flatter one of wall beside it.
const danish = 'length(d.xz+(abs(d.z)<5.9?vec2(3.3,0.):vec2(4.27,0.)))<(abs(d.z)<5.9?9.1:10.6)'
// Rooms that do not fill their box. Outer walls of the house stand in its corners.
const shapes: Record<string, string> = {
  'Esplanade shop, north': danish,
  'Esplanade shop, south': danish,
  // Between the jambs of the arch, 4.75 m either side of its middle.
  'Porch of the Petit Palais': 'abs(d.z)<4.9&&d.x>-.75',
  // Between the silk on its walls and the curtains seen from the street, 4 cm apart in the north window.
  'Grand salon of the Collectionneur': 'dot(d.xz/vec2(3.92,4.107),d.xz/vec2(3.92,4.107))<1.',
  // Up to the inner face of the avenue wall, and not into the boudoir, the dining room or the bath.
  'Gallery of the Collectionneur':
    'd.x<7.72&&d.z<2.39&&(d.x<4.99||d.z<-.42)&&(d.x>-6.32||d.z>-.37)&&!(d.x>1.95&&d.x<4.75&&d.z>1.4)',
  // Up to the inner doors, the big window's bay above them and, over the cove, what lies inside
  // the slopes: the tiles of the roof reach into the box. Its depth runs along -x. The outside of the
  // stained glass belongs to the garden.
  'Hall of the Netherlands':
    '!(m.x>.3&&d.x>4.7)&&(d.y<4.45?d.x>-4.24||(d.y>1.72&&abs(d.z)<3.95):d.y<8.75?abs(d.z)<4.3-(d.y-4.4)*.35&&d.x>-3.51+(d.y-4.4)*.236:abs(d.z)<2.73&&d.x>-4.73)',
  // Halls behind the street gates. This box reaches over the open path at both ends: the hall lies
  // between the red doors at the street and the doors at the garden.
  'Materials gallery, west': 'd.x>-23.6&&d.x<21.7',
  // Up to the front of the lobby. Its other end fills the narrow way beside the wine tower from
  // wall to wall, and serves it better than the points of the street.
  'Materials gallery, east': 'd.x<17.5',
  // Its box stands half a metre too far west, and holds a strip of the path before the house.
  'Hall of Franche-Comté': 'd.x>-14.2&&abs(d.z)<5.',
  // From the wall of the western passage.
  'Salons of Provence': 'd.x>-14.5',
  // Up to the wall of the eight-sided hall. The corners beside its eastern portal lie in the open.
  'Hall of Nancy': 'd.x<4.1',
  // Under the crossed gables, and under the lower roofs of the two chapels.
  'Village church': 'd.y<(abs(d.x)<4.53?10.4-.35*min(abs(d.x),abs(d.z-1.66)):7.1)',
  // High only in the middle. The outside of the high walls stands over the low sides.
  Tourism: '(d.y<3.2||abs(d.x-.025)<2.68)',
}
// Where a room's own light stands before the finely stored one, if not in the whole shape above.
const bare: Record<string, string> = {}
// The two rows of shops on the bridge hold only what stands behind the glass and under the
// ceilings. The fronts and the open arches between the shops belong to the street.
for (const [name, side] of [
  ['Eastern shops of the bridge', 1],
  ['Western shops of the bridge', -1],
] as const) {
  const shops = (deep: number) =>
    [-1, 1].flatMap((end) => {
      const [a, b, c, d] = galleryAt(end, side).edges
      return [
        [a, b],
        [c, d],
      ].map((row) => {
        const [from, to] = row.map((v) => end * v).sort((p, q) => p - q)
        return `(p.z>${(from + deep).toFixed(2)}&&p.z<${(to - deep).toFixed(2)})`
      })
    })
  // The roadway falls by a metre from midspan to the banks, and the ceilings with it.
  const under = 'p.y<4.96-abs(p.z)*(.0078+.00016*abs(p.z))&&'
  shapes[name] = `${under}(${shops(0.06).join('||')})`
  // The piers and frames of the end windows, which look out under the arches.
  bare[name] = `${under}(${shops(0.45).join('||')})`
}
const within = (name: string) => {
  if (shapes[name]) return shapes[name]
  if (corners[name]) return `(abs(d.x)+abs(d.z))*.7071<${corners[name].toFixed(2)}`
  const hall = halls[name]
  if (!hall) return ''
  const { from, to, neck, end } = hall
  return `d.x<${end.toFixed(2)}&&(d.x>${from.toFixed(2)}&&d.x<${to.toFixed(2)}||abs(d.z)<${neck.toFixed(2)})`
}
// A house whose box also holds its own fronts, porches and court. Only what faces the air
// inside its walls takes light from the room, and over its ceiling only what stands in the
// six-sided drum. The outline is in the frame of the box. A point counts by the walls to its right.
type Inside = { ceiling: number; drum: { at: number[]; apothem: number }; outline: number[][] }
type Room = Omit<(typeof grid.rooms)[number], 'inside'> & { inside?: Inside }
const list = (name: string, rows: number[][], digits = 5) => {
  const kind = 'vec' + rows[0].length
  return `const ${kind} ${name}[${rows.length}]=${kind}[](${rows
    .map((r) => `${kind}(${r.map((v) => v.toFixed(digits)).join(',')})`)
    .join(',')});\n`
}
// How far the middle of each side stands from the centre of a lantern, and the seven parts it is taken in.
// `beam` is the inner edge and the underside of the beams that carry it, which keep
// the light off the top of the walls.
const opening: Record<string, { radius: number; beam: [number, number] }> = {
  'Polish painted hall': { radius: 2.99, beam: [3.02, 4.8] },
}
const parts = [0, 1, 2, 3, 4, 5, 6].map((i) => {
  const a = (i * Math.PI) / 3
  return i ? [0.72 * Math.cos(a), 0.72 * Math.sin(a)] : [0, 0]
})
// Rooms lie far apart. Halving the site again and again leaves only one or two to try at any
// place, however many there are. Each half is a further cut, or -1 less the first of its rooms.
// The rooms are put in the order in which they are found that way, those of one place together.
let slice = site
const boxes = (grid.rooms as Room[]).map((r) => {
  const a = (r.turn * Math.PI) / 180,
    from = slice
  slice += r.slices
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))]
  return {
    ...r,
    from,
    middle: [r.at[0], r.at[2]],
    half: [(c * r.size[0] + s * r.size[2]) / 2, (s * r.size[0] + c * r.size[2]) / 2],
  }
})
type Box = (typeof boxes)[number]
const cuts: number[][] = [],
  found: Box[] = [],
  many: number[] = []
let deepest = 0
function halve(list: Box[], depth: number): number {
  let best: { axis: number; cut: number; low: Box[]; high: Box[] } | undefined
  if (list.length > 1)
    for (const axis of [0, 1])
      for (const { middle, half } of list) {
        const cut = middle[axis] + half[axis] + 0.01
        const low = list.filter((b) => b.middle[axis] + b.half[axis] < cut),
          high = list.filter((b) => b.middle[axis] - b.half[axis] > cut)
        if (!high.length || low.length + high.length < list.length) continue
        const uneven = Math.abs(low.length - high.length)
        if (!best || uneven < Math.abs(best.low.length - best.high.length))
          best = { axis, cut, low, high }
      }
  if (!best) {
    const first = found.push(...list) - list.length
    many.push(...list.map((_, i) => list.length - i))
    return -1 - first
  }
  const row = [best.axis, best.cut, 0, 0]
  deepest = Math.max(deepest, depth + 1)
  const at = cuts.push(row) - 1
  row[2] = halve(best.low, depth + 1)
  row[3] = halve(best.high, depth + 1)
  return at
}
halve(boxes, 0)
// What only one room has is written out for it, everything else is a number in the lists.
const only = (of: (r: Box) => string) =>
  found
    .map((r, k) => [of(r), k])
    .filter(([code]) => code)
    .map(([code, k]) => `\n  if(k==${k}){${code}}`)
    .join('')
const houses = found.filter((r) => r.inside)
const walls = houses.map(({ inside }) => {
  const { outline } = inside!
  return outline.flatMap(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length]
    return Math.abs(b - d) < 1e-6 ? [] : [[a, b, d, (c - a) / (d - b)]]
  })
})
const lookup = `
// Where to cut the site (0 across, 1 along), and what lies below and above the cut.
${list('roomCuts', cuts, 2)}
// Each room: its place and the strength that its light was divided by.
${list(
  'roomAt',
  found.map((r) => [...r.at, 1 / r.lift]),
)}
// Its turn, what is added all round, and its layers of probes.
${list(
  'roomBox',
  found.map((r) => {
    const a = (r.turn * Math.PI) / 180
    return [Math.cos(a), Math.sin(a), wider[r.name] ?? least, r.slices]
  }),
  6,
)}
// The room round one probe, and its first layer.
${list(
  'roomCell',
  found.map((r) => [r.size[0] / nx, r.size[1] / ny, r.size[2] / r.slices, r.from]),
  7,
)}
// How deep the outer face of its walls lies in the box, west, east, north and south.
${list(
  'roomSkin',
  found.map((r) => skins[r.name] ?? [0, 0, 0, 0]),
  2,
)}
// Between which depths it opens to the street, and along which way they count.
${list(
  'roomFront',
  found.map(({ name }) => {
    const [from, to, way = 'd.z'] = fronts[name] ?? [0, 0]
    return [from, to, way === '-d.x' ? -1 : 0, way === 'd.z' ? 1 : 0]
  }),
  2,
)}
// How many rooms there are from this one on where it was found, whether its air is that of
// the street (1) or its light the walk's own (-1), and the house that its box also holds, from 1.
${list(
  'roomKind',
  found.map((r, k) => [
    many[k],
    airy.includes(r.name) ? 1 : traced.includes(r.name) ? -1 : 0,
    houses.indexOf(r) + 1,
  ]),
  1,
)}
// The houses: ceiling, middle and size of the drum. The walls of all, and which belong to which.
${list(
  'houseTop',
  houses.map(({ inside }) => [inside!.ceiling, ...inside!.drum.at, inside!.drum.apothem + 0.1]),
)}
${list(
  'houseEnds',
  houses.map((_, h) => [walls.slice(0, h).flat().length, walls.slice(0, h + 1).flat().length]),
  1,
)}
${list('houseWalls', walls.flat())}
// The first room to try at a place.
int roomNear(vec3 p){
  int at=0;
  for(int i=0;i<${deepest};i++){
    vec4 t=roomCuts[at];
    at=int((t.x>.5 ? p.z : p.x)<t.y ? t.z : t.w);
    if(at<0) break;
  }
  return -1-at;
}
// Whether a face lies in the air of a room, and where in the room's own frame. \`own\` asks for
// the room's own light only.
bool roomHolds(int k,vec3 p,vec3 n,bool own,out vec3 d,out vec3 m){
  vec4 box=roomBox[k],cells=roomCell[k];
  d=p-roomAt[k].xyz;
  m=n;
  vec2 reach=vec2(cells.x*${(nx / 2).toFixed(1)},cells.z*box.w*.5);
  if(dot(d.xz,d.xz)>=dot(reach,reach)) return false;
  mat2 turn=mat2(box.x,box.y,-box.y,box.x);
  d.xz=turn*d.xz;
  m.xz=turn*m.xz;
  vec3 size=vec3(reach.x,cells.y*${ny.toFixed(1)},reach.y)+box.z;
  if(!(abs(d.x)<size.x&&abs(d.z)<size.z&&d.y>-.3&&d.y<size.y)) return false;
  // A face that looks out of the box from a hand's breadth inside is the outside of a wall.
  vec3 ahead=d+m*.2;
  if(!(abs(ahead.x)<size.x&&abs(ahead.z)<size.z&&ahead.y<size.y)) return false;
  bool inside=true;
  int h=int(roomKind[k].z)-1;
  if(h>=0){
    vec4 top=houseTop[h];
    vec2 q=d.xz+m.xz*.1-top.yz;
    // Skirtings and floors end on the very line of the wall.
    q-=normalize(q)*.1;
    if(d.y+m.y*.1>top.x) inside=max(abs(q.y),abs(q.x)*.866+abs(q.y)*.5)<top.w;
    else {
      inside=false;
      q+=top.yz;
      for(int i=int(houseEnds[h].x);i<int(houseEnds[h].y);i++){
        vec4 w=houseWalls[i];
        if((q.y<w.y)!=(q.y<w.z)&&q.x<w.x+(q.y-w.y)*w.w) inside=!inside;
      }
    }
  }
  // Whatever faces outwards in the skin of the walls belongs to the street, and in its first
  // hand's breadth also what lies level, as the tops of mouldings.
  vec4 skin=roomSkin[k],deep=reach.xxyy+vec4(d.x,-d.x,d.z,-d.z),faces=vec4(-m.x,m.x,-m.z,m.z);
  if(any(greaterThan(skin,vec4(0.)))&&(any(lessThan(max(deep-skin,.3-faces),vec4(0.)))||
    any(lessThan(max(deep-min(skin,vec4(.2)),-.1-faces),vec4(0.))))) return false;${only(({ name }) => {
      const code = within(name)
      if (!code) return ''
      const mine = bare[name]
      return mine ? `return inside&&(own ? ${mine} : ${code});` : `return inside&&${code};`
    })}
  return inside;
}
// How far a place lies in the street's light that comes in at an open front.
float roomStreet(int k,vec3 d,float before){
  vec4 front=roomFront[k];
  return front.y>front.x ? smoothstep(front.x,front.y,dot(d.xz,front.zw)) : before;
}
`
const rooms = `
  for(int k=roomNear(p),last=k+int(roomKind[k].x);k<last;k++){
    vec3 d,m;
    if(!roomHolds(k,p,even,false,d,m)) continue;
    vec4 cells=roomCell[k];
    float slices=roomBox[k].w;
    cellAt=(d+m*.2)/cells.xyz+vec3(${(nx / 2).toFixed(1)},0.,slices*.5);
    cellAt.z=clamp(cellAt.z,.5,slices-.5)+cells.w;
    street=roomStreet(k,d,street);
    edge=mix(1.,edge,street);
    roomAir=1.-street;
    if(roomKind[k].y>0.) airy=1.;
    lift=roomAt[k].w;${only((r) => {
      const open = porches[r.name] ? `airy=porch=float(${porches[r.name]});` : ''
      return open + skylight(r)
    })}
  }`
// The same without the look at the probes. A covered walk or an open porch has the light of
// the street, and some rooms that of the walk.
const roomed = `
  for(int k=roomNear(p),last=k+int(roomKind[k].x);k<last;k++){
    vec3 d,m;
    if(roomKind[k].y!=0.||!roomHolds(k,p,n,true,d,m)) continue;
    street=roomStreet(k,d,street);
    own=1.-street;${only(({ name }) => (porches[name] ? `if(${porches[name]}) own=0.;` : ''))}
  }`

// A room under a glass lantern. Two harmonics only know that the sky is up there
// somewhere, so every cut face would take nearly the same light. Take the opening
// itself in seven parts instead. The probes say how much of it a place can see.
// The lobe of a reflection is widened by the size of a part, so none shows alone.
function skylight(r: {
  name: string
  turn: number
  lantern?: { at: number[]; radius: number; through: number }
}) {
  if (!r.lantern) return ''
  const { at, through } = r.lantern
  const { radius, beam } = opening[r.name] ?? { radius: r.lantern.radius, beam: [0, 0] }
  // An eighth-turn frame has 3.314 r² of glass.
  const share = (3.314 * radius * radius) / parts.length
  return `
      if(p.y<${(at[1] - 0.05).toFixed(2)}){
        float solid=0.,lit=0.,lobe=0.,wide=rough*rough;
        for(int i=0;i<${parts.length};i++){
          vec3 l=${vec(at)}-p;
          l.xz+=${radius.toFixed(3)}*lanternParts[i];
          float shut=1.;${
            beam[0]
              ? `
          vec2 o=p.xz-vec2(${at[0].toFixed(4)},${at[2].toFixed(4)});
          float s2=dot(l.xz,l.xz),b=dot(o,l.xz),c=dot(o,o)-${(beam[0] ** 2).toFixed(3)};
          if(c>0.&&b<0.) shut=smoothstep(.12,-.12,p.y+l.y*(-b-sqrt(max(0.,b*b-s2*c)))/max(s2,1e-4)-${beam[1].toFixed(2)});`
              : ''
          }
          float d2=dot(l,l);
          l*=inversesqrt(d2);
          float d=min(${share.toFixed(3)}*l.y/d2,1.);
          solid+=d;
          d*=shut;
          lit+=d*max(0.,dot(n,l));
          float a2=wide*wide+d*.08,h=.5+.5*dot(gaze,l);
          float q=h*(a2-1.)+1.;
          lobe+=d*a2/(q*q)*step(0.,dot(n,l));
        }
        // The probes of a room hold its sky and its bounced light as one. Where they
        // hold less than the bare opening would give, something stands before it.
        vec3 e=bounced(0.,cellAt).rgb;
        e*=e*lift*${grid.bounceScale.toFixed(1)}/${vec(grid.sky)};
        float whole=${through.toFixed(2)}*solid/12.566,held=dot(e,vec3(.2126,.7152,.0722));
        float sees=${through.toFixed(2)}*min(1.,held/max(whole,1e-4));
        lantern=min(1.,lobe*sees/12.566);
        above=vec2(4.*lit/max(solid,1e-4),.8*min(1.,whole/max(held,1e-4)));
      }`
}

function vec(v: number[]) {
  return `vec3(${v.map((x) => x.toFixed(4)).join(',')})`
}

export const bounceUniforms = `
uniform highp sampler3D bounceVolume;
uniform vec4 indirectScale;
uniform vec3 bounceTint;
// The colour of the bounce with the share of the sky, the way the bounce comes from,
// and the way the open sky lies, side by side. No part may bleed into the next.
vec4 bounced(float part,vec3 at){
  return texture(bounceVolume,vec3((clamp(at.x,.5,${(nx - 0.5).toFixed(1)})+part*${nx.toFixed(1)})/${(nx * 3).toFixed(1)},at.yz/${vec([ny, nz]).replace('vec3', 'vec2')}));
}
const vec2 lanternParts[${parts.length}]=vec2[](${parts.map(([x, y]) => `vec2(${x.toFixed(4)},${y.toFixed(4)})`).join(',')});
`
// Returns bounced irradiance in rgb and the cosine-weighted share of open
// sky in a. indirectScale.w turns the volume off for a comparison.
export const bounceLight = `
// The colour plates show shade on white walls as almost neutral, close to trees
// and lawns too: the eye and the plate take part of the colour of the light for
// granted. Some of the blue of the sky goes, and most of the green.
// Haze scatters the light of the sun itself, so a veiled sky is nearly as warm as the
// sun and not blue. indirectScale.z says how veiled it is.
// Measured in A45557S, shade beside a sunlit road is bluer than the light of the sun by
// a third, so most of the blue stays. Under thick haze nearly all goes: in A47999 and
// A48000 the street in shade is as red as it is blue.
vec3 plainSky(vec3 c){
  float grey=dot(c,vec3(.2126,.7152,.0722));
  return mix(mix(c,vec3(grey),.15),grey*vec3(1.05,1.,.94),indirectScale.z*mix(.6,1.,indirectScale.z));
}
// 1 in a covered walk or a porch, whose air is that of the street.
float airy=0.,porch=0.;
${lookup}vec3 plainBounce(vec3 c){
  float tinge=smoothstep(0.,.3,c.g/max(1e-5,.5*(c.r+c.b))-1.), outside=max(1.-roomAir,airy);
  // Out of doors most of its warmth goes as well. As traced, its red is 1.65 times its
  // blue, and pale walls in shade came out browner than the same walls in the sun. Under
  // a roof the light of the sky is part of it, and it is hardly warm at all.
  vec3 pale=mix(vec3(1.07,.99,.89),vec3(1.02,1.,.96),airy);
  return mix(c,dot(c,vec3(.2126,.7152,.0722))*pale,max(.75*tinge,.75*outside));
}
#ifdef CROWN_LIGHT
// The light round a leaf, from all sides alike, as leaves turn every way.
// How open the sky is over a crown, for the light that comes through its leaves.
float crownSky=1.;
vec4 lightAround(vec3 p,out float edge){
  vec3 q=p-${vec(grid.lower)};
  float rest=${(grid.wings * cell[2]).toFixed(4)}-q.z;
  float wing=step(${(half - cell[0]).toFixed(4)},abs(p.x))*step(0.,rest);
  float west=step(p.x,0.);
  float across=wing>0. ? ${(half + shift).toFixed(4)}-abs(p.x) : max(${half.toFixed(4)}-abs(p.x),min(rest,6.));
  float along=min(q.z,wing>0. ? rest : ${grid.extent[2].toFixed(4)}-q.z);
  // Above the probes the sky is as open as at their top.
  edge=smoothstep(0.,6.,min(across,along))*smoothstep(0.,2.,q.y);
  float over=clamp((q.y-${(grid.extent[1] - 2).toFixed(4)})/2.,0.,1.);
  q.y=min(q.y,${(grid.extent[1] - 0.5 * cell[1]).toFixed(4)});
  if(edge<=0.) return vec4(0.);
  vec3 cellAt=q/${vec(cell)};
  cellAt.x+=wing*(west*2.-1.)*${(nx - 2).toFixed(1)};
  cellAt.z=clamp(cellAt.z,.5,mix(${main.toFixed(1)},${grid.wings.toFixed(1)},wing)-.5)+wing*(${main.toFixed(1)}+west*${grid.wings.toFixed(1)});
  vec4 found=bounced(0.,cellAt);
  found.a=mix(found.a,1.,over);
  return found;
}
#endif
// How far a face belongs to a room with probes of its own, from 0 to 1.
float inRoom(vec3 p,vec3 n){
  float own=0.,street=0.;${roomed}
  return own;
}
// The face itself looks along even. Bumps bend n from dot to dot, and at the wall of a room
// they would choose between its light and the street's.
vec4 indirectLight(vec3 p,vec3 n,vec3 even,vec3 gaze,float rough,out float edge,out vec3 mirrored){
  // Step off the surface so a wall doesn't read the probe behind it.
  vec3 q=p+n*.85-${vec(grid.lower)};
  // Change over between two columns of probes that both blocks hold.
  float aside=abs(p.x+n.x*.85), rest=${(grid.wings * cell[2]).toFixed(4)}-q.z;
  float wing=step(${(half - cell[0]).toFixed(4)},aside)*step(0.,rest);
  float west=step(p.x,0.);
  float across=wing>0. ? ${(half + shift).toFixed(4)}-aside : max(${half.toFixed(4)}-aside,min(rest,6.));
  float along=min(q.z,wing>0. ? rest : ${grid.extent[2].toFixed(4)}-q.z);
  float lantern=-1.;
  vec2 above=vec2(0.);
  edge=smoothstep(0.,6.,min(across,along))*smoothstep(0.,2.,q.y)
    // Over the top of the grid the traced light gives way slowly, or a line crosses the towers.
    *smoothstep(0.,7.,${(grid.extent[1] + 1).toFixed(4)}-q.y);
  vec3 cellAt=q/${vec(cell)};
  cellAt.x+=wing*(west*2.-1.)*${(nx - 2).toFixed(1)};
  cellAt.z=clamp(cellAt.z,.5,mix(${main.toFixed(1)},${grid.wings.toFixed(1)},wing)-.5)+wing*(${main.toFixed(1)}+west*${grid.wings.toFixed(1)});
  // Rooms hold their faint light, sky included, several times brighter.
  float lift=1.,street=0.;
  vec3 streetAt=cellAt;${rooms}
  vec4 a=bounced(0.,cellAt);
  a.rgb*=sqrt(lift);
  vec3 toward=(bounced(1.,cellAt).xyz-.50196)*4.;
  vec3 open=(bounced(2.,cellAt).xyz-.50196)*2.;
  // Keep some light on faces turned away from a strongly directional
  // bounce, where two harmonics would ring below zero.
  float side=max(.12,1.+dot(toward,n));
  if(roomAir>0.){
    // In a room nearly all light comes from one side. A curve through the same
    // two harmonics lets the far side go dark, where the straight sum cannot
    // (Geomerics, "Reconstructing diffuse lighting from spherical harmonic data").
    float lean=length(toward), r=min(.5*lean,.98), rest=(1.-r)/(1.+r);
    float q=.5+.5*dot(toward,n)/max(lean,1e-4);
    side=rest+(1.-rest)*(2.+2.*r)*pow(max(q,0.),1.+2.*r);
  }
  float facing=mix(side,above.x,above.y);
  // What a reflection meets. Walls and paving stand in for the sky that the
  // ray cannot reach, as a share of the open sky's own light.
  float clear=clamp(a.a+dot(open,gaze),0.,1.);
  // Two harmonics spread the few gaps of a grove over half the sky, and windows under
  // the trees shone as if they faced open country.
  clear*=mix(smoothstep(0.,.35,a.a),1.,roomAir);
  // They are too smooth for a skyline as well. Out of doors a level ray meets trees and
  // fronts about 9 m high, some 40 m off, unless the place is wide open.
  #ifndef OWN_SKYLINE
  float skyline=smoothstep(-.06,.06,gaze.y-(9.-p.y)/40.);
  clear*=mix(skyline,1.,max(max(roomAir,rough),smoothstep(.6,.95,a.a)));
  #endif
  if(lantern>=0.) clear=0.;
  roomSky=max(0.,lantern);
  vec3 walls=a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*max(.12,1.+dot(toward,-gaze));
  // A room keeps its sky in the same probes. That part is not on the walls.
  walls*=1.-.75*above.y;
  // Outdoors, lacquer in the darkest corner still shows a glint. A room mirrors
  // nothing but itself.
  mirrored=mix(.06,0.,roomAir)*(1.-clear)+clear+(1.-clear)*min(vec3(1.),walls/${vec(grid.sky)});
  vec4 light=vec4(a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*facing,clamp(a.a+dot(open,n),0.,1.));
  light.rgb*=mix(1.,indirectScale.x/max(.1,indirectScale.y),porch);
  if(street>0.){
    a=bounced(0.,streetAt);
    toward=(bounced(1.,streetAt).xyz-.50196)*4.;
    open=(bounced(2.,streetAt).xyz-.50196)*2.;
    light=mix(light,vec4(a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*max(.12,1.+dot(toward,n)),clamp(a.a+dot(open,n),0.,1.)),street);
  }
  return light;
}
`
/**
 * The same for the short light of the calm fair, out of doors and for reflections alone: what a smooth surface meets
 * there, as a share of the open sky. Indoors `known` is 0, and the light of the air has to do.
 */
export const plainReflection = `
vec3 plainMet(vec3 p,vec3 n,vec3 gaze,float rough,out float known,out float open){
  vec3 q=p+n*.85-${vec(grid.lower)};
  float aside=abs(p.x+n.x*.85),rest=${(grid.wings * cell[2]).toFixed(4)}-q.z;
  float wing=step(${(half - cell[0]).toFixed(4)},aside)*step(0.,rest),west=step(p.x,0.);
  float across=wing>0. ? ${(half + shift).toFixed(4)}-aside : max(${half.toFixed(4)}-aside,min(rest,6.));
  float along=min(q.z,wing>0. ? rest : ${grid.extent[2].toFixed(4)}-q.z);
  known=smoothstep(0.,6.,min(across,along))*smoothstep(0.,2.,q.y)*smoothstep(0.,7.,${(grid.extent[1] + 1).toFixed(4)}-q.y);
  open=1.;
  if(known<=0.) return vec3(1.);
  vec3 cellAt=q/${vec(cell)};
  cellAt.x+=wing*(west*2.-1.)*${(nx - 2).toFixed(1)};
  cellAt.z=clamp(cellAt.z,.5,mix(${main.toFixed(1)},${grid.wings.toFixed(1)},wing)-.5)+wing*(${main.toFixed(1)}+west*${grid.wings.toFixed(1)});
  vec4 a=bounced(0.,cellAt);
  open=mix(1.,a.a,known);
  known*=smoothstep(.02,.12,a.a);
  vec3 toward=(bounced(1.,cellAt).xyz-.50196)*4.,up=(bounced(2.,cellAt).xyz-.50196)*2.;
  float clear=clamp(a.a+dot(up,gaze),0.,1.)*smoothstep(0.,.35,a.a);
  // A level look meets trees and fronts some 9 m high, 40 m off, unless the place is wide open.
  clear*=mix(smoothstep(-.06,.06,gaze.y-(9.-p.y)/40.),1.,max(rough,smoothstep(.6,.95,a.a)));
  vec3 walls=a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*max(.12,1.+dot(toward,-gaze));
  return .06*(1.-clear)+clear+(1.-clear)*min(vec3(1.),walls/${vec(grid.sky)});
}
`
export const openSky = vec(grid.sky)
