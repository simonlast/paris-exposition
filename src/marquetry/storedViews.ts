/** Leaves, or any triangles: three numbers a corner, linear colours, and how much of the sky a corner sees. */
type Leaves = Record<'position' | 'normal' | 'colour' | 'sky' | 'index', ArrayLike<number>>
// Anything far off, drawn as one card with stored views. A card turns to the eye and shows what
// the shape looks like from there: colour, cover, facing, sky and depth of each dot, stored from
// many directions over the upper half. The light is worked out when it is drawn. Depth moves
// every dot to its place between two stored directions, and each dot takes one view, mostly the
// nearest, so that nothing blurs.

export type Views = {
  middle: number[]
  radius: number
  side: number // views a side of the sheet
  dots: number // dots a side of a view
  // Three sheets, side * dots wide and high, that can be averaged without a fault.
  colour: Uint8Array // square root of the linear colour, cover
  facing: Uint8Array // mean of normal times normal: xx, yy, xy, xz
  rest: Uint8Array // yz, sky, depth
}
type Way = { r: number[]; u: number[]; d: number[] }
const unit = (v: number[]) => {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Right, up and towards the eye for a direction. The card must do the same.
export function wayOf(towards: number[]): Way {
  const d = unit(towards)
  const r = d[1] > 0.9999 ? [0, 0, 1] : unit([d[2], 0, -d[0]])
  return { r, u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], d }
}
// The directions fill a square: straight down in its middle, level along its edge.
export function directionOf(i: number, j: number, side: number) {
  const a = (2 * i) / (side - 1) - 1
  const b = (2 * j) / (side - 1) - 1
  const x = (a + b) / 2
  const z = (a - b) / 2
  return unit([x, 1 - Math.abs(x) - Math.abs(z), z])
}

export function storedViews(leaves: Leaves, side: number, dots: number, finer = 6): Views {
  const { position: p, normal, colour, sky, index } = leaves
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < index.length; i++)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], p[3 * index[i] + k])
      high[k] = Math.max(high[k], p[3 * index[i] + k])
    }
  const middle = low.map((l, k) => (l + high[k]) / 2)
  let radius = 0
  for (let i = 0; i < index.length; i++) {
    const at = 3 * index[i]
    radius = Math.max(
      radius,
      Math.hypot(p[at] - middle[0], p[at + 1] - middle[1], p[at + 2] - middle[2]),
    )
  }
  radius *= 1 + 2 / dots
  const wide = side * dots
  const out: Views = {
    middle,
    radius,
    side,
    dots,
    colour: new Uint8Array(4 * wide * wide),
    facing: new Uint8Array(4 * wide * wide),
    rest: new Uint8Array(4 * wide * wide),
  }
  const many = dots * finer
  const front = new Float32Array(many * many)
  const who = new Int32Array(many * many)
  const size = (2 * radius) / many
  const [x, y, z] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)]
  for (let v = 0; v < side * side; v++) {
    const { r, u, d } = wayOf(directionOf(v % side, Math.floor(v / side), side))
    front.fill(-Infinity)
    who.fill(-1)
    for (let t = 0; t < index.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const at = 3 * index[t + k]
        const q = [p[at] - middle[0], p[at + 1] - middle[1], p[at + 2] - middle[2]]
        x[k] = dot(q, r) / size + many / 2
        y[k] = dot(q, u) / size + many / 2
        z[k] = dot(q, d)
      }
      const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
      if (!area) continue
      const right = Math.min(many - 1, Math.floor(Math.max(x[0], x[1], x[2]) - 0.5))
      const head = Math.min(many - 1, Math.floor(Math.max(y[0], y[1], y[2]) - 0.5))
      for (let j = Math.max(0, Math.ceil(Math.min(y[0], y[1], y[2]) - 0.5)); j <= head; j++)
        for (let i = Math.max(0, Math.ceil(Math.min(x[0], x[1], x[2]) - 0.5)); i <= right; i++) {
          const a = ((x[1] - i - 0.5) * (y[2] - j - 0.5) - (x[2] - i - 0.5) * (y[1] - j - 0.5)) / area
          const b = ((x[2] - i - 0.5) * (y[0] - j - 0.5) - (x[0] - i - 0.5) * (y[2] - j - 0.5)) / area
          if (a < 0 || b < 0 || a + b > 1) continue
          const near = a * z[0] + b * z[1] + (1 - a - b) * z[2]
          if (near <= front[j * many + i]) continue
          front[j * many + i] = near
          who[j * many + i] = t
        }
    }
    const left = (v % side) * dots
    const foot = Math.floor(v / side) * dots
    for (let j = 0; j < dots; j++)
      for (let i = 0; i < dots; i++) {
        let full = 0
        const c = [0, 0, 0]
        const M = [0, 0, 0, 0, 0, 0]
        let [above, near] = [0, 0]
        for (let b = 0; b < finer; b++)
          for (let a = 0; a < finer; a++) {
            const at = (j * finer + b) * many + i * finer + a
            const t = who[at]
            if (t < 0) continue
            full++
            near += front[at]
            const q = index[t]
            above += sky[q]
            for (let k = 0; k < 3; k++) c[k] += colour[3 * q + k]
            const [e, f, g] = unit([normal[3 * q], normal[3 * q + 1], normal[3 * q + 2]])
            M[0] += e * e
            M[1] += f * f
            M[2] += g * g
            M[3] += e * f
            M[4] += e * g
            M[5] += f * g
          }
        if (!full) continue
        const at = 4 * ((foot + j) * wide + left + i)
        const byte = (w: number) => Math.round(255 * Math.min(1, Math.max(0, w)))
        for (let k = 0; k < 3; k++) out.colour[at + k] = byte(Math.sqrt(c[k] / full))
        out.colour[at + 3] = byte(full / finer ** 2)
        out.facing[at] = byte(M[0] / full)
        out.facing[at + 1] = byte(M[1] / full)
        for (const [k, m] of [M[3], M[4]].entries()) out.facing[at + 2 + k] = byte(m / full + 0.5)
        out.rest[at] = byte(M[5] / full + 0.5)
        out.rest[at + 1] = byte(above / full)
        out.rest[at + 2] = byte((near / full / radius + 1) / 2)
      }
    spread(out, left, foot)
  }
  return out
}
// Empty dots take what the next full one holds, so that edges don't mix with black.
function spread({ side, dots, colour, facing, rest }: Views, left: number, foot: number) {
  const wide = side * dots
  let edge: number[] = []
  const met = new Uint8Array(dots * dots)
  for (let i = 0; i < dots * dots; i++) {
    const at = (foot + Math.floor(i / dots)) * wide + left + (i % dots)
    if (colour[4 * at + 3]) {
      met[i] = 1
      edge.push(i)
    }
  }
  while (edge.length) {
    const next: number[] = []
    for (const i of edge) {
      const from = 4 * ((foot + Math.floor(i / dots)) * wide + left + (i % dots))
      for (const o of [i % dots ? i - 1 : -1, i % dots < dots - 1 ? i + 1 : -1, i - dots, i + dots]) {
        if (o < 0 || o >= dots * dots || met[o]) continue
        met[o] = 1
        next.push(o)
        const to = 4 * ((foot + Math.floor(o / dots)) * wide + left + (o % dots))
        for (let k = 0; k < 3; k++) colour[to + k] = colour[from + k]
        for (let k = 0; k < 4; k++) facing[to + k] = facing[from + k]
        for (let k = 0; k < 3; k++) rest[to + k] = rest[from + k]
      }
    }
    edge = next
  }
}

