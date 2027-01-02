import * as T from 'three'
import { takePanes } from './panes.ts'
import { mirrors, type Shiny } from './reflections.ts'

// The one glass of every shop window, flat or bent, and of silvered letters. What it mirrors comes from reflections.ts:
// the street as it stands, for panes in a plane that has a mirror, and the soft light of that side for all others.
// How much of it comes back, the veil of the sky, dust and iron are here.

/**
 * How glass that is silvered on its back mirrors. True silver has none of the first three.
 */
export type Silver = {
  /** Bright and dark come nearer to each other: 0 as they are, 1 all alike. */
  gentle?: number
  /** What stays as bright as it is then, as a share of plain daylight. */
  middle?: number
  /** How much of the colour goes. */
  grey?: number
  /** Old silver is never quite even. By how many metres an edge is blurred on the glass. */
  blur?: number
}
/** Has a pane mirror as silvered glass does. */
export function silver(
  pane: T.BufferGeometry,
  { gentle = 0, middle = 1, grey = 0, blur = 0 }: Silver = {},
) {
  const { count } = pane.attributes.position
  const each = Float32Array.from({ length: 4 * count }, (_, i) => [middle, grey, gentle, blur][i % 4])
  return pane.setAttribute('silver', new T.BufferAttribute(each, 4))
}
/** How much of the light a clear sheet sends back at an angle, from both its faces and again inside it. */
export const sheetGLSL = `
float sheetReflectance(float cosine){
  float f=.04+.96*pow(1.-clamp(cosine,0.,1.),5.);
  return 2.*f/(1.+f);
}
`
// Panes of a row that hang a hand's breadth in front of or behind each other still share a mirror. It is right for
// both, but ends where its own pieces end: when this was .6, glass under a shelf had that of the pane above it, and
// was torn off at the shelf.
const stepped = 0.1
// Twice the most that a pane leans, in radians. See `tilt` in the shader.
const astray = 0.0135

