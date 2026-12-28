// Draws the view all round from the entrance out of pictures, on a canvas of its own. It runs
// beside the page, so that one can look about smoothly while the page builds the fair.
//
// One can also take the first steps in it. Every few metres along the way there are six more
// pictures, and beside each picture one that tells how far away everything in it is. For each dot
// of the screen the line of sight is followed through what the nearest two of these places saw.
export type Place = [x: number, y: number, z: number]
/**
 * A place on the way with its six pictures in one, three beside each other, and their distances. All
 * pictures were taken with one opening of the eye. `opens` tells how much wider the scene has it
 * when one looks ahead, half right, right and so on all round.
 */
export type Step = { at: Place; opens?: number[]; sight: string; far: string }
/** How far away all is in the first six pictures, and the places further on. */
export type Way = { at: Place; opens?: number[]; far: string; steps: Step[] }
export type Order =
  | {
      canvas: OffscreenCanvas
      faces: string[]
      small: string
      yaw: number
      way?: Way
    }
  | {
      yaw: number
      pitch: number
      fov: number
      width: number
      height: number
      /** Metres a second ahead and to the right, for as long as a key is held. */
      go: [ahead: number, right: number]
      /** Where the scene has the eye by now, once it leads. */
      eye?: Place
    }
export type Answer = 'ready' | 'failed' | { eye: Place; wide: boolean }

const page = self as unknown as { postMessage(what: Answer): void }