// For the card, `viewsText` where its corners are placed and `viewText` for its dots. `viewsOf` picks the three stored directions round the eye's, once a card;
// `viewAt` reads one dot of it, `viewFind` only says where, for sheets of one's own: `at` runs from -1 to 1 across the card. False where it is empty.
// The sheets need their mipmaps, and `dots` a number that halves four times. `lightOn` gives the sun, `sheenOn` its gloss.
export const viewsText = /* glsl */ `
vec3 viewDirection( vec2 node, float side ) {
  vec2 s = 2.0 * node / ( side - 1.0 ) - 1.0;
  vec2 p = 0.5 * vec2( s.x + s.y, s.x - s.y );
  return normalize( vec3( p.x, 1.0 - abs( p.x ) - abs( p.y ), p.y ) );
}
void viewWay( vec3 d, out vec3 r, out vec3 u ) {
  r = d.y > 0.9999 ? vec3( 0.0, 0.0, 1.0 ) : normalize( vec3( d.z, 0.0, - d.x ) );
  u = cross( d, r );
}
void viewsOf( vec3 d, float side, out vec4 nodes, out vec4 last ) {
  d.y = max( d.y, 0.0 );
  vec2 p = d.xz / ( abs( d.x ) + d.y + abs( d.z ) );
  vec2 s = 0.5 * ( vec2( p.x + p.y, p.x - p.y ) + 1.0 ) * ( side - 1.0 );
  vec2 i = min( floor( s ), side - 2.0 ), f = s - i;
  vec3 w;
  if ( f.x + f.y < 1.0 ) { nodes = vec4( i, i + vec2( 1.0, 0.0 ) ); last.xy = i + vec2( 0.0, 1.0 ); w = vec3( 1.0 - f.x - f.y, f.x, f.y ); }
  else { nodes = vec4( i + 1.0, i + vec2( 0.0, 1.0 ) ); last.xy = i + vec2( 1.0, 0.0 ); w = vec3( f.x + f.y - 1.0, 1.0 - f.x, 1.0 - f.y ); }
  w = w * w * w;
  last.zw = w.xy / ( w.x + w.y + w.z );
}
`
export const leavesLitText = /* glsl */ `
// Light from l on leaves that face as \`facing\` says, for an eye at v: x what comes back from the
// lit side, y what shines through, as shares of a leaf that faces the light.
vec2 lightOn( mat3 facing, vec3 l, vec3 v ) {
  float all = 0.93 * sqrt( max( 0.0, dot( l, facing * l ) ) );
  float more = dot( l, facing * v ) / sqrt( max( 1e-4, dot( v, facing * v ) ) );
  return max( vec2( 0.0 ), 0.5 * vec2( all + more, all - more ) );
}
// The sheen of l on them, as a share of that light: leaves that lie every way spread it, as the grains
// of a rough surface do (Heitz and others, The SGGX microflake distribution, 2015). "rough" is that of one leaf, 0 to 1.
float sheenOn( mat3 facing, vec3 l, vec3 v, float rough ) {
  vec3 h = normalize( l + v );
  float own = max( 1e-3, rough * rough * rough * rough );
  mat3 S = facing + mat3( own, 0.0, 0.0, 0.0, own, 0.0, 0.0, 0.0, own );
  vec3 a = cross( S[1], S[2] ), b = cross( S[2], S[0] ), c = cross( S[0], S[1] );
  float size = max( 1e-9, dot( S[0], a ) ), across = dot( h, h.x * a + h.y * b + h.z * c );
  float spread = size * sqrt( size ) / max( 1e-12, 3.141593 * across * across );
  float f = 1.0 - max( 0.0, dot( v, h ) );
  return ( 0.04 + 0.96 * f * f * f * f * f ) * spread / ( 4.0 * sqrt( dot( v, S * v ) ) );
}`
export const viewText =
  viewsText +
  /* glsl */ `
// Where in the sheets a dot of the card lies, and at which coarseness. "depths" has the depth in blue.
bool viewFind( sampler2D depths, float side, float dots, vec4 nodes, vec4 last, vec2 at, vec3 r, vec3 u, vec3 d,
  out vec3 found, out float near ) {
  // From afar several stored dots fall on one of the picture: coarser copies hold their mean.
  float lod = clamp( log2( 0.5 * dots * max( length( dFdx( at ) ), length( dFdy( at ) ) ) ), 0.0, 4.0 );
  uvec2 cell = uvec2( ivec2( floor( at * 0.5 * dots / exp2( floor( lod + 0.5 ) ) ) ) + 4096 );
  uint h = cell.x * 73856093u ^ cell.y * 19349663u; h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15;
  float dice = float( h >> 8 ) / 16777216.0;
  vec2 node = dice < last.z ? nodes.xy : dice < last.z + last.w ? nodes.zw : last.xy;
  vec3 vd = viewDirection( node, side ), vr, vu; viewWay( vd, vr, vu );
  vec3 here = at.x * r + at.y * u;
  float slope = max( 0.5, dot( vd, d ) );
  vec2 where; near = 0.0;
  for ( int i = 0; i < 3; i ++ ) {
    vec3 q = here + near * d;
    where = vec2( dot( q, vr ), dot( q, vu ) );
    if ( max( abs( where.x ), abs( where.y ) ) > 1.0 - 1.0 / dots ) return false;
    where = ( node + 0.5 + 0.5 * where ) / side;
    if ( i < 2 ) near += ( textureLod( depths, where, lod ).b * 2.0 - 1.0 - dot( q, vd ) ) / slope;
  }
  found = vec3( where, lod );
  return true;
}
mat3 facingOf( vec4 f, float yz ) {
  vec3 m = vec3( f.zw, yz ) - 0.501961;
  return mat3( f.x, m.x, m.y, m.x, f.y, m.z, m.y, m.z, max( 0.0, 1.0 - f.x - f.y ) );
}
bool viewAt( sampler2D colours, sampler2D facings, sampler2D rests, float side, float dots, vec4 nodes, vec4 last, vec2 at, vec3 r, vec3 u, vec3 d,
  out vec4 colour, out mat3 facing, out float sky, out float near ) {
  vec3 found;
  if ( ! viewFind( rests, side, dots, nodes, last, at, r, u, d, found, near ) ) return false;
  colour = textureLod( colours, found.xy, found.z );
  colour.rgb *= colour.rgb;
  vec4 f = textureLod( facings, found.xy, found.z ), g = textureLod( rests, found.xy, found.z );
  facing = facingOf( f, g.x );
  sky = g.y;
  return colour.a > 0.0;
}
${leavesLitText}`
