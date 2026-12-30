export type Box = { x: number; y: number; w: number; h: number }

/** Up and to the left, the way the lower right corner is turned. */
const along = [-0.82, -0.572] as const
/** How far a point of the window lies from the turned corner, in the direction it is turned. */
export const depth = (card: Box, x: number, y: number) =>
  (x - card.x - card.w) * along[0] + (y - card.y - card.h) * along[1]
/** That of the opposite corner. */
export const reach = (card: Box) => -card.w * along[0] - card.h * along[1]

const vertex = `attribute vec2 at;void main(){gl_Position=vec4(at,0.,1.);}`
// The sheet lies flat beyond `line`. There it leaves the table, goes round a cylinder and comes back
// upside down above itself, so that a point of the window has up to three layers of paper.
const fragment = `precision highp float;
uniform vec2 size,low,high,along;uniform vec4 photo;uniform vec4 crops;uniform float dots,line,round,push,fresh;uniform sampler2D image,before;
// Uncoated card, the --card of the page. Its light depends on the bend alone: matte paper has no highlight.
// A little lighter than that, as the grain only darkens.
const vec3 paper=vec3(.972,.952,.904);
float speck(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
vec3 card(vec2 p){float g=.6*speck(p*1.4)+.4*speck(p*.6+7.);return paper*(1.-vec3(.10,.105,.115)*g);}
// How much soft light from above a sheet gets that leans by an angle with this cosine.
float lit(float leans){return .8+.2*leans;}
float on(vec2 p){vec2 d=min(p-low,high-p);return clamp(min(d.x,d.y)*dots+.5,0.,1.);}
vec3 front(vec2 p){
 vec2 at=(p-photo.xy)/photo.zw,e=min(p-photo.xy,photo.xy+photo.zw-p);
 at=clamp(at,0.,1.)-.5;
 vec3 seen=mix(texture2D(before,at*crops.zw+.5).rgb,texture2D(image,at*crops.xy+.5).rgb,fresh);
 return mix(card(p),seen,clamp(min(e.x,e.y)*dots+.5,0.,1.));
}
void over(inout vec4 c,vec3 colour,float a){c=vec4(colour*a+c.rgb*(1.-a),a+c.a*(1.-a));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/dots-along*push;
 float s=dot(p-high,along),off=line-s,half_=3.14159265*round;
 vec4 c=vec4(0.);
 // The shade of the turned part on what is under it, softer the further away.
 vec2 fold=p+along*(2.*off-half_);
 vec2 out_=max(max(low-fold,fold-high),0.);
 float spread=round*2.2+1.;
 float shade=.3*exp(-dot(out_,out_)/(spread*spread*.5));
 if(off<0.){
  float a=on(p);
  over(c,front(p)*(1.-shade*smoothstep(0.,round*.6,2.*round-off)),a);
  c.a=max(c.a,shade*.5*(1.-a));
 }else{
  // On the scene behind lies the shade of the cylinder.
  float near=exp(-max(off-round,0.)/(round*1.1+.5));
  vec2 foot=p+along*off;
  vec2 side=max(max(low-foot,foot-high),0.);
  c.a=max(.5*near*smoothstep(0.,round,off)*exp(-dot(side,side)/(spread*spread*.5)),shade*.5*(1.-on(p))*(1.-smoothstep(0.,round,off)));
 }
 if(off>=0.&&off<round){
  float t=asin(off/round);
  vec2 q=p+along*(off-round*t);
  over(c,front(q)*lit(cos(t))*(1.-shade*(1.-smoothstep(0.,round,off))),on(q));
 }
 if(off<round){
  float t=off>0.?3.14159265-asin(off/round):3.14159265;
  vec2 q=off>0.?p+along*(off-round*t):fold;
  over(c,card(q)*lit(-cos(t)),on(q));
 }
 gl_FragColor=c;
}`

/** Draws a card whose lower right corner is turned up, over the whole window. Undefined without WebGL. */
export function curl(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false })
  if (!gl) return
  const program = gl.createProgram()
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('The postcard does not curl', gl.getProgramInfoLog(program))
    return
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const u = (name: string) => gl.getUniformLocation(program, name)
  const place = Object.fromEntries(
    [
      'size',
      'low',
      'high',
      'along',
      'photo',
      'dots',
      'line',
      'round',
      'push',
      'fresh',
      'crops',
      'before',
    ].map((n) => [n, u(n)]),
  )
  // The picture that lies there, and the smaller one it came after.
  const [image, before] = [gl.createTexture(), gl.createTexture()]
  for (const texture of [image, before]) {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [name, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value)
  }
  gl.uniform1i(place.before, 1)
  const lay = (unit: number, texture: WebGLTexture, picture: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
  }
  /** The share of a picture that fills a frame of this shape, as object-fit: cover shows it. */
  const cover = (picture: HTMLImageElement, aspect: number) => {
    const wide = picture.naturalWidth / picture.naturalHeight / aspect
    return [Math.min(1, 1 / wide), Math.min(1, wide)] as const
  }
  gl.uniform2f(place.along, ...along)
  let held: HTMLImageElement | undefined,
    last: HTMLImageElement | undefined,
    since = 0
  return {
    /**
     * `turned` is the share of the card that is off the table, `push` how far all of it has slid away.
     * A second picture fades in over the first. True while it does.
     */
    draw(picture: HTMLImageElement, card: Box, border: number, turned: number, push = 0) {
      if (held !== picture) {
        last = held ?? picture
        since = held ? performance.now() : -Infinity
        held = picture
        lay(1, before, last)
        lay(0, image, picture)
      }
      const fresh = Math.min(1, (performance.now() - since) / 220)
      const dots = Math.min(devicePixelRatio, 2)
      const w = Math.round(innerWidth * dots),
        h = Math.round(innerHeight * dots)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      const line = turned * reach(card)
      gl.uniform2f(place.size, w, h)
      gl.uniform2f(place.low, card.x, card.y)
      gl.uniform2f(place.high, card.x + card.w, card.y + card.h)
      gl.uniform4f(
        place.photo,
        card.x + border,
        card.y + border,
        card.w - 2 * border,
        card.h - 2 * border,
      )
      const aspect = (card.w - 2 * border) / (card.h - 2 * border)
      gl.uniform4f(place.crops, ...cover(picture, aspect), ...cover(last!, aspect))
      gl.uniform1f(place.fresh, fresh)
      gl.uniform1f(place.dots, dots)
      gl.uniform1f(place.line, line)
      gl.uniform1f(place.round, Math.max(0.5, Math.min(Math.min(card.w, card.h) * 0.075, line * 0.3)))
      gl.uniform1f(place.push, push)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return fresh < 1
    },
    clear() {
      held = undefined
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
