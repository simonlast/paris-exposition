// Draws the view all round from one spot out of six pictures, on a canvas of its own. It runs
// beside the page, so that one can look about smoothly while the page builds the fair.
export type Order =
  | { canvas: OffscreenCanvas; faces: string[]; small: string; yaw: number }
  | { yaw: number; pitch: number; fov: number; width: number; height: number }

const page = self as unknown as { postMessage(what: 'ready' | 'failed'): void }

const corner = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`
// Ahead, right, behind, left, up and down, each a right angle wide. What has not come yet is
// shown from the small picture, which has all six side by side.
const dot = `#version 300 es
precision highp float;
uniform sampler2D faces[6];
uniform sampler2D small;
uniform int there;
uniform vec2 size,reach,turn;
out vec4 colour;
vec4 face(int i,vec2 p){
  vec2 at=vec2(.5+.5*p.x,.5-.5*p.y);
  if((there>>i&1)==0){
    vec2 half_=.5/vec2(textureSize(small,0));
    at=clamp(at,half_.y,1.-half_.y);
    return texture(small,vec2((at.x+float(i))/6.,at.y));
  }
  if(i==0) return texture(faces[0],at);
  if(i==1) return texture(faces[1],at);
  if(i==2) return texture(faces[2],at);
  if(i==3) return texture(faces[3],at);
  if(i==4) return texture(faces[4],at);
  return texture(faces[5],at);
}
void main(){
  vec3 d=vec3((gl_FragCoord.xy/size*2.-1.)*reach,-1.);
  vec2 a=vec2(cos(turn.x),sin(turn.x)),b=vec2(cos(turn.y),sin(turn.y));
  d=vec3(d.x,d.y*b.x-d.z*b.y,d.y*b.y+d.z*b.x);
  d=vec3(d.x*a.x-d.z*a.y,d.y,d.x*a.y+d.z*a.x);
  vec3 m=abs(d);
  if(m.y>max(m.x,m.z)) colour=d.y>0. ? face(4,vec2(d.x,d.z)/m.y) : face(5,vec2(d.x,-d.z)/m.y);
  else if(m.z>m.x) colour=d.z<0. ? face(0,vec2(d.x,d.y)/m.z) : face(2,vec2(-d.x,d.y)/m.z);
  else colour=d.x>0. ? face(1,vec2(d.z,d.y)/m.x) : face(3,vec2(-d.z,d.y)/m.x);
  colour.a=1.;
}`

async function show({ canvas, faces, small, yaw: ahead }: Extract<Order, { canvas: unknown }>) {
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
  const [there, size, reach, turn] = ['there', 'size', 'reach', 'turn'].map(at)
  gl.uniform1iv(at('faces'), [0, 1, 2, 3, 4, 5])
  gl.uniform1i(at('small'), 6)
  let come = 0,
    news = false
  const put = async (url: string, unit: number) => {
    const response = await fetch(url)
    if (!response.ok) throw Error('Cannot load ' + url)
    const picture = await createImageBitmap(await response.blob(), {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value)
    picture.close()
    if (unit < 6) come |= 1 << unit
    news = true
  }
  const rad = Math.PI / 180
  let last = 0,
    now: { yaw: number; pitch: number } | undefined
  const step = (time: number) => {
    requestAnimationFrame(step)
    if (!wanted) return
    const { width, height, fov } = wanted
    now ??= { ...wanted }
    // The page is busy and tells of a movement late and in leaps. This follows it evenly.
    const share = 1 - Math.exp(-Math.min(100, time - last) / 45)
    last = time
    const [dy, dp] = [wanted.yaw - now.yaw, wanted.pitch - now.pitch]
    const still = Math.abs(dy) + Math.abs(dp) < 0.002
    if (still && !news && canvas.width === width && canvas.height === height) return
    news = false
    now.yaw += still ? dy : dy * share
    now.pitch += still ? dp : dp * share
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.uniform1i(there, come)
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
  await Promise.all([2, 5, 4].map((i) => put(faces[i], i)))
}

let wanted: Exclude<Order, { canvas: unknown }> | undefined
onmessage = ({ data }: MessageEvent<Order>) => {
  if ('canvas' in data)
    void show(data).catch((error: unknown) => {
      console.warn('No view all round', error)
      page.postMessage('failed')
    })
  else wanted = data
}