const corner = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`
// Ahead, right, behind, left, up and down, each a right angle wide. What has not come yet is
// shown from the small picture, which has all six side by side.
const dot = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D faces[6];
uniform sampler2D small,sightA,sightB,farA,farB;
uniform int there;
// Which places are there: the first, whose pictures are the six, or one further on.
uniform ivec2 places;
uniform vec2 size,reach,turn;
// The eye as seen from each of the two, and how much the second one counts.
uniform vec3 fromA,fromB;
uniform float share,wider,fine;
out vec4 colour;
const float nearest=1.2;
vec4 face(int i,vec2 p){
  vec2 at=vec2(.5+.5*p.x,.5-.5*p.y);
  if((there>>i&1)==0){
    vec2 half_=.5/vec2(textureSize(small,0));
    at=clamp(at,half_.y,1.-half_.y);
    return textureLod(small,vec2((at.x+float(i))/6.,at.y),0.);
  }
  if(i==0) return textureLod(faces[0],at,0.);
  if(i==1) return textureLod(faces[1],at,0.);
  if(i==2) return textureLod(faces[2],at,0.);
  if(i==3) return textureLod(faces[3],at,0.);
  if(i==4) return textureLod(faces[4],at,0.);
  return textureLod(faces[5],at,0.);
}
int side(vec3 d,out vec2 p,out float m){
  vec3 a=abs(d);
  if(a.y>max(a.x,a.z)){m=a.y;p=vec2(d.x,d.y>0.?d.z:-d.z)/m;return d.y>0.?4:5;}
  if(a.z>a.x){m=a.z;p=vec2(d.z<0.?d.x:-d.x,d.y)/m;return d.z<0.?0:2;}
  m=a.x;p=vec2(d.x>0.?d.z:-d.z,d.y)/m;return d.x>0.?1:3;
}
vec3 look(bool second,vec3 d){
  vec2 p;float m;int i=side(d,p,m);
  if((second?places.y:places.x)<=0) return face(i,p).rgb;
  vec2 cell=vec2(second?textureSize(sightB,0):textureSize(sightA,0))/vec2(3.,2.);
  vec2 at=(clamp(vec2(.5+.5*p.x,.5-.5*p.y),.5/cell,1.-.5/cell)+vec2(i%3,i/3))/vec2(3.,2.);
  return second?textureLod(sightB,at,0.).rgb:textureLod(sightA,at,0.).rgb;
}
// The distance in steps of a logarithm, and 0 for the sky.
float told(bool second,ivec2 at){
  vec4 n=floor((second?texelFetch(farB,at,0):texelFetch(farA,at,0))*255.+.5);
  return n.r*16.+n.g;
}
ivec2 cellOf(bool second){return (second?textureSize(farB,0):textureSize(farA,0))/ivec2(3,2);}
// How much nearer the thing in that direction is than the point itself: above 1 it lies before it.
float before(bool second,vec3 q,float w){
  vec2 p;float m;int i=side(q,p,m);
  ivec2 cell=cellOf(second);
  ivec2 at=clamp(ivec2(vec2(.5+.5*p.x,.5-.5*p.y)*vec2(cell)),ivec2(0),cell-1)+ivec2(i%3,i/3)*cell;
  float n=told(second,at);
  if(n==0.) return w<=1e-6?1.:0.;
  float far=.5*exp2((n-1.)*(13./4094.));
  return w<=1e-6?1e6:m/(w*far);
}
// Beside the edge of a thing a picture has some of its colour on what lies behind.
bool stained(bool second,vec3 q){
  vec2 p;float m;int i=side(q,p,m);
  ivec2 cell=cellOf(second),at=ivec2(vec2(.5+.5*p.x,.5-.5*p.y)*vec2(cell));
  float n=told(second,clamp(at,ivec2(0),cell-1)+ivec2(i%3,i/3)*cell);
  for(int k=0;k<8;k++){
    ivec2 by=ivec2[8](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1),ivec2(2,0),ivec2(-2,0),ivec2(0,2),ivec2(0,-2))[k];
    float near=told(second,clamp(at+by,ivec2(0),cell-1)+ivec2(i%3,i/3)*cell);
    if(near>0.&&(n==0.||near<n-30.)) return true;
  }
  return false;
}
// Follows the line of sight. Finds what it meets, and how sure that is: 0 if it only went past the
// edge of a thing, behind which nobody looked from there. Then it is what stands right beside that
// edge, or the thing would show a second time.
float meet(bool second,vec3 from,vec3 d,out vec3 hit){
  // In parts as long as they look from there.
  vec3 across=from-d*dot(from,d);
  float off=length(across);
  hit=d;
  if(off<.004) return 1.;
  float wide=float((second?textureSize(farB,0):textureSize(farA,0)).x)/3.;
  float most=atan(off/nearest);
  int many=clamp(int(most*wide*fine),6,int(320.*fine));
  float last=1./nearest;
  bool behind=false;
  vec3 clear=d,further=d,beside=d;
  for(int i=0;i<many;i++){
    float w=i==many-1?0.:tan(most*(1.-(float(i)+.5)/float(many)))/off;
    float b=before(second,from*w+d,w);
    if(b>=.9995){
      if(!behind) beside=further;
      if(!behind||b<1.02){
        float a=last,c=w;
        for(int j=0;j<7;j++){float e=.5*(a+c);if(before(second,from*e+d,e)>=.9995)c=e;else a=e;}
        vec3 q=from*c+d;
        if(before(second,q,c)<1.018){hit=q;return stained(second,q)?.5:1.;}
      }
      behind=true;
    }else{
      behind=false;
      // Two steps back, as the dots at an edge have some of its colour.
      further=clear;
      clear=from*last+d;
    }
    last=w;
  }
  hit=beside;
  return 0.;
}
// Lets more or less light in, and keeps black black and white white, as film does.
vec3 opened(vec3 c){
  c=pow(c,vec3(2.2));
  return pow(c*wider/(1.+c*(wider-1.)),vec3(1./2.2));
}
void main(){
  vec3 d=vec3((gl_FragCoord.xy/size*2.-1.)*reach,-1.);
  vec2 a=vec2(cos(turn.x),sin(turn.x)),b=vec2(cos(turn.y),sin(turn.y));
  d=vec3(d.x,d.y*b.x-d.z*b.y,d.y*b.y+d.z*b.x);
  d=normalize(vec3(d.x*a.x-d.z*a.y,d.y,d.x*a.y+d.z*a.x));
  colour.a=1.;
  if(places.x<0){colour.rgb=opened(look(false,d));return;}
  vec3 p,q;
  float one=meet(false,fromA,d,p);
  colour.rgb=look(false,p);
  if(places.y>=0&&(one<1.||share>0.)){
    float two=meet(true,fromB,d,q);
    if(two>=one&&two>0.) colour.rgb=mix(colour.rgb,look(true,q),two>one?1.:share);
  }
  colour.rgb=opened(colour.rgb);
}`

/**
 * How far off the way one can go before the scene is there, and how far past its end. Before the end
 * one gets slower, so that nobody runs against it: `slow` is how many seconds of it are left then.
 */
const beside = 1.2,
  past = 0.6,
  slow = 1.6

