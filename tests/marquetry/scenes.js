// Small scenes for tests/marquetry/webgpu.mjs, each with something else that WebGL
// and WebGPU do differently. None of them is of the fair.
import * as T from 'three'
import { smoothDepth } from '/src/marquetry/depth.ts'
import { depthPainter, depthReader, onlyDepth } from '/src/marquetry/depthPictures.ts'

const wide = 320,
  high = 200
const full = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }'

/** Draws every scene. `read` gives the picture on the canvas, the lowest row first. */
export async function drawAll(canvas, context, read, pack = async () => {}) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, wide / high, 0.1, 100)
  scene.background = new T.Color(0x88aacc)
  camera.position.set(3, 2.5, 5)
  camera.lookAt(0, 0.5, 0)
  const pictures = {}
  const show = async (name, what = scene, eye = camera) => {
    renderer.render(what, eye)
    pictures[name] = Array.from(await read(wide, high))
  }
  const add = (geometry, material) => {
    const mesh = new T.Mesh(geometry, material)
    scene.add(mesh)
    return mesh
  }
  await show('sky')

  const box = add(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xff8800 }))
  box.position.y = 0.5
  await show('flat')

  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 4096; i++)
    data.set([(i % 64) * 4, (i >> 6) * 4, (((i >> 3) ^ (i >> 9)) & 1) * 255, 255], 4 * i)
  const map = new T.DataTexture(data, 64, 64)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  box.material = new T.MeshBasicMaterial({ map })
  await show('picture with steps')

  // Numbers in lists lie closer in WGSL than in a block of WebGL, and so does what follows.
  box.material = new T.ShaderMaterial({
    uniforms: {
      four: { value: [0.1, 0.2, 0.3, 0.4] },
      after: { value: 0.35 },
      pairs: { value: [new T.Vector2(1, 0), new T.Vector2(0, 1), new T.Vector2(0.5, 0.25)] },
      whole: { value: [1, 2, 3] },
      turn: { value: new T.Matrix3().set(1, 0, 0, 0, 0.5, 0, 0, 0, 0.25) },
      lamps: {
        value: [
          { near: 0.1, far: 0.9 },
          { near: 0.3, far: 0.7 },
        ],
      },
      last: { value: new T.Color(0.2, 0.6, 0.4) },
    },
    vertexShader:
      'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;struct Lamp{float near;float far;};
      uniform float four[4];uniform float after;uniform vec2 pairs[3];uniform int whole[3];
      uniform mat3 turn;uniform Lamp lamps[2];uniform vec3 last;
      void main(){
        int i=int(at.x*3.99),k=int(at.y*4.99);
        vec3 c=k==0?vec3(four[i],after,0.):k==1?vec3(pairs[i%3],0.):k==2?vec3(float(whole[i%3])/3.):
          k==3?turn*vec3(1.):vec3(lamps[i%2].near,lamps[i%2].far,0.);
        gl_FragColor=vec4(mix(c,last,.2),1.);
      }`,
  })
  await show('lists of numbers')

  const floor = add(
    new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xcccccc }),
  )
  box.material = new T.MeshStandardMaterial({ map })
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.position.set(2, 4, 1)
  scene.add(sun, new T.AmbientLight(0xffffff, 0.4))
  await show('light')

  renderer.shadowMap.enabled = sun.castShadow = box.castShadow = floor.receiveShadow = true
  floor.material.needsUpdate = box.material.needsUpdate = true
  await show('shadow')

  const cones = new T.InstancedMesh(new T.ConeGeometry(0.2, 0.6, 12), new T.MeshStandardMaterial(), 9)
  for (let i = 0; i < 9; i++) {
    cones.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation((i % 3) * 1.2 - 1.2, 0.3, Math.floor(i / 3) * 1.2 - 2.4),
    )
    cones.setColorAt(i, new T.Color().setHSL(i / 9, 1, 0.5))
  }
  scene.add(cones)
  await show('copies')

  // Near leaves of the fair share one number, which three.js tells by its divisor.
  const alike = new T.InstancedMesh(
    new T.ConeGeometry(0.2, 0.6, 12),
    new T.ShaderMaterial({
      vertexShader:
        'attribute float tall; varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position*vec3(1.,tall,1.),1.); }',
      fragmentShader: 'varying vec3 n; void main(){ gl_FragColor=vec4(.5+.5*n,1.); }',
    }),
    9,
  )
  alike.instanceMatrix = cones.instanceMatrix
  alike.geometry.setAttribute('tall', new T.InstancedBufferAttribute(new Float32Array([2]), 1, false, 9))
  cones.visible = false
  scene.add(alike)
  await show('one number for all copies')
  scene.remove(alike)
  cones.visible = true

  const target = new T.WebGLRenderTarget(wide, high, { samples: 4, type: T.HalfFloatType })
  const sheet = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { t: { value: target.texture } },
      vertexShader: full,
      fragmentShader:
        'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,1.); }',
    }),
  )
  const flat = new T.Scene().add(sheet)
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  await show('soft edges', flat)

  // One picture shared by several: each clears its own strip, and the rest stays.
  const strips = new T.WebGLRenderTarget(wide, high, { type: T.HalfFloatType, depthBuffer: false })
  strips.scissorTest = true
  const wipe = (y, tall, color) => {
    strips.scissor.set(0, y, wide, tall)
    renderer.setRenderTarget(strips)
    renderer.getContext().clearBufferfv(renderer.getContext().COLOR, 0, color)
  }
  wipe(0, high, [0.1, 0.2, 0.6, 1])
  wipe(0, high / 4, [0.7, 0.2, 0.1, 60000])
  wipe(high / 2, high / 4, [0.1, 0.6, 0.2, 1])
  renderer.setRenderTarget(null)
  sheet.material.uniforms.t.value = strips.texture
  await show('strips of one picture', flat)
  sheet.material.uniforms.t.value = target.texture

  const room = new T.Scene()
  room.background = new T.Color(0x406080)
  room.add(
    new T.Mesh(new T.SphereGeometry(5), new T.MeshBasicMaterial({ side: T.BackSide, color: 0xffcc88 })),
  )
  scene.environment = new T.PMREMGenerator(renderer).fromScene(room).texture
  box.material = new T.MeshStandardMaterial({ metalness: 1, roughness: 0.2 })
  await show('reflection')

  // Whole numbers as fractions, and points that don't lie on four bytes.
  const knot = new T.TorusKnotGeometry(0.5, 0.15, 60, 10),
    { position, normal } = knot.attributes
  const places = new Int16Array(position.count * 4)
  for (let i = 0; i < position.count; i++)
    for (let k = 0; k < 3; k++) places[4 * i + k] = position.array[3 * i + k] * 1000
  knot.setAttribute('position', new T.BufferAttribute(places, 4))
  knot.setAttribute(
    'normal',
    new T.BufferAttribute(
      Int8Array.from(normal.array, (v) => 127 * v),
      3,
      true,
    ),
  )
  const packed = add(knot, new T.MeshStandardMaterial({ color: 0x44aa66 }))
  packed.scale.setScalar(0.001)
  packed.position.set(1.5, 1, 0)
  packed.frustumCulled = false
  await show('packed points')

  const batch = new T.BatchedMesh(3, 2000, 6000, new T.MeshStandardMaterial())
  const forms = [new T.SphereGeometry(0.2), new T.BoxGeometry(0.3, 0.3, 0.3)].map((g) =>
    batch.addGeometry(g),
  )
  for (let i = 0; i < 3; i++) {
    const at = batch.addInstance(forms[i % 2])
    batch.setMatrixAt(at, new T.Matrix4().makeTranslation(-1.5, 0.5 + i * 0.5, 1))
    batch.setColorAt(at, new T.Color().setHSL(i / 3, 1, 0.5))
  }
  scene.add(batch)
  await show('a list of draws')

  // A shadow map as numbers: a square of it read, and written elsewhere in another one.
  const holds = () => {
    const depthTexture = new T.DepthTexture(64, 64, T.UnsignedShortType)
    depthTexture.compareFunction = T.LessEqualCompare
    return new T.WebGLRenderTarget(64, 64, { format: T.RedFormat, depthTexture })
  }
  const [one, two] = [holds(), holds()]
  onlyDepth(renderer, two)
  onlyDepth(renderer, one)
  renderer.setRenderTarget(one)
  renderer.render(scene, camera)
  renderer.setRenderTarget(two)
  renderer.clear()
  renderer.setRenderTarget(null)
  const readDepths = depthReader(renderer, 32)
  const depths = await readDepths(one, { x: 16, y: 24 })
  if (new Set(depths).size < 50) throw Error('The depths are all alike')
  depthPainter()(renderer, two, { x: 32, y: 8, size: 32 }, depths)
  const again = await readDepths(two, { x: 32, y: 8 })
  const wrong = again.filter((v, i) => v !== depths[i]).length
  if (wrong) throw Error(`${wrong} depths came back as others`)
  const beside = await readDepths(two, { x: 0, y: 8 })
  if (beside.some((v) => v !== 65535)) throw Error('It wrote beside its square')
  // A rough picture is enlarged on the card, to the very numbers that the page makes of it. In front of a
  // slope there stand a wall and leaves.
  const rough = Uint16Array.from({ length: 64 }, (_, i) => {
    const x = i % 8,
      y = i >> 3
    if (x > 5) return 65535 - (y % 2)
    return y > 5 ? (x * 7919 + y * 9973) % 65536 : 30000 + 7 * x + 13 * y
  })
  depthPainter(true)(renderer, two, { x: 32, y: 8, size: 32 }, rough)
  const enlarged = await readDepths(two, { x: 32, y: 8 }),
    meant = smoothDepth(rough, 8)
  const off = enlarged.filter((v, i) => v !== meant[i]).length
  if (off) throw Error(`${off} depths of a rough picture came out as others`)

  // Three layers, below one another in one picture.
  const paper = document.createElement('canvas')
  paper.width = 32
  paper.height = 96
  const pen = paper.getContext('2d')
  ;['#f00', '#0f0', '#00f'].forEach((colour, i) => {
    pen.fillStyle = colour
    pen.fillRect(0, 32 * i, 32, 32)
    pen.fillStyle = '#fff'
    pen.fillRect(4, 32 * i + 4, 8 + 4 * i, 6)
  })
  const layers = new T.DataArrayTexture(await createImageBitmap(paper), 32, 32, 3)
  layers.generateMipmaps = true
  layers.minFilter = T.LinearMipmapLinearFilter
  layers.magFilter = T.LinearFilter
  layers.colorSpace = T.SRGBColorSpace
  layers.needsUpdate = true
  sheet.material = new T.ShaderMaterial({
    uniforms: { t: { value: layers } },
    vertexShader: full,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray t; varying vec2 v;
      void main(){ vec2 u=v*3.; gl_FragColor=vec4(textureGrad(t,vec3(u*3.,floor(u.x)),dFdx(u*3.),dFdy(u*3.)).rgb,1.); }`,
  })
  await show('layers', flat)

  sheet.material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(paper) })
  await show('canvas', flat, new T.OrthographicCamera(-1, 1, 1, -1, -1, 1))

  // Attributes that the shape does not have: white, and nought but for the last.
  sheet.material = new T.ShaderMaterial({
    vertexColors: true,
    vertexShader: `attribute vec4 other; varying vec4 a; varying vec2 v;
      void main(){ v=uv; a=vec4(color,1.)*.5+other*.25; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:
      'varying vec4 a; varying vec2 v; void main(){ gl_FragColor=vec4(v.x<.5?a.rgb:a.aaa,1.); }',
  })
  await show('attributes left out', flat)

  // Steep views of a fine pattern, the way roads and walls are seen.
  const road = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), undefined)
  const steep = map.clone()
  steep.wrapS = T.RepeatWrapping
  steep.wrapT = T.MirroredRepeatWrapping
  steep.repeat.set(40, 40)
  steep.anisotropy = 8
  steep.needsUpdate = true
  road.material = new T.MeshBasicMaterial({ map: steep })
  await show('steep', new T.Scene().add(road))

  // Pictures that the card packs in blocks, one that is changed afterwards, and one that is
  // too wild for it.
  const soft = document.createElement('canvas')
  soft.width = 512
  soft.height = 256
  const wash = soft.getContext('2d')
  const sweep = wash.createLinearGradient(0, 0, 512, 256)
  for (let i = 0; i < 9; i++) sweep.addColorStop(i / 8, `hsl(${i * 47} 50% ${30 + i * 5}%)`)
  wash.fillStyle = sweep
  wash.fillRect(0, 0, 512, 256)
  const painted = new T.CanvasTexture(soft)
  painted.colorSpace = T.SRGBColorSpace
  const wild = new Uint8Array(256 * 256 * 4).map((_, i) => ((i * 7919) ^ (i >> 5)) * 31)
  const noise = new T.DataTexture(wild, 256, 256)
  const sheets = new Uint8Array(128 * 128 * 4 * 3)
  for (let i = 0; i < 128 * 128 * 3; i++)
    sheets.set([i % 128, (i >> 7) & 127, (i >> 14) * 100, 255 - (i % 128)], 4 * i)
  const stack = new T.DataArrayTexture(sheets, 128, 128, 3)
  for (const map of [noise, stack]) {
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
  }
  const plate = (material, x) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(1.9, 2), material)
    mesh.position.x = x
    return mesh
  }
  const plates = new T.Scene().add(
    plate(new T.MeshBasicMaterial({ map: painted }), -2),
    plate(new T.MeshBasicMaterial({ map: noise }), 0),
    plate(
      new T.ShaderMaterial({
        uniforms: { t: { value: stack } },
        vertexShader:
          'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'precision highp sampler2DArray; uniform sampler2DArray t; varying vec2 v; void main(){ vec4 c=texture(t,vec3(v,floor(v.x*2.99))); gl_FragColor=vec4(c.rgb*c.a,1.); }',
      }),
      2,
    ),
  )
  const straight = new T.PerspectiveCamera(30, wide / high, 0.1, 100)
  straight.position.z = 7
  await show('pictures to pack', plates, straight)
  await pack(2)
  await show('packed pictures', plates, straight)
  wash.fillStyle = '#208040'
  wash.fillRect(100, 60, 200, 90)
  painted.needsUpdate = true
  await show('a packed picture that changes', plates, straight)
  await pack(1)
  await show('and is packed again', plates, straight)

  // A picture file, seen smaller than it is.
  const leafs = document.createElement('canvas')
  leafs.width = 1024
  leafs.height = 1536
  const brush = leafs.getContext('2d')
  for (let i = 0; i < 6000; i++) {
    brush.fillStyle = `hsl(${(i * 47) % 360} 60% ${(i * 31) % 100}%)`
    brush.fillRect((i * 397) % 1024, (i * 613) % 1536, 3 + (i % 23), 3 + (i % 17))
  }
  const file = await new T.TextureLoader().loadAsync(leafs.toDataURL())
  file.colorSpace = T.SRGBColorSpace
  file.anisotropy = 8
  const wall = new T.Mesh(new T.PlaneGeometry(4, 6), new T.MeshBasicMaterial({ map: file }))
  wall.rotation.y = 0.6
  await show('picture file', new T.Scene().add(wall))
  wall.material = new T.ShaderMaterial({
    uniforms: { t: { value: file } },
    vertexShader:
      'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'uniform sampler2D t; varying vec2 v; void main(){ vec2 a=dFdx(v),b=dFdy(v); gl_FragColor=vec4(textureGrad(t,v,a,b).rgb,1.); }',
  })
  await show('picture file by slopes', new T.Scene().add(wall))

  // Relief from the slope of what a picture says, in a branch.
  wall.material = new T.ShaderMaterial({
    uniforms: { t: { value: file } },
    vertexShader:
      'varying vec2 v; varying vec3 e; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(position,1.); e=p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform sampler2D t; varying vec2 v; varying vec3 e;
      void main(){
        float raise=0.;
        if(v.x<.7){
          vec2 q=v,a=dFdx(q),b=dFdy(q);
          if(v.y>.5){ q=fract(v*2.); a*=2.; b*=2.; }
          raise=dot(textureGrad(t,q,a,b).rgb,vec3(.3,.6,.1));
        }
        vec3 px=dFdx(e),py=dFdy(e),facing=normalize(cross(px,py));
        if(raise>0.){
          vec3 rx=cross(py,facing),ry=cross(facing,px); float det=dot(px,rx);
          facing=normalize(abs(det)*facing-sign(det)*(dFdx(raise)*rx+dFdy(raise)*ry)*.02);
        }
        gl_FragColor=vec4(facing*.5+.5,1.);
      }`,
  })
  await show('relief', new T.Scene().add(wall))

  // Leaves whose edges fade into a picture that keeps no opacity.
  const bright = new T.WebGLRenderTarget(wide, high, {
    samples: 4,
    type: T.UnsignedInt101111Type,
    format: T.RGBFormat,
  })
  bright.texture.internalFormat = 'R11F_G11F_B10F'
  const leaf = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      alphaToCoverage: true,
      vertexShader: full,
      fragmentShader: 'varying vec2 v; void main(){ gl_FragColor=vec4(v.y,1.,0.,v.x); }',
    }),
  )
  const leaves = new T.Scene().add(leaf)
  leaves.background = new T.Color(0x406080)
  renderer.setRenderTarget(bright)
  renderer.render(leaves, camera)
  renderer.setRenderTarget(null)
  sheet.material = new T.MeshBasicMaterial({ map: bright.texture })
  await show('fading edges', flat, new T.OrthographicCamera(-1, 1, 1, -1, -1, 1))

  // More attributes than there may be buffers. Each of the ten gives a tenth of the light.
  const rich = new T.PlaneGeometry(2, 2, 9, 1),
    ten = Array.from({ length: 10 }, (_, i) => i)
  for (const i of ten)
    rich.setAttribute(
      'a' + i,
      i % 2
        ? new T.BufferAttribute(
            Uint8Array.from({ length: 60 }, (_, k) => (Math.floor(k / 3) % 10 >= i ? 255 : 0)),
            3,
            true,
          )
        : new T.BufferAttribute(
            Float32Array.from({ length: 20 }, (_, k) => +(k % 10 >= i)),
            1,
          ),
    )
  const many = new T.Mesh(
    rich,
    new T.ShaderMaterial({
      vertexShader: `${ten.map((i) => `attribute ${i % 2 ? 'vec3' : 'float'} a${i};`).join('')} varying float v;
        void main(){ v=(${ten.map((i) => `a${i}` + (i % 2 ? '.x' : '')).join('+')})*.1; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: 'varying float v; void main(){ gl_FragColor=vec4(v,v*v,0.,1.); }',
    }),
  )
  await show('many attributes', new T.Scene().add(many))

  // Triangles smaller than a dot, whose looks may only be asked for inside them.
  const crumb = new T.PlaneGeometry(1.8, 1.8, 90, 90).toNonIndexed()
  crumb.setAttribute(
    'side',
    new T.BufferAttribute(
      new Float32Array(crumb.attributes.position.count).map((_, i) => (i % 3) / 2),
      1,
    ),
  )
  const webgl = context instanceof WebGL2RenderingContext
  await show(
    'tiny triangles',
    new T.Scene().add(
      new T.Mesh(
        crumb,
        new T.ShaderMaterial({
          vertexShader: `attribute float side; ${webgl ? 'centroid ' : ''}varying float v;
            void main(){ v=side; gl_Position=vec4(position.xy*vec2(1.,.93),0.,1.); }`,
          fragmentShader: `${webgl ? 'centroid ' : '\n#pragma centroid\n'}varying float v;
            void main(){ gl_FragColor=v<0. || v>1. ? vec4(1.,0.,0.,1.) : vec4(0.,v,1.,1.); }`,
        }),
      ),
    ),
  )

  // Whether something shows is asked while the pictures it needs are only just loaded and
  // made smaller, so the pass ends with the question open. The answers are drawn as colours.
  const wares = (far, colour) => {
    const map = new T.DataTexture(
      new Uint8Array(4 * 64 * 64).map((_, i) => [colour, 90, 40, 255][i % 4]),
      64,
      64,
    )
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = map.needsUpdate = true
    const mesh = new T.Mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ map }))
    mesh.position.z = far
    return mesh
  }
  const front = new T.Mesh(new T.PlaneGeometry(1, 2), new T.MeshBasicMaterial({ color: 0x336699 }))
  front.renderOrder = -1
  const shows = wares(0.2, 250),
    hides = wares(-0.2, 60)
  const above = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1)
  const asked = [shows, hides].map((mesh) => {
    const question = context.createQuery()
    mesh.onBeforeRender = () => context.beginQuery(context.ANY_SAMPLES_PASSED_CONSERVATIVE, question)
    mesh.onAfterRender = () => {
      // Something else of the same question, after its pass has ended once more.
      renderer.initTexture(wares(0, 9).material.map)
      context.endQuery(context.ANY_SAMPLES_PASSED_CONSERVATIVE)
    }
    return question
  })
  const stall = new T.Scene().add(front, shows, hides)
  await show('questions', stall, above)
  shows.onBeforeRender = hides.onBeforeRender = shows.onAfterRender = hides.onAfterRender = () => {}
  for (
    let i = 0;
    i < 100 && !asked.every((q) => context.getQueryParameter(q, context.QUERY_RESULT_AVAILABLE));
    i++
  ) {
    context.flush()
    await new Promise((done) => setTimeout(done, 20))
  }
  const [yes, no] = asked.map((q) => +!!context.getQueryParameter(q, context.QUERY_RESULT))
  sheet.material = new T.MeshBasicMaterial({ color: new T.Color(yes, no, 1) })
  await show('answers', flat, above)
  if (!yes || no) console.error(`Answers were ${yes} and ${no}`)

  // Things 1 cm apart, 200 m away, for an eye that also sees what is at 10 cm. WebGL can
  // only tell them apart if nothing is near, so there the eye begins at 100 m.
  const distant = new T.Scene(),
    eye = new T.PerspectiveCamera(2, wide / high, window.renderProbe ? 0.1 : 100, 20000)
  distant.background = new T.Color(0x88aacc)
  const facade = new T.Group()
  facade.position.z = -200
  facade.rotation.set(0.1, 0.4, 0)
  distant.add(facade)
  const layer = (x, y, z, w, h, color, more) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h, 7, 5), new T.MeshBasicMaterial({ color, ...more }))
    mesh.position.set(x, y, z)
    facade.add(mesh)
    return mesh
  }
  layer(0, 0, 0, 9, 6, 0xccbbaa)
  layer(-2, 0, 0.01, 2, 3, 0x223344)
  layer(-2, 0, 0.02, 0.2, 3, 0xffcc44)
  layer(0.5, 0, -0.01, 2, 3, 0xff0000)
  // Brought nearer by its own shader, and by the usual way.
  layer(2.5, 1, -0.01, 1.5, 1.5, 0x227755).material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z+=projectionMatrix[3][2]*.002;',
    )
  }
  layer(2.5, -1.2, 0, 1.5, 1.2, 0x774422, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  })
  await show('far away', distant, eye)
  // The same into a picture with four samples, whose depth is read afterwards.
  const deep = new T.WebGLRenderTarget(wide, high, {
    samples: 4,
    depthTexture: new T.DepthTexture(wide, high, T.UnsignedIntType),
  })
  const [near, far] = [camera.near, camera.far]
  camera.near = 2
  camera.far = 12
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(deep)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  sheet.material = new T.MeshBasicMaterial({ map: deep.depthTexture })
  await show('depth of four samples', flat, above)
  Object.assign(camera, { near, far })
  camera.updateProjectionMatrix()
  // Four samples picture after picture: from the second on their mean is made as the pass ends. In
  // the second scene a wall shows the picture before, which is that very mean.
  for (const name of ['four samples in motion', 'four samples that show the last ones']) {
    const target = new T.WebGLRenderTarget(wide, high, { samples: 4 })
    const wall = new T.Mesh(
      new T.PlaneGeometry(3, 2),
      new T.MeshBasicMaterial({ map: target.texture, side: T.DoubleSide }),
    )
    wall.position.set(0, 2.5, 0.5)
    for (let i = 0; i < 5; i++) {
      if (i === 2 && name.endsWith('ones')) scene.add(wall)
      eye.position.x += 0.15
      eye.updateMatrixWorld()
      renderer.setRenderTarget(target)
      renderer.render(scene, eye)
      renderer.setRenderTarget(null)
    }
    scene.remove(wall)
    sheet.material = new T.MeshBasicMaterial({ map: target.texture })
    await show(name, flat, above)
  }
  return pictures
}