const vertexShader = `attribute vec4 silver;flat varying vec4 silvered;varying vec3 at;varying vec3 flatN;varying vec2 st;flat varying vec4 own;
void main(){
  mat4 m=modelMatrix*instanceMatrix;
  at=(m*vec4(position,1.)).xyz;
  // Some bays are squeezed to fit between their piers. A slanted pane then turns,
  // and its normal does not follow the matrix that places it.
  flatN=mat3(cross(m[1].xyz,m[2].xyz),cross(m[2].xyz,m[0].xyz),cross(m[0].xyz,m[1].xyz))*normal*sign(determinant(mat3(m)));
  st=uv;
  // Clear panes leave it out, which reads as 0, 0, 0 and 1.
  silvered=silver;
  // No two panes hang quite alike.
  own=fract(sin(m[3].x*vec4(12.99,78.23,37.72,9.15)+m[3].z*vec4(39.35,11.14,83.16,51.71)+m[3].y*7.31)*43758.5453);
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`
const fragmentShader = `flat varying vec4 silvered;varying vec3 at;varying vec3 flatN;varying vec2 st;flat varying vec4 own;
uniform sampler2D surface;uniform vec3 daylight;
void main(){
  vec3 n=normalize(flatN);
  vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));
  vec3 rise=cross(n,side);
  vec2 s=vec2(dot(at,side),at.y);
  // Polished plate of the time. It hangs a hair out of true, bows slowly and
  // carries faint waves from the rollers, which bend straight lines a little.
  vec2 tilt=(own.xy-.5)*.006;
  tilt+=vec2(sin(s.x*1.9+own.z*17.+.8*sin(s.y*1.3+own.w*6.)),sin(s.y*2.3+own.w*23.+.7*sin(s.x*1.7)))*.0011;
  tilt+=vec2(sin(s.x*9.7+s.y*2.1+own.x*31.),.6*sin(s.y*7.9-s.x*1.4+own.y*29.))*.00042;
  // Polishing by hand leaves shallow hollows, a palm to a forearm wide. No two are alike,
  // and a lamp post seen in them has soft kinks.
  vec2 hollow=s*vec2(2.7,1.9)+own.zw*13.;
  tilt+=vec2(cos(hollow.x*2.+3.1*sin(hollow.y*1.3))+.6*cos(hollow.x*4.7-2.3*sin(hollow.y*2.9)),
             .7*cos(hollow.y*2.6+2.7*sin(hollow.x*1.1)))*.0006;
  vec3 sight=normalize(at-cameraPosition);
  vec3 ray=reflect(sight,normalize(n-side*tilt.x-rise*tilt.y));
  // Old silver is never quite even: an edge in it is as wide as \`blur\` on the glass.
  float soft=silvered.x>0.?log2(max(1.,mirrorSoft(at,n,silvered.w))):0.;
  vec3 mirrored=mirrorOn(at,n,ray,soft);
  float coat=silvered.x>0.?1.:0.;
  mirrored=min(mirrored,vec3(24.));
  // Open sky in glass is a pale grey veil that never tints what stands behind. In the plate
  // of MAX it is nearly white in the upper panes, with the towers opposite dark against it,
  // and the figures below stand clear.
  float bright=dot(mirrored,vec3(.2126,.7152,.0722)),open=smoothstep(.08,.26,ray.y)*smoothstep(.1,.32,bright);
  // Blue sky comes back nearly as pale as cloud, so its edges never cut through the goods.
  vec3 veiled=mix(mirrored,3.*pow(bright,.55)*vec3(.97,1.,1.04),.8*open);
  // Silver sends back nearly all, as softly as \`Silver\` says.
  float middle=max(silvered.x,1e-4)*dot(daylight,vec3(.2126,.7152,.0722));
  vec3 calm=mix(mirrored,vec3(bright),silvered.y)*pow(max(bright,1e-4)/middle,-silvered.z);
  mirrored=mix(veiled,calm,coat);
  // Both faces of the sheet reflect, and again inside it: 4 percent each by the book, seen
  // head-on. We take 3. The shops here get less light than real ones, where the street
  // shines in and is thrown about, so at full strength the sunlit side of the bridge stands
  // before the figures. At 2 the pillar and street that show in the plate of Batik are lost.
  float face=.03+.97*pow(1.-min(1.,abs(dot(sight,n))),5.);
  float sheet=mix(2.*face/(1.+face),.84,coat);
  // A film of dust that shows where light falls on it, thicker at the edges.
  vec2 near=min(st,1.-st);
  float film=texture2D(surface,s*.63).r;
  float dust=(.004+.03*film*film)*(1.+1.2*exp(-max(0.,min(near.x,near.y))*28.));
  // The cloth never gets into the corners, least of all the lower ones.
  float corner=length(max(vec2(0.),near)/vec2(.11,.09));
  dust+=(.035+.09*film)*exp(-corner*corner*1.6)*(st.y<.5?1.:.45);
  // Plate glass of the time holds iron. What shows through it is a little darker and
  // greener, and the last finger's breadth at the rim is clearly green.
  float iron=(.022+.05*exp(-max(0.,min(near.x,near.y))*160.))*(1.-coat);
  vec3 light=mirrored*vec3(.95,.99,1.)*sheet+daylight*(.5*dust+iron*vec3(.02,.075,.05));
  float cover=1.-(1.-sheet)*(1.-dust)*(1.-iron);
  gl_FragColor=vec4(light/cover,cover);
  #include <colorspace_fragment>
}`

/** The glass of all panes. `surface` is how dust lies on it, and `daylight` what falls on that. */
export const shopGlass = (surface: T.Texture, daylight: T.Color) =>
  mirrors(
    new T.ShaderMaterial({
      name: 'shop window',
      transparent: true,
      vertexShader,
      fragmentShader,
      uniforms: { surface: { value: surface }, daylight: { value: daylight } },
    }),
  )

const v = new T.Vector3(),
  m = new T.Matrix4()
function describe(mesh: T.InstancedMesh, index: number) {
  const g = mesh.geometry
  mesh.getMatrixAt(index, m)
  m.premultiply(mesh.matrixWorld)
  const normals = new T.Matrix3().getNormalMatrix(m)
  const facing = new T.Vector3()
  const one = new T.Vector3()
    .fromBufferAttribute(g.attributes.normal, 0)
    .applyMatrix3(normals)
    .normalize()
  for (let i = 0; i < g.attributes.normal.count; i++) {
    v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(normals).normalize()
    if (v.dot(one) < 0.9995) throw Error('Bent glass has no plane: ' + (g.name || g.type))
    facing.add(v)
  }
  facing.normalize()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  // Corners in order round the pane, in its own frame.
  const flat = max.z - min.z < 1e-4
  const corners = (
    flat
      ? [
          [min.x, min.y, min.z],
          [max.x, min.y, min.z],
          [max.x, max.y, min.z],
          [min.x, max.y, min.z],
        ]
      : [
          [min.x, min.y, min.z],
          [max.x, min.y, max.z],
          [max.x, max.y, max.z],
          [min.x, max.y, min.z],
        ]
  ).map(([x, y, z]) => new T.Vector3(x, y, z).applyMatrix4(m))
  return { facing, corners }
}

