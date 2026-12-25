import * as T from 'three'
import { distantAir, pulseGLSL } from './haze.ts'

// The country round Paris, past the last surveyed street: Montmartre and
// Belleville to the north, Meudon and Saint-Cloud to the south-west. Heights
// in metres above the sea from IGN RGE ALTI (Licence Ouverte 2.0), read every
// six degrees clockwise from exhibition north on each of these circles.
const circles = [3300, 4200, 5200, 6400, 7800, 9500, 11500, 14000]
// prettier-ignore
const heights = [
  [35, 38, 44, 56, 82, 115, 124, 69, 57, 52, 47, 36, 35, 34, 35, 35, 35, 36, 35, 34, 52, 58, 56, 53, 58, 61, 58, 63, 64, 62, 54, 49, 45, 37, 34, 32, 32, 32, 33, 32, 32, 42, 48, 50, 53, 44, 46, 43, 39, 38, 36, 35, 34, 36, 34, 35, 34, 33, 37, 39],
  [32, 45, 42, 49, 52, 52, 52, 55, 53, 46, 49, 46, 40, 42, 36, 35, 36, 37, 37, 32, 34, 37, 41, 38, 44, 56, 63, 66, 65, 64, 66, 66, 62, 57, 37, 38, 32, 34, 34, 40, 41, 53, 53, 49, 47, 44, 39, 35, 36, 36, 34, 32, 30, 31, 30, 30, 30, 31, 30, 31],
  [30, 31, 34, 39, 39, 44, 43, 47, 49, 50, 52, 86, 79, 62, 55, 45, 39, 35, 35, 33, 35, 42, 52, 59, 44, 51, 75, 77, 77, 71, 69, 67, 71, 49, 60, 34, 30, 27, 35, 40, 38, 39, 49, 46, 37, 29, 29, 31, 24, 30, 29, 37, 42, 44, 43, 36, 29, 24, 30, 31],
  [29, 33, 38, 36, 42, 37, 39, 44, 43, 54, 52, 82, 117, 112, 86, 72, 56, 51, 53, 39, 31, 42, 59, 60, 65, 59, 42, 71, 85, 84, 82, 93, 89, 83, 78, 92, 33, 34, 34, 34, 33, 32, 28, 30, 30, 36, 39, 53, 69, 61, 47, 44, 43, 44, 37, 32, 31, 30, 31, 31],
  [29, 28, 37, 39, 38, 41, 36, 40, 44, 50, 53, 71, 120, 106, 87, 61, 53, 52, 49, 50, 39, 33, 34, 65, 67, 102, 104, 43, 65, 78, 105, 97, 134, 132, 108, 125, 66, 106, 87, 34, 88, 96, 127, 104, 94, 94, 104, 68, 50, 53, 40, 36, 39, 41, 33, 28, 30, 28, 29, 28],
  [25, 33, 33, 32, 30, 30, 37, 40, 42, 44, 57, 64, 120, 115, 83, 63, 52, 49, 54, 59, 34, 34, 36, 42, 75, 97, 97, 95, 50, 59, 87, 99, 100, 150, 169, 119, 141, 169, 166, 92, 92, 120, 117, 160, 93, 50, 39, 30, 30, 30, 30, 27, 28, 30, 27, 24, 27, 24, 29, 33],
  [38, 41, 50, 45, 41, 32, 41, 42, 47, 50, 49, 56, 72, 114, 111, 102, 64, 58, 52, 34, 43, 32, 33, 34, 85, 93, 91, 85, 89, 49, 60, 88, 114, 158, 167, 165, 171, 125, 98, 131, 127, 167, 138, 162, 118, 26, 26, 22, 54, 53, 34, 40, 48, 48, 56, 52, 61, 52, 50, 51],
  [116, 63, 73, 57, 67, 52, 42, 49, 49, 48, 48, 52, 62, 100, 68, 47, 45, 47, 38, 39, 33, 35, 34, 31, 40, 60, 84, 86, 71, 78, 83, 56, 97, 158, 77, 168, 150, 171, 153, 120, 127, 124, 172, 123, 115, 27, 32, 37, 35, 34, 31, 29, 65, 64, 100, 96, 61, 55, 57, 70],
]
const site = 35
const turns = 120
// The first two circles pass under the city's own streets. The third does too,
// except where Montmartre rises straight behind them.
const radii = [2900, 3150, ...circles, 19000]
function level(k: number, i: number) {
  const row = heights[Math.min(Math.max(k - 2, 0), heights.length - 1)]
  const j = Math.floor(i / 2) % 60
  const high = (i % 2 ? (row[j] + row[(j + 1) % 60]) / 2 : row[j]) - site
  return k < 2 ? -14 : k < 3 && high < 30 ? Math.min(high, 0) - 2 : high
}
// Height of the country at a place, for what stands on it.
export function rise(x: number, z: number) {
  const r = Math.hypot(x, z),
    k = Math.max(
      1,
      radii.findIndex((q) => q >= r),
    )
  const turn = ((((Math.atan2(x, -z) / (2 * Math.PI)) * turns) % turns) + turns) % turns
  const i = Math.floor(turn),
    s = turn - i,
    t = (r - radii[k - 1]) / (radii[k] - radii[k - 1])
  const along = (q: number) => level(q, i) * (1 - s) + level(q, i + 1) * s
  return along(k - 1) * (1 - t) + along(k) * t
}

