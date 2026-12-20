import { pomonePots } from './pomoneSeats.ts'
import { clippedCrown } from './clippedCrown.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import * as T from 'three'
import { pomoneArcade, pomoneSteps } from './model.ts'

const { pitch, first, x, recess } = pomoneArcade
const { width, center, north, south } = pomoneSteps

// Compare the interval x=1874…2468 of A45587S with the right edge
// of A47096S. In each bay, the dark ribbon crosses three warm discs,
// then disappears behind the middle one. Rows of pale fragments pick
// out the rims. Counts, profiles and individual colours are estimates.
function wreaths() {
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new T.Color()
  function vertex(x: number, y: number, z: number, tint: number) {
    pos.push(x, y, z)
    color.setHex(tint)
    colors.push(color.r, color.g, color.b)
  }
  function course(
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    n: number,
    beads: boolean,
    tint: number,
    contrast: number,
  ) {
    const step = (Math.PI * 2) / n
    function point(a: number, r: number, d: number, c: number) {
      vertex(x + r * Math.cos(a), y + r * Math.sin(a), z + d, c)
    }
    for (let i = 0; i < n; i++) {
      const t = i * step,
        k = pos.length / 3
      const c = (i * 13) % 7 < 3 ? tint : contrast
      const s = beads ? 0.346 : 0.5
      point(t - step * s, r - w, 0, c)
      point(t - step * s, r + w, 0, c)
      point(t + step * s, r + w, 0, c)
      point(t + step * s, r - w, 0, c)
      if (beads) {
        point(t, r, 0.022, c)
        idx.push(k, k + 1, k + 4, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4, k + 3, k, k + 4)
      } else {
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
        if (w > 0.06) {
          const depth = 0.334 - z
          point(t - step * s, r - w, depth, 0x382f29)
          point(t - step * s, r + w, depth, 0x382f29)
          point(t + step * s, r + w, depth, 0x382f29)
          point(t + step * s, r - w, depth, 0x382f29)
          idx.push(k + 5, k + 6, k + 2, k + 5, k + 2, k + 1, k + 7, k + 4, k, k + 7, k, k + 3)
        }
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = (k * pitch) / 4,
      y = k === 0 ? 4.939 : 5.062,
      r = k === 0 ? 0.555 : 0.659,
      z = k === 2 ? 0.377 : k === 0 ? 0.358 : 0.353
    course(x, y, z, r - 0.046, 0.103, 36, false, 0x413737, 0x433933)
    course(x, y, z + 0.001, r - 0.046, 0.015, 36, false, 0xb29b6a, 0x826946)
    // Spandrel ornaments visible through the upper half of the hoops.
    for (let i = 0; i < 28; i++) {
      const a = 0.278 + (2.584 * i) / 27,
        k = pos.length / 3
      const t = 0x796044 + ((i * 19) % 5) * 0x070502
      function tessera(q: number, radius: number, d: number, tint: number) {
        vertex(x + Math.cos(q) * radius, y + Math.sin(q) * radius, d, tint)
      }
      const inner = r - 0.261 + 0.024 * Math.cos(i * 2)
      tessera(a - 0.047, inner, 0.335, t)
      tessera(a - 0.047, r - 0.146, 0.335, t)
      tessera(a + 0.047, r - 0.146, 0.335, t)
      tessera(a + 0.047, inner, 0.335, t)
      tessera(a, r - 0.199, 0.369, t)
      idx.push(k, k + 1, k + 4, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4, k + 3, k, k + 4)
    }
    if (k === 2) course(x, y, z - 0.0005, r - 0.047, 0.087, 42, true, 0xc8a776, 0xa88558)
    else {
      course(x, y, z - 0.0005, r + 0.014, 0.034, 52, true, 0xbda76d, 0xb69760)
      course(x, y, z - 0.0005, r - 0.106, 0.032, 42, true, 0xc7a66e, 0x9a794b)
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
function gallery(scene: T.Scene, court: T.Texture) {
  const frame = new T.Group()
  frame.position.set(x, 0, first)
  frame.rotation.y = -Math.PI / 2
  frame.name = 'Gallery'
  const ring = new T.InstancedMesh(
    wreaths(),
    new T.MeshStandardMaterial({ roughness: 0.67, metalness: 0.19, vertexColors: true }),
    5,
  )
  const glass = new T.MeshStandardMaterial({ roughness: 0.224, metalness: 0.093, color: 0x4e4b46 })
  glass.onBeforeCompile = (s) => {
    s.uniforms.court = { value: court }
    s.vertexShader =
      'varying vec3 port;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      port=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `,
      )
    s.fragmentShader =
      `varying vec3 port;
    uniform sampler2D court;
    vec2 fromCourt(vec3 v){
      return vec2(-v.z/2.8,v.y)*(.5/max(.01,-v.x))+.5;
    }
    ` + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
    // Back-project the reflection through the actual piers and canopy lip.
    float depth=port.x-${x};
    float span=depth/max(.008,-ray.x);
    vec3 at=port+span*ray;
    float pitch=${pitch};
    float lateral=abs(mod(at.z-${first}+.5*pitch,pitch)-.5*pitch);
    float footprint=clamp(.021*span+.5*fwidth(at.z),.022,.51);
    float post=.355+abs(ray.z)*.315*span/depth;
    float view=smoothstep(post-footprint,post+footprint,lateral);
    view*=smoothstep(-footprint,footprint,4.19-at.y);
    view*=smoothstep(-footprint,footprint,at.y-.634);
    // First locate the coarse depth at the reflected sight line. Use it
    // for one correction into the fixed probe. Limit the range to the
    // courtyard to suppress silhouette stretch across depth discontinuities.
    float i=floor((port.z-${first})/pitch);
    vec3 offset=port-vec3(51.41,2.354,${first}+pitch*(i+.5));
    vec3 slope=ray/max(.003,-ray.x);
    vec2 coarse=fromCourt(offset+slope*(offset.x+18.));
    vec2 lo=vec2(.02,i+.045),hi=vec2(.98,i+.955);
    float field=textureLod(court,clamp(coarse+vec2(0.,i),lo,hi)/vec2(1.,5.),3.).a;
    float range=clamp(10.*field/max(.01,1.-field),14.,30.);
    vec2 st=fromCourt(offset+slope*(offset.x+range));
    view*=1.-smoothstep(.424,.494,max(abs(st.x-.5),abs(st.y-.5)));
    vec2 uv=clamp(st+vec2(0.,i),lo,hi)/vec2(1.,5.);
    vec3 returned=textureLod(court,uv,clamp(log2(max(.1,length(fwidth(st)*vec2(420.,150.)))),0.,2.)).rgb;
    // Invert the square-root encoding and allow 0.18 EV of exposure.
    returned=2.27*returned*returned;
    float F=.04+.96*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
    // Sum both surfaces of a thin sheet. The probe already contains
    // shelter and indirect light, so add it after scene occlusion.
    float film=2.*F/(1.+F);
    float mask=smoothstep(.02,.05,diffuseColor.r);
    float framed=mask*smoothstep(1.378,1.406,port.y)*(1.-smoothstep(3.008,3.031,port.y));
    vec3 backing=mix(vec3(.014,.012,.011),vec3(.031,.029,.024),framed)*(1.-film);
    reflectedLight.directDiffuse*=.042+.054*framed;
    vec3 reflected=mix(vec3(.017,.015,.012),returned,view)*film;
    reflectedLight.directSpecular*=.15/(1.+reflectedLight.directSpecular*1.24);
    outgoingLight=backing+reflectedLight.directDiffuse+reflectedLight.directSpecular+reflected;
    #include <opaque_fragment>
   `,
    )
  }
  const windows = new T.InstancedMesh(new T.PlaneGeometry(1, 2.618), glass, 20)
  const m = new T.Matrix4()
  for (let i = 0; i < 5; i++) {
    ring.setMatrixAt(i, m.makeTranslation(i * pitch, 0, 0))
    for (let j = 0; j < 4; j++) {
      windows.setMatrixAt(
        4 * i + j,
        m
          .makeRotationY(0.007 * Math.cos(i * 4 + j * 1.714))
          .scale(new T.Vector3(j === 0 || j === 3 ? 1.16 : 0.56, 1, 1))
          .setPosition((i + 0.5) * pitch + [-1.2, -0.3, 0.3, 1.2][j], 2.404, -recess + 0.128),
      )
      windows.setColorAt(4 * i + j, new T.Color().setScalar(j === 1 || j === 2 ? 0.148 : 0.91))
    }
  }
  staticBatches()(ring)
  for (const mesh of [ring, windows]) {
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    frame.add(mesh)
  }
  scene.add(frame)
}

// A45587S resolves the colour and size of the flower heads.
// Four curved lobes approximate each open bloom. Species remain unknown.
function corolla() {
  const bud = new T.BufferGeometry()
  const points = [0, 0, 0],
    faces: number[] = [],
    tones = [0.68, 0.41, 0.075]
  function ring(a: number, r: number, y: number, tone: number) {
    points.push(r * Math.sin(a), y, r * Math.cos(a))
    tones.push(tone, tone, tone)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      k = i * 4 + 1,
      j = i === 3 ? 1 : k + 4
    ring(a - Math.PI / 4, 0.37, 0.06, 0.68)
    ring(a - 0.45, 1.12, 0.42, 1)
    ring(a, 1.36, 0.22, 0.94)
    ring(a + 0.45, 1.12, 0.48, 1)
    faces.push(0, k, j, k, k + 1, k + 2, k, k + 2, j, j, k + 2, k + 3)
  }
  bud.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  bud.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  bud.setIndex(faces)
  bud.computeVertexNormals()
  return bud
}

// A45587S is a close June view. The three urns carry loose sprays of
// dark leaves and small pale flower heads. Slight trails over the rims
// are most legible against the largest vessel.
export function gardenFinish(
  scene: T.Scene,
  atlas: T.Texture,
  stucco: T.MeshStandardMaterial,
  court: T.Texture,
) {
  terraceLight(scene, stucco)
  gallery(scene, court)
  const spray = new T.PlaneGeometry()
  const uv = spray.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.006 + 0.485 * uv.getX(i), 0.009 + 0.481 * uv.getY(i))
  const mat = new T.MeshStandardMaterial({
    map: atlas,
    alphaTest: 0.39,
    roughness: 0.83,
    side: T.DoubleSide,
  })
  const material = new T.MeshStandardMaterial({ roughness: 0.74 })
  const stalk = new T.CylinderGeometry(0.7, 1, 1, 4, 1, true)
  const bud = corolla()
  const petals = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
  const batches = new Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>()
  const q = new T.Object3D()
  const color = new T.Color()
  const up = new T.Vector3(0, 1, 0)
  function add(g: T.BufferGeometry, c: number) {
    if (!batches.has(g)) batches.set(g, { m: [], c: [] })
    q.updateMatrix()
    const b = batches.get(g)!
    b.m.push(q.matrix.clone())
    b.c.push(c)
  }
  function leaves(x: number, y: number, z: number, r: number, a: number, slope: number, shade: number) {
    q.position.set(x, y, z)
    q.rotation.set(slope, a, 0.28 * Math.sin(a * 7), 'YXZ')
    q.scale.set(r, r * 0.92, 1)
    add(spray, color.setRGB(shade * 1.25, shade, shade * 0.87).getHex())
  }
  function stem(from: T.Vector3, to: T.Vector3, r: number) {
    q.position.lerpVectors(from, to, 0.5)
    q.scale.set(r, from.distanceTo(to), r)
    q.quaternion.setFromUnitVectors(up, new T.Vector3().subVectors(to, from).normalize())
    add(stalk, 0x5b6334)
  }
  function flower(p: T.Vector3, w: number, a: number, tint: number) {
    q.position.copy(p)
    q.rotation.set(0.59 + 0.46 * Math.sin(3 * a), a, 0.39 * Math.cos(a), 'YXZ')
    q.scale.setScalar(w)
    add(bud, tint)
  }
  for (const z of [122.56, 126.73, 132.8]) {
    const base = new T.Vector3(43.445, 1.863, z)
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4 + z,
        over = j > 17,
        r = over ? 0.266 : 0.061 + j * 0.008,
        h = over ? 0.173 : 0.462 - j * 0.014 + 0.072 * Math.cos(a * 3) + 0.038 * Math.sin(a + z),
        end = base.clone().add(new T.Vector3(r * Math.cos(a), h, r * Math.sin(a)))
      stem(base, end, 0.004)
      const tip = end
        .clone()
        .add(new T.Vector3(0.108 * Math.cos(a), over ? -0.059 : 0.089, 0.109 * Math.sin(a)))
      stem(end, tip, 0.0031)
      leaves(end.x, end.y - 0.049, end.z, 0.196, a, over ? 1.113 : 0.33, 0.406)
      leaves(tip.x, tip.y - 0.063, tip.z, 0.163, a + 1.79, 0.61, 0.685)
      if (over && Math.sin(a + z * 0.14) > -0.31) {
        const droop = tip
          .clone()
          .add(new T.Vector3(0.075 * Math.cos(a), -0.114 - 0.089 * Math.sin(3 * a), 0.075 * Math.sin(a)))
        stem(tip, droop, 0.0029)
        leaves(droop.x, droop.y + 0.038, droop.z, 0.139, a + 0.31, 0.104, 0.545)
      }
      if (j < 12 || j === 15) {
        flower(tip, 0.025, a, 0xf2e3c3)
        flower(end, 0.019, a + 0.57, 0xe0d7b7)
      }
    }
  }
  // Bare grass nearest the paving. Darker bedding and a thin pale
  // flowering strip follow the upper contour of each planted bank.
  for (const side of [-1, 1]) {
    const start = center + side * (width / 2 + 0.236),
      end = (side < 0 ? north : south) - side * 0.119
    const n = Math.ceil(Math.abs(end - start) / 0.109)
    for (let j = 0; j < n; j++) {
      const z = start + ((end - start) * (j + 0.5)) / n,
        t = j * 2.399 + side
      for (let k = 0; k < 8; k++) {
        const x = 41.912 + 0.154 * k + 0.034 * Math.sin(t * 8 + k),
          y = 0.273 + 0.418 * (x - 42.49) + 0.17,
          a = t + k * 1.61
        for (let l = 0; l < 3; l++)
          leaves(
            x + 0.051 * Math.cos(a + l),
            y + 0.04 * Math.sin(t * 2.7 + l) + 0.021,
            z + 0.052 * Math.cos(a + l * 7),
            k > 4 ? 0.337 : 0.258,
            a + l * 1.833,
            1.05 + 0.32 * Math.cos(t + k),
            k >= 6 ? 0.23 : 0.58,
          )
        if (k === 5 || k === 7) {
          const top = new T.Vector3(x, y + 0.119 + 0.034 * Math.sin(a * 3.47), z)
          stem(new T.Vector3(x, y - 0.011, z), top, 0.002)
          flower(top, 0.026, a, k === 5 ? 0x998fa2 : 0x872c1e)
          if (k === 5 || j % 2 === 0) {
            const tip = top.clone().add(new T.Vector3(0.046 * Math.sin(a), 0.032, 0.046 * Math.cos(a)))
            stem(top, tip, 0.0016)
            flower(tip, 0.019, a + 1.1, k === 5 ? 0xa69bbb : 0x712920)
          }
        }
      }
    }
  }
  // The bed nearest the low chairs has a tall uneven back row
  // and a much lower strip of pale and dark flower heads at the front.
  for (let i = 0; i < 53; i++) {
    const t = 2.399 * i,
      x = 36.16 + i * 0.111
    for (let j = 0; j < 5; j++) {
      const a = t + j * 1.257,
        dx = x + 0.096 * Math.cos(a),
        z = 121.52 + 0.266 * Math.sin(a),
        height = 1.19 + 0.157 * Math.sin(t * 3.41) + 0.086 * Math.cos(a) + 0.098 * Math.sin(t * 0.39)
      leaves(dx, height - 0.367, z, 0.742, a, 0.22, 0.484)
      leaves(dx, height - 0.124, z, 0.594, a + 0.721, 0.834, 0.703)
    }
    for (let j = 0; j < 3; j++) {
      const z = 122.34 + j * 0.157,
        y = 0.537 + 0.14 * Math.sin(t * 3 + j) + 0.063 * Math.cos(t * 0.34),
        a = t + j * 1.731
      leaves(x, y - 0.147, z, 0.428, a, 0.856, 0.655)
      const p = new T.Vector3(x, y, z)
      stem(new T.Vector3(x, 0.29, z), p, 0.003)
      flower(p, 0.034, a, (i + j) % 4 === 0 ? 0x984335 : (i + j) % 3 === 0 ? 0xd0b699 : 0xf5dfbf)
    }
  }
  // Low rough planting to the left of the apron in the June plate.
  for (let j = 0; j < 67; j++) {
    const z = 123.04 + 0.149 * j,
      t = 2.399 * j
    for (let i = 0; i < 7; i++) {
      const a = t + i * 1.23
      leaves(
        34.21 + i * 0.204 + 0.069 * Math.cos(a),
        0.123 + 0.062 * Math.sin(t * 3.237 + i),
        z + 0.051 * Math.sin(a),
        0.423 + 0.084 * Math.sin(a * 2.39),
        a,
        0.53,
        0.427,
      )
    }
  }
  // Scatter short tufts on the turf beside the single chair. Use
  // a separate seed to keep the street layout independent.
  let seed = 45587
  function scatter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 1280; i++) {
    const f = scatter(),
      a = 2 * Math.PI * scatter(),
      x = 35.67 + (0.62 + 0.57 * f) * scatter()
    leaves(
      x,
      0.023,
      123.03 + 9.42 * f,
      0.11 + 0.078 * scatter(),
      a,
      1.13 + 0.31 * scatter(),
      0.54 + 0.58 * scatter(),
    )
  }
  for (const p of pomonePots)
    for (let i = 0; i < 38; i++) {
      const a = i * 2.399,
        r = 0.062 + 0.41 * Math.sqrt(i / 38)
      leaves(
        p.x + r * Math.cos(a),
        0.837 + 0.089 * Math.cos(a * 3.41),
        p.z + r * Math.sin(a),
        0.367,
        a,
        0.726,
        0.371,
      )
    }
  const cull = staticBatches()
  for (const [g, list] of batches) {
    const mesh = new T.InstancedMesh(g, g === spray ? mat : g === bud ? petals : material, list.m.length)
    for (let i = 0; i < list.m.length; i++) {
      mesh.setMatrixAt(i, list.m[i])
      mesh.setColorAt(i, color.setHex(list.c[i]))
    }
    cull(mesh)
    mesh.name = 'Garden'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.castShadow = g !== bud
    scene.add(mesh)
  }
}
// Isotropic skylight at a horizontal receiver under a long canopy.
// Integrating the cosine-weighted directions to the exposed half-plane
// gives (1 - u/sqrt(u²+h²))/2. Nearby piers reduce the sky view a
// little more. Direct sun and its directional shadow remain separate.
function terraceLight(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  const { foot, tread, count, terrace, back } = pomoneSteps
  const landing = foot + tread * count
  const pavement = stucco.clone(),
    coat = stucco.onBeforeCompile.bind(stucco)
  pavement.customProgramCacheKey = () => 'pomone-terrace'
  pavement.onBeforeCompile = (s, r) => {
    coat(s, r)
    s.vertexShader =
      'varying vec3 terracePoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   terracePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      'varying vec3 terracePoint;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   float u=terracePoint.x-${back};
   float clear=.5-.5*u*inversesqrt(u*u+12.65);
   vec2 delta=vec2(terracePoint.x-51.9,mod(terracePoint.z-112.4+2.27,4.54)-2.27);
   float pier=.44*.16/(dot(delta,delta)+.16);
   float wall=${x + recess - 0.128}-terracePoint.x;
   float gallery=.5+.5*wall*inversesqrt(wall*wall+12.65);
   float post=min(min(abs(terracePoint.z-122.56),abs(terracePoint.z-126.73)),abs(terracePoint.z-132.8));
   vec2 urn=vec2(terracePoint.x-43.445,post);
   float clay=.41*.26/(dot(urn,urn)+.26);
   float approach=max(0.,41.72-terracePoint.x);
   float bed=max(0.,terracePoint.z-122.91);
   float edge=.5+.5*approach*inversesqrt(approach*approach+.133);
   float shade=clear*(1.-pier)*gallery*(1.-clay);
   if(terracePoint.y<.02)shade*=edge*(.61+.39*bed*inversesqrt(bed*bed+.86));
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=shade;
  `,
      )
  }
  const mid = first + pitch * 2.5
  const floor = new T.InstancedMesh(new T.BoxGeometry(), pavement, 3)
  function slab(i: number, a: number, b: number, z: number, span: number) {
    floor.setMatrixAt(
      i,
      new T.Matrix4().makeScale(b - a, terrace, span).setPosition((a + b) / 2, terrace / 2, z),
    )
    floor.setColorAt(i, new T.Color(0xd3c7b3))
  }
  slab(0, landing, back, (north + south) / 2, south - north)
  slab(1, back, x + 7.62, mid, pitch * 5 + 0.72)
  // Pale apron between the grass and stairs. Its extent on the
  // camera side is estimated where the plate cuts it off.
  const apron = new T.Matrix4().set(
    6.04,
    0,
    0,
    38.79,
    0,
    0.025,
    0,
    -0.0045,
    0,
    0,
    11.56,
    128.614,
    0,
    0,
    0,
    1,
  )
  floor.setMatrixAt(2, apron)
  floor.setColorAt(2, new T.Color(0xc9beac))
  floor.userData.customFinish = true
  // This receiver is flush with the bank. Adding it to the distant
  // shadow map too produced self-shadow bands on the upper surface.
  floor.receiveShadow = true
  scene.add(floor)
}

export function pomoneStandards(scene: T.Scene, material: T.MeshStandardMaterial) {
  const mesh = new T.InstancedMesh(clippedCrown(), material, pomonePots.length)
  pomonePots.forEach(({ x, z, width, height, top }, i) => {
    mesh.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(i * 2.96 + 0.273)
        .scale(new T.Vector3(width, height, width))
        .setPosition(x, top - height, z),
    )
    mesh.setColorAt(i, new T.Color(0.54, 0.547, 0.483))
  })
  mesh.castShadow = mesh.receiveShadow = true
  mesh.renderOrder = 1
  mesh.userData.customFinish = true
  mesh.name = 'Pomone · clipped standards'
  scene.add(mesh)
}