/** Glass with a relief, for `userData.relief` of its mesh: where its flat sheet lies along its own z, and how far the relief turns a ray. */
export type Relief = { z: number; astray: number }
/** The sheets of a scene that have a finish of their own, because they are pressed or cut. */
function* reliefs(scene: T.Scene): Generator<Shiny> {
  const found: T.InstancedMesh[] = []
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.userData.relief) found.push(o)
  })
  for (const mesh of found) {
    const { z, astray } = mesh.userData.relief as Relief
    mesh.geometry.computeBoundingBox()
    const { min, max } = mesh.geometry.boundingBox!
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.premultiply(mesh.matrixWorld)
      const piece = [
        [min.x, min.y],
        [max.x, min.y],
        [max.x, max.y],
        [min.x, max.y],
      ].map(([x, y]) => new T.Vector3(x, y, z).applyMatrix4(m))
      const normal = new T.Vector3(0, 0, 1).transformDirection(m)
      yield { normal, offset: piece[0].dot(normal), pieces: [piece], stepped, sends: 0.06, astray }
    }
  }
}

// Most shops made a plain sheet of their own. Whatever holds the same numbers counts as one shape.
function sameShapes() {
  const found = new Map<string, T.BufferGeometry>(),
    known = new Map<T.BufferGeometry, T.BufferGeometry>()
  return (g: T.BufferGeometry) => {
    let same = known.get(g)
    if (!same) {
      const parts = Object.entries({ ...g.attributes, index: g.index })
      const numbers = parts
        .map(([name, a]) =>
          a instanceof T.BufferAttribute
            ? `${name} ${a.itemSize} ${a.normalized} ${a.array.constructor.name} ${a.array}`
            : `${name} ${a ? g.uuid : 'none'}`,
        )
        .sort()
        .join('|')
      same = found.get(numbers) ?? g
      found.set(numbers, same)
      known.set(g, same)
    }
    return same
  }
}

/**
 * Takes every flat pane of a scene, once it is built, and gives them all one glass. `glass` is the material that shops give
 * their panes. A mesh marked `shopGlass` joins them, whether it holds one pane an instance or many sheets in one
 * shape. Returns the planes that they mirror in.
 */
export function shopWindows(scene: T.Scene, glass: T.Material, material: T.Material) {
  const shiny = [...reliefs(scene)]
  const taken = scene.children.flatMap((o) =>
    o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && o.userData.shopGlass ? takePanes(o) : [],
  )
  const loose = new T.InstancedMesh(new T.PlaneGeometry(), glass, taken.length)
  taken.forEach((place, i) => loose.setMatrixAt(i, place))
  const shapes = new Map<T.BufferGeometry, T.Matrix4[]>(),
    shapeOf = sameShapes()
  for (const mesh of [...scene.children, loose]) {
    if (!(mesh instanceof T.InstancedMesh)) continue
    if (mesh.material !== glass && !mesh.userData.shopGlass) continue
    const shape = shapeOf(mesh.geometry),
      coat = shape.attributes.silver
    for (let i = 0; i < mesh.count; i++) {
      const { facing, corners } = describe(mesh, i)
      shiny.push({
        normal: facing,
        offset: corners[0].dot(facing),
        pieces: [corners],
        stepped,
        sends: coat ? 0.84 : 0.06,
        astray,
      })
      const place = new T.Matrix4()
      mesh.getMatrixAt(i, place)
      shapes.set(shape, [...(shapes.get(shape) ?? []), place.premultiply(mesh.matrixWorld)])
    }
    scene.remove(mesh)
  }
  for (const [shape, all] of shapes) {
    const mesh = new T.InstancedMesh(shape, material, all.length)
    mesh.name = 'shop window'
    // Nothing behind it is drawn once it is there. So clear glass comes after all else that light shines through,
    // and silver, which hides what is behind it anyway, before (threads that hang in front of it have -1).
    mesh.renderOrder = shape.attributes.silver ? -2 : 1
    all.forEach((place, i) => mesh.setMatrixAt(i, place))
    mesh.layers.set(3)
    // Stay at the top level, where fixed things are looked for.
    scene.add(mesh)
  }
  return shiny
}