export function countryside(scene: T.Scene) {
  const position: number[] = [],
    index: number[] = []
  radii.forEach((r, k) => {
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * 2 * Math.PI
      position.push(Math.sin(a) * r, level(k, i), -Math.cos(a) * r)
      if (!k || !i) continue
      const c = k * (turns + 1) + i,
        b = c - turns - 1
      index.push(b - 1, b, c - 1, b, c, c - 1)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ roughness: 1 })
  material.customProgramCacheKey = () => 'paris-countryside'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vHill;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHill=position;')
    s.fragmentShader =
      'varying vec3 vHill;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `// Streets of houses thin out into gardens, woods and fields.
          float out_=length(vHill.xz), px=max(length(fwidth(vHill.xz)),.001);
          vec2 q=vHill.xz+60.*(vec2(noise2(vHill.xz*.006),noise2(vHill.zx*.006+7.))-.5);
          float turn=.8*noise2(floor(q/700.));
          q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q;
          vec2 lot=q/vec2(17.,31.);
          float house=mix(hash2(floor(lot)),.5,smoothstep(12.,60.,px));
          vec3 roofs=mix(vec3(.13,.135,.145),vec3(.34,.32,.285),house);
          roofs=mix(roofs,vec3(.17,.105,.075),.6*step(.86,house));
          float ways=max(train(q.x/83.,0.,.13,px/83.),train(q.y/128.,0.,.10,px/128.));
          roofs=mix(roofs,vec3(.12,.115,.105),ways);
          vec3 wood=vec3(.045,.060,.026)*(.7+.6*noise2(vHill.xz*.045));
          vec3 field=mix(vec3(.10,.11,.045),vec3(.24,.21,.12),hash2(floor(q/vec2(190.,120.))));
          float green=noise2(vHill.xz*.0023)*.6+noise2(vHill.xz*.0081)*.4;
          float rural=smoothstep(4500.,9500.,out_)*.34;
          diffuseColor.rgb=mix(roofs,mix(wood,field,smoothstep(6500.,12000.,out_)*.7),
            smoothstep(.62,.68,green+rural+.0016*max(0.,vHill.y-40.)*step(vHill.x,0.)));`,
        )
        .replace('#include <opaque_fragment>', distantAir(0.0005))
  }
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Paris countryside'
  mesh.receiveShadow = false
  scene.add(mesh)
}