async function show({ canvas, faces, small, yaw: ahead, way }: Extract<Order, { canvas: unknown }>) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw Error('No canvas to look about in')
  const program = gl.createProgram()
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, corner],
    [gl.FRAGMENT_SHADER, dot],
  ] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? 'Cannot link')
  gl.useProgram(program)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const [there, size, reach, turn, places, fromA, fromB, share, wider, fine] = [
    ...['there', 'size', 'reach', 'turn', 'places', 'fromA', 'fromB', 'share', 'wider', 'fine'],
  ].map(at)
  gl.uniform1iv(at('faces'), [0, 1, 2, 3, 4, 5])
  gl.uniform1i(at('small'), 6)
  for (const [i, name] of ['sightA', 'sightB', 'farA', 'farB'].entries()) gl.uniform1i(at(name), 7 + i)
  let come = 0,
    news = false
  const take = async (url: string, exact = false) => {
    const response = await fetch(url)
    if (!response.ok) throw Error('Cannot load ' + url)
    const picture = await createImageBitmap(await response.blob(), {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + 15)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, exact ? gl.NEAREST : gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, exact ? gl.NEAREST : gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value)
    picture.close()
    news = true
    return texture
  }
  const bind = (texture: WebGLTexture, unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
  }
  const put = async (url: string, unit: number) => {
    bind(await take(url), unit)
    if (unit < 6) come |= 1 << unit
  }
  // The places that have come, the first one first. Without its distances one only looks about.
  const known: { at: Place; opens?: number[]; far: WebGLTexture; sight?: WebGLTexture }[] = []
  /** How many metres of the way one has gone. */
  let gone = 0
  const eye: Place = way ? [...way.at] : [0, 0, 0]
  const speed = [0, 0]
  let said = ''
  // Along the way as far as it is there, and a little to either side.
  function walk(seconds: number, { yaw }: { yaw: number }, [f, r]: [number, number]) {
    const ease = 1 - Math.exp(-seconds / 0.09)
    const a = yaw * rad
    speed[0] += (Math.sin(a) * f + Math.cos(a) * r - speed[0]) * ease
    speed[1] += (Math.sin(a) * r - Math.cos(a) * f - speed[1]) * ease
    if (Math.hypot(...speed) < 0.01) return false
    const [first, last] = [known[0].at, known.at(-1)!.at]
    const long = Math.hypot(last[0] - first[0], last[2] - first[2])
    const [dx, dz] = [Math.sin(ahead * rad), -Math.cos(ahead * rad)]
    const on = speed[0] * dx + speed[1] * dz
    const most = Math.max(0, long + past - gone) / slow
    if (on > most) {
      speed[0] -= (on - most) * dx
      speed[1] -= (on - most) * dz
    }
    const [x, z] = [eye[0] + speed[0] * seconds - first[0], eye[2] + speed[1] * seconds - first[2]]
    const along = Math.max(-past, Math.min(long + past, x * dx + z * dz))
    gone = along
    const aside = Math.max(-beside, Math.min(beside, z * dx - x * dz))
    const next = [first[0] + along * dx - aside * dz, first[2] + along * dz + aside * dx]
    const wide =
      Math.hypot(next[0] - x - first[0], next[1] - z - first[2]) > 1e-4 ||
      (on > most && long + past - along < 0.3)
    const k = Math.min(known.length - 1, Math.max(0, Math.floor(along / apart)))
    const [one, two] = [known[k], known[Math.min(known.length - 1, k + 1)]]
    const part = Math.max(0, Math.min(1, along / apart - k))
    Object.assign(eye, [next[0], one.at[1] + (two.at[1] - one.at[1]) * part, next[1]])
    // The page hears where one is, and whether it was held back.
    const now = [...eye.map((v) => v.toFixed(3)), wide].join()
    if (now !== said) page.postMessage({ eye: [...eye], wide })
    said = now
    return true
  }
  const apart = way?.steps.length
    ? Math.hypot(way.steps[0].at[0] - way.at[0], way.steps[0].at[2] - way.at[2])
    : 1
  /** Which two places are asked, and how much the second counts. */
  function choose() {
    // The eye follows what it looks at, as in the scene.
    const turned = (((now!.yaw - ahead) / 360) % 1) + 1
    const opening = (opens: number[] | undefined) => {
      if (!opens) return 0
      const at = (turned % 1) * opens.length
      const [one, two] = [opens[Math.floor(at) % opens.length], opens[Math.ceil(at) % opens.length]]
      return Math.log(one) + (Math.log(two) - Math.log(one)) * (at % 1)
    }
    if (!known.length) {
      gl!.uniform2i(places, -1, -1)
      gl!.uniform1f(wider, Math.exp(opening(way?.opens)))
      return
    }
    const off = known.map(({ at }) => Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]))
    const order = [...off.keys()].sort((a, b) => off[a] - off[b])
    const [a, b = -1] = order
    // The colour of the first one and the distances of both.
    for (const [i, k] of [a, b].entries()) {
      if (k < 0) continue
      const { at, far, sight } = known[k]
      if (sight) bind(sight, 7 + i)
      bind(far, 9 + i)
      const from = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]
      // As the pictures lie, with the way ahead along -z.
      const t = ahead * rad
      gl!.uniform3f(
        i ? fromB : fromA,
        from[0] * Math.cos(t) + from[2] * Math.sin(t),
        from[1],
        from[2] * Math.cos(t) - from[0] * Math.sin(t),
      )
    }
    gl!.uniform2i(places, a, b)
    // Halfway between two places they change over by and by.
    const near = b < 0 ? 0 : 0.5 - (off[b] - off[a]) / (0.6 * apart)
    gl!.uniform1f(share, Math.max(0, near))
    const part = b < 0 ? 0 : off[a] / (off[a] + off[b])
    gl!.uniform1f(
      wider,
      Math.exp(opening(known[a].opens) * (1 - part) + (b < 0 ? 0 : opening(known[b].opens) * part)),
    )
  }
  const rad = Math.PI / 180
  // How long a picture takes, in milliseconds, and how many steps go to a dot of the distances.
  let pace = 16,
    steps = 0.9
  let last = 0,
    now: { yaw: number; pitch: number } | undefined
  const step = (time: number) => {
    requestAnimationFrame(step)
    if (!wanted) return
    const { width, height, fov } = wanted
    now ??= { ...wanted }
    const seconds = Math.min(0.1, (time - last) / 1000)
    // The scene is being prepared on the same card. Where that is too much, steps get longer. A page
    // that nobody looks at draws seldom, which tells nothing.
    if (time - last < 200) pace += (time - last - pace) / 30
    if (pace > 24) steps = 0.45
    // The page is busy and tells of a movement late and in leaps. This follows it evenly.
    // Beside the scene, which shows by now, it must not lag.
    const share = wanted.eye ? 1 : 1 - Math.exp(-Math.min(100, time - last) / 45)
    last = time
    const [dy, dp] = [wanted.yaw - now.yaw, wanted.pitch - now.pitch]
    const still = Math.abs(dy) + Math.abs(dp) < 0.002
    let walks = false
    if (wanted.eye) {
      walks = wanted.eye.some((v, i) => v !== eye[i])
      Object.assign(eye, wanted.eye)
    } else if (known.length) walks = walk(seconds, now, wanted.go)
    if (still && !walks && !news && canvas.width === width && canvas.height === height) return
    news = false
    now.yaw += still ? dy : dy * share
    now.pitch += still ? dp : dp * share
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    choose()
    gl.viewport(0, 0, width, height)
    gl.uniform1i(there, come)
    gl.uniform1f(fine, steps)
    gl.uniform2f(size, width, height)
    const high = Math.tan((fov / 2) * rad)
    gl.uniform2f(reach, (high * width) / height, high)
    gl.uniform2f(turn, (now.yaw - ahead) * rad, now.pitch * rad)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  requestAnimationFrame(step)
  await Promise.all([put(small, 6), ...[0, 1, 3].map((i) => put(faces[i], i))])
  // Behind the visitor's back there is time.
  requestAnimationFrame(() => requestAnimationFrame(() => page.postMessage('ready')))
  const first =
    way && take(way.far, true).then((far) => void known.push({ at: way.at, opens: way.opens, far }))
  first?.catch(() => {})
  // Whoever stands still sees none of the rest, and the fair itself needs the line.
  await stirred
  const rest = Promise.all([2, 5, 4].map((i) => put(faces[i], i)))
  rest.catch(() => {})
  await first
  // One after the other, so that the way gets longer at its end. All but the first only for those
  // who set out, as the fair itself is coming at the same time.
  for (const { at, opens, ...urls } of way?.steps ?? []) {
    while (known.length > 1 && gone < Math.max(0.2, (known.length - 3) * apart + 0.5))
      await new Promise((done) => setTimeout(done, 100))
    const [sight, far] = await Promise.all([take(urls.sight), take(urls.far, true)])
    known.push({ at, opens, sight, far })
  }
  await rest
}

let wanted: Exclude<Order, { canvas: unknown }> | undefined
let stir = () => {}
/** Settles once somebody begins to look about or to walk. */
const stirred = new Promise<void>((done) => (stir = done))
onmessage = ({ data }: MessageEvent<Order>) => {
  if ('canvas' in data)
    void show(data).catch((error: unknown) => {
      console.warn('No view all round', error)
      page.postMessage('failed')
    })
  else {
    const { yaw, pitch } = wanted ?? data
    if (data.go.some((v) => v) || Math.abs(data.yaw - yaw) + Math.abs(data.pitch - pitch) > 0.01) stir()
    wanted = data
  }
}
