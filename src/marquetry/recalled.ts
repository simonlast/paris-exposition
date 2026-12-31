// What of each piece showed lately. Of the leaves in a bed one in ten shows. The others can seldom
// be proven hidden before they are drawn, as there are gaps between leaves everywhere, and a corner
// that shows nowhere costs the card as much as any other. But what shows changes little from one
// picture to the next. So while the eye moves, only those triangles are drawn that showed in one
// of the last pictures. All others take turns: each picture draws some pieces whole, and what shows
// of them is remembered from then on. A piece that was not in the last picture, or stood at its
// edge, is drawn whole at once. At rest everything is, so a still picture lacks nothing.

/** Pieces that are remembered. Each has a place by its number and its copy's, or one of the next. */
const many = 2 ** 17
const tries = 4
/** A bit for each block, twice: those of these pictures, and those of the ones before. */
const words = 8
/** After so many pictures the older half is forgotten. */
const span = 12
/**
 * How many numbers a piece takes: when it was last looked at, its copy, itself, since when, what
 * was found when it was drawn whole, and in how many pictures that is done once.
 */
const head = 6
export const rowWords = head + 2 * words
export const rowsFor = { head, words, bytes: 4 * rowWords * many, bits: 32 * words }
/**
 * While the eye moves a piece is drawn whole in one of so many pictures at least. How often follows
 * from what was found the last time: what showed of it and was not remembered is just what would have
 * been missing. That is weighed against all the piece has to draw. Blades finer than a dot show now
 * here, now there, so what they did before tells little, and they are drawn whole more often.
 */
export const inTurn = 8
const much = 0.06,
  little = 0.02
/**
 * What the eye passes by more than this share of its distance is drawn whole, as after a leap: from
 * there one sees other leaves.
 */
export const past = 0.1
/**
 * With more dots of the picture to a block than this a piece is always drawn whole. It costs little
 * for what one sees of it, and a wall that comes out from behind a trunk would come in patches.
 */
const large = 64

/**
 * When what showed is remembered, and when it is forgotten. Other dots meet other triangles, so what
 * showed in a picture of another size tells little. But whoever stops gets a picture with all its dots
 * and mostly goes on from there with fewer again. That picture is drawn whole and leaves the memory
 * alone, so setting off costs no more than being on the way.
 */
export function memoryOf() {
  let size = '',
    view: number[] = []
  return {
    /** For a picture of this size and view: whether to recall at all, and whether to forget first. */
    next(now: string, to: ArrayLike<number>) {
      const stands = view.length === to.length && view.every((n, i) => n === to[i])
      if (stands && now !== size) return { recalls: false, forgets: false }
      const forgets = now !== size
      size = now
      view = Array.from(to)
      return { recalls: true, forgets }
    },
  }
}

/** Where the list of what is chosen says which place a piece has, and that only some is drawn. */
export const placeOf = { from: 12, mask: (2 * many - 1) << 12, some: 1 << 30 }

/**
 * How many blocks of a piece are drawn, and what the list says of it. It wants `rows`, `look` and
 * `carried`.
 */
export const recalling = /* wgsl */ `
// Whether a ball stood in the picture before with all of it.
fn stoodInside(at:vec3f,r:f32)->bool{
  let v=look.past*vec4f(at,1.);
  let near=-v.z-r;let far=-v.z+r;
  if(look.pasts==0u||near<=look.pastNear){return false;}
  let lo=min((v.xy-r)/near,(v.xy-r)/far)*look.pastLens.xy-look.pastLens.zw;
  let hi=max((v.xy+r)/near,(v.xy+r)/far)*look.pastLens.xy-look.pastLens.zw;
  return all(lo>=vec2f(-1.))&&all(hi<=vec2f(1.));
}
fn recall(copy:u32,piece:u32,n:u32,at:vec3f,r:f32)->vec2u{
  let wide=.5*r/(look.slope*max(distance(at,look.eye),1e-9));
  if(n>${32 * words}u||3.*wide*wide>${large}.*f32(n)){return vec2u(n,0u);}
  var h=(copy*0x9e3779b1u)^(piece*0x85ebca77u);
  h=(h^(h>>15u))*0x2c1b3c6du;h=h^(h>>13u);
  var row=0xffffffffu;
  for(var k=0u;k<${tries}u;k++){
    let a=${rowWords}u*((h+k)&${many - 1}u);
    if(atomicLoad(&rows[a+1u])==copy+1u&&atomicLoad(&rows[a+2u])==piece){row=a;break;}
  }
  if(row==0xffffffffu){
    // The place of one that nobody looked at any more.
    for(var k=0u;k<${tries}u;k++){
      let a=${rowWords}u*((h+k)&${many - 1}u);
      let last=atomicLoad(&rows[a]);
      if(last!=0u&&last+${span}u>=look.nth){continue;}
      if(!atomicCompareExchangeWeak(&rows[a],last,look.nth).exchanged){continue;}
      atomicStore(&rows[a+1u],copy+1u);atomicStore(&rows[a+2u],piece);atomicStore(&rows[a+3u],look.nth);
      atomicStore(&rows[a+4u],0x80000000u);atomicStore(&rows[a+5u],1u);
      for(var w=0u;w<${2 * words}u;w++){atomicStore(&rows[a+${head}u+w],0u);}
      return vec2u(n,(a/${rowWords}u+1u)<<${placeOf.from}u);
    }
    return vec2u(n,0u);
  }
  let known=atomicLoad(&rows[row])+1u==look.nth;
  atomicStore(&rows[row],look.nth);
  if(look.nth-atomicLoad(&rows[row+3u])>=${span}u){
    atomicStore(&rows[row+3u],look.nth);
    for(var w=0u;w<${words}u;w++){
      atomicStore(&rows[row+${head + words}u+w],atomicLoad(&rows[row+${head}u+w]));atomicStore(&rows[row+${head}u+w],0u);
    }
  }
  let mark=(row/${rowWords}u+1u)<<${placeOf.from}u;
  var every=atomicLoad(&rows[row+5u]);
  let found=atomicLoad(&rows[row+4u]);
  // Only of one that was drawn whole.
  if(found>0u){
    let share=f32((found>>16u)&32767u)/f32(n);
    if(share>${much}){every=max(1u,every>>1u);}else if(share<${little}){every=min(${inTurn}u,every<<1u);}
  }
  atomicStore(&rows[row+5u],every);
  let all=!known||(h+look.nth)%min(every,look.turns)==0u||!stoodInside(at,r)||look.moved>${past}*distance(at,look.eye);
  atomicStore(&rows[row+4u],select(0u,0x80000000u,all));
  if(all){return vec2u(n,mark);}
  var some=0u;
  for(var w=0u;w<(n+31u)/32u;w++){
    some+=countOneBits(atomicLoad(&rows[row+${head}u+w])|atomicLoad(&rows[row+${head + words}u+w]));
  }
  return vec2u(some,mark|${placeOf.some}u);
}`
