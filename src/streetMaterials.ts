import * as T from 'three'

export async function streetMaterials() {
  const loader = new T.TextureLoader()
  async function image(name: string, color = true) {
    const map = await loader.loadAsync('./bridge/' + name + '.jpg')
    if (color) map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return map
  }
  async function scan(name: string, strength: number) {
    const [map, normalMap, arm] = await Promise.all([
      image(name + '-Diffuse'),
      image(name + '-nor_gl', false),
      image(name + '-arm', false),
    ])
    for (const t of [map, arm, normalMap]) t.wrapS = t.wrapT = T.RepeatWrapping
    const mat = new T.MeshStandardMaterial({
      map,
      normalMap,
      aoMap: arm,
      roughnessMap: arm,
      normalScale: new T.Vector2(strength, strength),
    })
    mat.aoMapIntensity = 1.1
    return mat
  }
  const [stucco, paving, setts, merchandise, salons, frieze, sky] = await Promise.all([
    scan('stucco', 0.76),
    scan('paving', 0.65),
    scan('setts', 0.83),
    image('merchandise'),
    image('salons'),
    image('frieze'),
    image('sky'),
  ])
  sky.wrapS = T.RepeatWrapping
  // UVs in metres across each casting, independent of the batch dimensions.
  stucco.color.setRGB(3.04, 3.18, 3.28)
  stucco.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
   #include <uv_vertex>
   vec3 local=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 n=abs(normal);
   vMapUv=(n.x>.8?local.zy:(n.y>.8?local.xz:local.xy))*.51+vec2(instanceMatrix[3].z,instanceMatrix[3].y)*.23;
   vNormalMapUv=vMapUv;vAoMapUv=vMapUv;vRoughnessMapUv=vMapUv;`,
    )
  }
  const secondaryGlass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.21,
    roughness: 0.095,
    metalness: 0.84,
    depthWrite: false,
  })
  const stone = new T.MeshStandardMaterial({ roughness: 0.62 })
  const gold = new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.29, envMapIntensity: 1.4 })
  const bronze = new T.MeshStandardMaterial({ metalness: 0.66, roughness: 0.28 })
  const light = new T.MeshBasicMaterial({ color: 0xffefc6 })
  const displays = [merchandise, salons].map((map) => {
    const mat = new T.MeshStandardMaterial({
      map,
      color: 0xb7afa3,
      emissiveMap: map,
      emissive: 0xffe3c9,
      emissiveIntensity: 0.53,
      roughness: 1,
    })
    // Soften the light at the edges of each recessed display in the 2 x 2 texture.
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
    #include <emissivemap_fragment>
    vec2 edge=abs(fract(vMapUv*2.)-.5);
    float vignette=1.-.71*smoothstep(.30,.5,max(edge.x,edge.y));
    diffuseColor.rgb*=vignette;
    totalEmissiveRadiance*=vignette;
   `,
      )
    }
    return mat
  })
  const relief = new T.MeshStandardMaterial({
    map: frieze,
    bumpMap: frieze,
    bumpScale: 0.024,
    roughness: 0.79,
  })
  relief.color.setRGB(1.1, 1.39, 1.78)
  const awning = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.95,
    normalMap: stucco.normalMap,
    normalScale: new T.Vector2(0.32, 0.32),
  })
  awning.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
   #include <uv_vertex>
   vNormalMapUv=uv*vec2(.28,2.5);
  `,
    )
  }
  const inscriptions = new T.MeshStandardMaterial({
    map: signs(),
    alphaTest: 0.2,
    roughness: 0.43,
    metalness: 0.18,
  })
  const pavement = new T.Color(1.85, 1.84, 1.84)
  paving.color.copy(pavement)
  setts.color.setRGB(0.87, 0.91, 0.95)
  setts.roughness = 0.47
  paving.roughness = 0.64
  return {
    stucco,
    paving,
    setts,
    displays,
    sky,
    relief,
    secondaryGlass,
    stone,
    gold,
    bronze,
    light,
    awning,
    inscriptions,
  }
}
export type Finishes = Awaited<ReturnType<typeof streetMaterials>>
const names = [
  'FLORINA',
  'LINA MOUTON',
  'ACROPOLE',
  'GIMEL',
  'PLEYEL',
  'TÉTARD',
  'BATIK',
  'DUMAS',
  'SIEGEL',
  'PIZA',
  'HERBST',
  'ALEXANDRE',
  'GIMEL',
  'TÉTARD',
  'BATIK',
  'SIEGEL',
]
function signs() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 2048
  const ctx = c.getContext('2d')!
  for (const [i, name] of names.entries()) {
    ctx.save()
    ctx.translate((i % 2) * 1024, Math.floor(i / 2) * 256)
    const bg = ctx.createLinearGradient(0, 0, 0, 256)
    bg.addColorStop(0, '#0d1010')
    bg.addColorStop(0.4, ['#193232', '#301918', '#272428', '#1c2532'][i % 4])
    bg.addColorStop(1, '#0b0e10')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 256)
    ctx.strokeStyle = '#be9859'
    ctx.lineWidth = 4
    ctx.strokeRect(13, 24, 998, 208)
    ctx.lineWidth = 2
    ctx.strokeRect(24, 34, 976, 188)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = i % 3 === 0 ? '600 120px Georgia' : '500 130px Futura, sans-serif'
    ctx.letterSpacing = '15px'
    ctx.shadowColor = '#000'
    ctx.shadowBlur = 5
    ctx.shadowOffsetY = 8
    const g = ctx.createLinearGradient(0, 45, 0, 205)
    g.addColorStop(0, '#ffe191')
    g.addColorStop(0.43, '#fffae3')
    g.addColorStop(0.55, '#cda063')
    g.addColorStop(1, '#ffe8af')
    ctx.fillStyle = g
    ctx.fillText(name, 519, 138, 849)
    if (name === 'PIZA') {
      ctx.clearRect(0, 0, 1024, 256)
      ctx.fillStyle = '#39221b'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      ctx.font = '500 197px Futura, sans-serif'
      ctx.letterSpacing = '58px'
      ctx.fillText(name, 534, 136, 853)
    }
    ctx.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// One planar reflection serves the whole run of coplanar panes on each side.
// The reflected camera sees the opposite row, never its own windows.
export function shopGlass(side: number) {
  const panes = new T.Box3(new T.Vector3(8.49 * side, 0, -62), new T.Vector3(8.49 * side, 5, 62))
  const target = new T.WebGLRenderTarget()
  target.texture.colorSpace = T.SRGBColorSpace
  const camera = new T.PerspectiveCamera()
  const projection = new T.Matrix4()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { reflection: { value: target.texture }, project: { value: projection } },
    vertexShader: `varying vec3 pos;void main(){
    pos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
    fragmentShader: `uniform sampler2D reflection;uniform mat4 project;varying vec3 pos;
  void main(){
   vec4 q=project*vec4(pos,1.);
   vec2 uv=q.xy/q.w*.5+.5;
   vec3 v=normalize(cameraPosition-pos);
   float f=pow(1.-abs(v.x),3.);
   uv+=.0014*vec2(sin(pos.z*8.+pos.y),sin(pos.y*4.+pos.z));
   vec3 r=texture2D(reflection,uv).rgb;
   float l=dot(r,vec3(.299,.587,.114));
   gl_FragColor=vec4(r*vec3(.75,.89,.95)+vec3(.013,.017,.018),min(.88,.12+.74*f+l*.36));
   #include <colorspace_fragment>
  }`,
  })
  function render(renderer: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera) {
    const { width, height } = renderer.domElement
    const scale = Math.min(2 / 3, 960 / Math.max(width, height))
    target.setSize(Math.ceil(width * scale), Math.ceil(height * scale))
    camera.copy(eye)
    camera.position.x = 2 * side * 8.49 - eye.position.x
    camera.rotation.y = -eye.rotation.y
    camera.layers.set(side > 0 ? 2 : 1)
    camera.layers.enable(0)
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
  }
  return { panes, material, render }
}
