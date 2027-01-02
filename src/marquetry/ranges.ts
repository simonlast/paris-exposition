// Which parts of the scene can matter to a view at all. Each copy comes with all its chunks, near and
// far, so a large scene has millions of pairs of the two, and a view that moves would go through
// all of them for every picture. Nearly all are out of view, or finer than one can see from
// there. So 64 pairs that follow one another share a box and the largest error among them, and a
// view looks at those first. What it then passes over it would have passed over one by one.

/** Pairs to a range. As many as one group of a compute shader takes. */
export const range = 64
/**
 * So many copies that follow one another have their pairs sorted together, the roughest first. Then a
 * range holds things of one size, and most are too fine all at once. If one of these copies moves, only
 * their ranges are measured anew.
 */
const tile = 256
const kinds = 32

/** What a range is to the card, and how a view begins its list of those that can matter. */
const shared = (binding: number, how: string) => /* wgsl */ `
struct Range{low:vec3f,error:f32,high:vec3f,a:f32,near:vec3f,b:f32,far:vec3f,c:f32,};
@group(0) @binding(${binding}) var<storage,${how}> ranges:array<Range>;`
export const rangeBytes = 64
/** Numbers before that list: how many, and how many groups are to look at them. */
export const listHead = 4

/** Both want what the chooser's shaders share, with `Look`, `Copy`, `Chunk` and `stands`. */
export const measuring = (given: string) => /* wgsl */ `
@group(0) @binding(0) var<storage,read> copies:array<Copy>;
@group(0) @binding(1) var<storage,read> chunks:array<Chunk>;
@group(0) @binding(2) var<storage,read> pairs:array<vec2u>;
@group(0) @binding(3) var<storage,read> which:array<u32>;
${shared(4, 'read_write')}
${given}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let i=g.x*64u+k;
  // How many, then how many pairs there are.
  if(i>=which[0]){return;}
  let to=which[i+2u];
  var r=Range(vec3f(1e30),0.,vec3f(-1e30),0.,vec3f(1e30),0.,vec3f(-1e30),0.);
  for(var n=${range}u*to;n<min(${range}u*(to+1u),which[1]);n++){
    let c=copies[pairs[n].x];
    // It isn't there.
    if(c.most<=0.){continue;}
    let some=chunks[pairs[n].y];
    let at=stands(c,some.ball.xyz);let wide=some.ball.w*c.most;
    r.low=min(r.low,at-wide);r.high=max(r.high,at+wide);
    // As the chooser has it: this one is never too fine.
    if(some.error>=1e19){r.error=1e30;continue;}
    let from_=stands(c,some.reach.xyz);let reach=some.reach.w*c.most;
    r.near=min(r.near,from_-reach);r.far=max(r.far,from_+reach);
    r.error=max(r.error,some.error*c.most);
  }
  ranges[to]=r;
}`
export const looking = (given: string) => /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
${shared(1, 'read')}
@group(0) @binding(2) var<storage,read_write> list:array<atomic<u32>>;
${given}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let i=g.x*64u+k;
  if(i*${range}u>=look.pairs){return;}
  let r=ranges[i];
  if(r.low.x>r.high.x){return;}
  // A little room, as sums are not exact.
  let at=.5*(r.low+r.high);let wide=.5*(r.high-r.low)+.001;
  for(var s=0;s<6;s++){
    let side=look.sides[s];
    if(dot(side.xyz,at)+side.w< -dot(abs(side.xyz),wide)){return;}
  }
  if(r.error<1e19){
    if(look.flat>0.){if(r.error*look.near<=.999*look.flat){return;}}
    else{
      let away=length(max(max(r.near-look.eye,look.eye-r.far),vec3f(0.))-.001);
      if(r.error*look.near<=.999*look.slope*away){return;}
    }
  }
  let n=atomicAdd(&list[0],1u);
  atomicStore(&list[${listHead}u+n],i);
  atomicStore(&list[1],1024u);atomicStore(&list[3],1u);
  atomicMax(&list[2],n/1024u+1u);
}`

/** Keeps the order of the pairs, and which ranges have to be measured. */
export function rangesOf() {
  // Where the pairs of each tile begin, and where they end.
  const begins: number[] = [],
    ends: number[] = []
  // The copies that may move, by the first one.
  const rows: { first: number; tile: number }[] = []
  const stale = new Set<number>()
  return {
    /**
     * In which order the pairs of `many` new copies are written. `fine` holds for each chunk of a
     * copy the logarithm of its error, and `sizes` those of the copies. Tells for each pair its
     * copy, its chunk and its place.
     */
    lay(
      at: { copy: number; pair: number },
      sizes: Float32Array,
      about: (i: number) => { fine: Float32Array; tiles: Set<number> },
      put: (copy: number, chunk: number, to: number) => void,
    ) {
      const many = sizes.length
      rows.push({ first: at.copy, tile: begins.length })
      let pair = 0
      const next = new Uint32Array(kinds + 1)
      const kindOf = (fine: number) => Math.max(0, Math.min(kinds - 1, 8 - Math.floor(fine)))
      for (let from = 0; from < many; from += tile) {
        const to = Math.min(many, from + tile)
        next.fill(0)
        for (let i = from; i < to; i++)
          for (const one of about(i).fine) next[kindOf(one + sizes[i]) + 1]++
        next[0] = pair
        for (let k = 0; k < kinds; k++) next[k + 1] += next[k]
        begins.push(at.pair + pair)
        pair = next[kinds]
        ends.push(at.pair + pair)
        for (let i = from; i < to; i++) {
          const { fine, tiles } = about(i)
          tiles.add(begins.length - 1)
          for (let k = 0; k < fine.length; k++) put(i, k, next[kindOf(fine[k] + sizes[i])]++)
        }
        stale.add(begins.length - 1)
      }
    },
    /** A copy stands elsewhere. */
    moved(copy: number) {
      let [lo, hi] = [0, rows.length - 1]
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1
        if (rows[mid].first <= copy) lo = mid
        else hi = mid - 1
      }
      stale.add(rows[lo].tile + Math.floor((copy - rows[lo].first) / tile))
    },
    /** The balls or errors of a shape are others. */
    changed(tiles: Iterable<number>) {
      for (const one of tiles) stale.add(one)
    },
    /** Which ranges to measure anew, each once. */
    take() {
      const all = new Set<number>()
      for (const one of stale)
        for (let r = Math.floor(begins[one] / range); r * range < ends[one]; r++) all.add(r)
      stale.clear()
      return all
    },
  }
}
