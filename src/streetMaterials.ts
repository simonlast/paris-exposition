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
  const [stucco, paving, sky, painted] = await Promise.all([
    scan('stucco', 0.24),
    scan('paving', 0.34),
    image('sky'),
    loader.loadAsync('./photos/A47195.jpg'),
  ])
  painted.colorSpace = T.SRGBColorSpace
  painted.anisotropy = 8
  sky.wrapS = T.RepeatWrapping
  // UVs in metres across each casting, independent of the batch dimensions.
  stucco.color.setRGB(0.89, 0.91, 0.93)
  stucco.aoMapIntensity = 0.32
  stucco.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
   #include <uv_vertex>
   vec3 local=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 n=abs(normal);
   vMapUv=(n.x>.8?local.zy:(n.y>.8?local.xz:local.xy))*1.38+vec2(instanceMatrix[3].z,instanceMatrix[3].y)*.23;
   vNormalMapUv=vMapUv;vAoMapUv=vMapUv;vRoughnessMapUv=vMapUv;`,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
     float lime=texture2D(map,vMapUv).g;
     float grain=texture2D(map,vMapUv*3.87).g;
     diffuseColor.rgb*=clamp(.59+.35*lime+.27*grain,.56,.94);
    `,
    )
  }
  const relief = stucco.clone()
  relief.onBeforeCompile = stucco.onBeforeCompile
  relief.vertexColors = true
  relief.shadowSide = T.DoubleSide
  const paintedGlass = new T.MeshStandardMaterial({
    map: painted,
    roughness: 0.35,
    emissiveMap: painted,
    emissive: 0xffddaf,
    emissiveIntensity: 0.21,
  })
  const silk = new T.MeshStandardMaterial({ roughness: 0.71, side: T.DoubleSide })
  const ceramic = new T.MeshStandardMaterial({ roughness: 0.19, metalness: 0.18, envMapIntensity: 1.6 })
  const opal = new T.MeshStandardMaterial({
    color: 0xfff9e5,
    emissive: 0xffd897,
    emissiveIntensity: 0.19,
    roughness: 0.48,
  })
  const secondaryGlass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.105,
    roughness: 0.095,
    metalness: 0.84,
    depthWrite: false,
  })
  const stone = new T.MeshStandardMaterial({ roughness: 0.62 })
  const gold = new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.29, envMapIntensity: 1.4 })
  const bronze = new T.MeshStandardMaterial({ metalness: 0.66, roughness: 0.28 })
  const light = new T.MeshBasicMaterial({ color: 0xffefc6 })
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
  const pavement = new T.Color(2.3, 2.42, 2.48)
  paving.color.copy(pavement)
  paving.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
     vec3 slab=texture2D(map,vMapUv).rgb;
     diffuseColor.rgb*=vec3(.114+.53*slab.g);
    `,
    )
  }
  // The street in A47154 reads as a continuous granular surface.
  const street = stucco.clone()
  street.color.setRGB(1.1, 1.17, 1.23)
  street.normalScale.setScalar(0.6)
  street.roughness = 0.97
  paving.roughness = 0.64
  const glass = {
    acropole: showcase(8.18, -24.125),
    delza: showcase(11.25, -6.69),
    lina: showcase(-11.25, 6.335),
  }
  return {
    glass,
    stucco,
    paving,
    street,
    paintedGlass,
    silk,
    ceramic,
    opal,
    sky,
    relief,
    secondaryGlass,
    stone,
    gold,
    bronze,
    light,
    awning,
  }
}
export type Finishes = Awaited<ReturnType<typeof streetMaterials>>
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
   gl_FragColor=vec4(r*vec3(.75,.89,.95)+vec3(.02,.026,.028),min(.86,.23+.59*f+l*.33));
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

// Each faceted showcase has several pane normals. A shared local radiance
// probe gives the facets different reflections, without a camera per pane.
export function showcase(x: number, z: number) {
  const target = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
    colorSpace: T.SRGBColorSpace,
  })
  const camera = new T.CubeCamera(0.1, 220, target)
  camera.position.set(x, 3.22, z)
  camera.layers.enable(1)
  camera.layers.enable(2)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { env: { value: target.texture }, centre: { value: camera.position } },
    vertexShader: `varying vec3 p,n;
   void main(){
    mat4 t=modelMatrix*instanceMatrix;
    p=(t*vec4(position,1.)).xyz;
    n=normalize(t[2].xyz);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `uniform samplerCube env;uniform vec3 centre;
   varying vec3 p,n;
   void main(){
    vec3 eye=normalize(p-cameraPosition);
    vec3 ripple=.00031*vec3(sin(p.y*9.+p.z),cos(p.x*15.+p.y*7.),sin(p.z*11.));
    vec3 r=reflect(eye,normalize(n+ripple));
    float d=r.y<-.17?min(14.,(1.48-p.y)/r.y):14.;
    vec3 col=textureCube(env,p+r*d-centre).rgb;
    if(abs(centre.z)<8.)col*=.43;
    float light=dot(col,vec3(.21,.72,.07));
    float grazing=pow(1.-abs(dot(eye,n)),3.);
    gl_FragColor=vec4(col*vec3(.84,.94,.99)+vec3(.012,.015,.015),clamp(.16+.54*grazing+.27*light,.12,.73));
    #include <colorspace_fragment>
   }`,
  })
  let captured = ''
  function prepare(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    frustum: T.Frustum,
    lighting: string,
  ) {
    const visible =
      camera.position.distanceToSquared(eye.position) < 32 * 32 && frustum.intersectsSphere(bounds)
    material.visible = visible
    if (!visible || captured === lighting) return
    camera.update(renderer, scene)
    captured = lighting
  }
  const bounds = new T.Sphere(camera.position, 3.1)
  return { material, prepare }
}
