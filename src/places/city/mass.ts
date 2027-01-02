import * as T from 'three'
import { distantAir, pulseGLSL } from './haze.ts'
import { place, statue } from './sculpture.ts'
import { siteOf } from '../../renderer/site.ts'

export const enum Finish {
  stone,
  slate,
  gilt,
  window,
  glassRoof,
  iron,
  facade,
  lead,
  arcade,
}
type Point = [number, number]
const v = new T.Vector3(),
  w = new T.Vector3()

// Collect a monument in one indexed buffer. Faces keep metric coordinates
// so the shader can lay masonry, glazing bars and windows to scale.
export class Mass {
  private p: number[] = []
  private n: number[] = []
  private uv: number[] = []
  private c: number[] = []
  private index: number[] = []
  private frame = new T.Matrix4()
  private normals = new T.Matrix3()
  private tint = new T.Color()
  // Small carving can go to a shape of its own, drawn only from close by.
  fine?: Mass
  // The same for the garden end of the Grand Palais, 200 m from its front.
  garden?: Mass
  // How much of the sky a place sees, for deep porches out of reach of the
  // baked sky light. Takes the finished coordinates.
  open?: (x: number, y: number, z: number) => number
  get carving(): Mass {
    if (!this.fine) return this
    this.fine.frame = this.frame
    this.fine.normals = this.normals
    this.fine.open = this.open
    return this.fine
  }

  at(x: number, y: number, z: number, bearing: number, draw: () => void, scale = 1) {
    const previous = this.frame
    this.frame = previous
      .clone()
      .multiply(new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, y, z))
      .scale(w.setScalar(scale))
    this.normals.getNormalMatrix(this.frame)
    draw()
    this.frame = previous
    this.normals.getNormalMatrix(previous)
  }
  vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    t: number,
    color: number,
    finish: Finish,
  ) {
    v.set(x, y, z).applyMatrix4(this.frame)
    this.p.push(v.x, v.y, v.z)
    const sky = 255 * (this.open?.(v.x, v.y, v.z) ?? 1)
    v.set(nx, ny, nz).applyMatrix3(this.normals).normalize()
    this.n.push(v.x * 127, v.y * 127, v.z * 127, 0)
    this.uv.push(u, t)
    this.tint.setHex(color)
    this.c.push(this.tint.r * sky, this.tint.g * sky, this.tint.b * sky, finish * 16)
    return this.p.length / 3 - 1
  }
  quad(
    a: T.Vector3Tuple,
    b: T.Vector3Tuple,
    c: T.Vector3Tuple,
    d: T.Vector3Tuple,
    color: number,
    finish = Finish.stone,
    u0 = 0,
    v0 = 0,
  ) {
    const e = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const f = new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])
    const g = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    const n = (f.lengthSq() > 1e-6 ? e.clone().cross(f) : e.clone().cross(g)).normalize()
    const width = e.length(),
      height = f.length()
    const q = [
      this.vertex(...a, n.x, n.y, n.z, u0, v0, color, finish),
      this.vertex(...b, n.x, n.y, n.z, u0 + width, v0, color, finish),
      this.vertex(...c, n.x, n.y, n.z, u0 + width, v0 + height, color, finish),
      this.vertex(...d, n.x, n.y, n.z, u0, v0 + height, color, finish),
    ]
    this.index.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  box(
    x: number,
    y: number,
    z: number,
    wide: number,
    high: number,
    deep: number,
    color: number,
    finish = Finish.stone,
    top = Finish.stone,
  ) {
    const a = x - wide / 2,
      b = x + wide / 2,
      c = z - deep / 2,
      d = z + deep / 2,
      e = y + high
    this.quad([a, y, d], [b, y, d], [b, e, d], [a, e, d], color, finish, 0, y)
    this.quad([b, y, c], [a, y, c], [a, e, c], [b, e, c], color, finish, 0, y)
    this.quad([b, y, d], [b, y, c], [b, e, c], [b, e, d], color, finish, 0, y)
    this.quad([a, y, c], [a, y, d], [a, e, d], [a, e, c], color, finish, 0, y)
    this.quad([a, e, d], [b, e, d], [b, e, c], [a, e, c], color, top)
    // Anything that starts above the street can be looked at from below.
    if (y > 3) this.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], color, finish)
  }
  // A roof with its ridge along x, hipped by `hip` metres at both ends.
  roof(
    x: number,
    y: number,
    z: number,
    wide: number,
    high: number,
    deep: number,
    hip: number,
    color: number,
    finish = Finish.slate,
  ) {
    const a = x - wide / 2,
      b = x + wide / 2,
      c = z - deep / 2,
      d = z + deep / 2,
      e = y + high
    this.quad([a, y, d], [b, y, d], [b - hip, e, z], [a + hip, e, z], color, finish)
    this.quad([b, y, c], [a, y, c], [a + hip, e, z], [b - hip, e, z], color, finish)
    this.quad(
      [b, y, d],
      [b, y, c],
      [b - hip, e, z],
      [b - hip, e, z],
      hip ? color : 0xcdbfa6,
      hip ? finish : Finish.stone,
    )
    this.quad(
      [a, y, c],
      [a, y, d],
      [a + hip, e, z],
      [a + hip, e, z],
      hip ? color : 0xcdbfa6,
      hip ? finish : Finish.stone,
    )
  }
  // A surface of revolution. Profile points run upward as [radius, height].
  turned(
    x: number,
    z: number,
    profile: Point[],
    sides: number,
    color: number,
    finish = Finish.stone,
    smooth = true,
  ) {
    let run = 0
    const rows = profile.map(([r, y], i) => {
      const before = profile[Math.max(0, i - 1)],
        after = profile[Math.min(profile.length - 1, i + 1)]
      if (i) run += Math.hypot(r - before[0], y - before[1])
      const nr = after[1] - before[1],
        ny = before[0] - after[0]
      const size = Math.hypot(nr, ny) || 1
      return Array.from({ length: sides + 1 }, (_, k) => {
        const angle = (k / sides) * 2 * Math.PI
        const s = Math.sin(angle),
          c = Math.cos(angle)
        return this.vertex(
          x + r * s,
          y,
          z + r * c,
          (s * nr) / size,
          ny / size,
          (c * nr) / size,
          (k / sides) * 2 * Math.PI * profile[0][0],
          run,
          color,
          finish,
        )
      })
    })
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < sides; k++) {
        const a = rows[i - 1][k],
          b = rows[i - 1][k + 1],
          c = rows[i][k + 1],
          d = rows[i][k]
        this.index.push(a, b, c, a, c, d)
      }
  }
  triangle(a: number, b: number, c: number) {
    this.index.push(a, b, c)
  }
  face(a: number, b: number, c: number, d: number) {
    this.index.push(a, b, c, a, c, d)
  }
  column(x: number, y: number, z: number, r: number, h: number, color: number, sides = 8) {
    this.turned(
      x,
      z,
      [
        [r * 1.35, y],
        [r * 1.3, y + r * 0.6],
        [r, y + r * 0.8],
        [r * 0.86, y + h - r * 1.5],
        [r * 1.35, y + h - r * 0.6],
        [r * 1.4, y + h],
        [0, y + h],
      ],
      sides,
      color,
    )
  }
  beam(a: T.Vector3Tuple, b: T.Vector3Tuple, thick: number, color: number, finish = Finish.iron) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const side = new T.Vector3(0, 1, 0).cross(d)
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
    side.setLength(thick / 2)
    const up = d
      .clone()
      .cross(side)
      .setLength(thick / 2)
    const at = (p: T.Vector3Tuple, i: number, j: number): T.Vector3Tuple => [
      p[0] + side.x * i + up.x * j,
      p[1] + side.y * i + up.y * j,
      p[2] + side.z * i + up.z * j,
    ]
    for (const [i, j, k, l] of [
      [-1, 1, 1, 1],
      [1, 1, 1, -1],
      [1, -1, -1, -1],
      [-1, -1, -1, 1],
    ])
      this.quad(at(a, i, j), at(b, i, j), at(b, k, l), at(a, k, l), color, finish)
  }
  // An outline in the xy plane, given a depth about z.
  slab(shape: T.Shape, z: number, depth: number, color: number, finish = Finish.stone, curve = 10) {
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: curve,
    })
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const side = Math.abs(n.getZ(i)) < 0.5
      this.index.push(
        this.vertex(
          p.getX(i),
          p.getY(i),
          p.getZ(i) + z - depth / 2,
          n.getX(i),
          n.getY(i),
          n.getZ(i),
          side ? p.getZ(i) : p.getX(i),
          p.getY(i),
          color,
          finish,
        ),
      )
    }
    g.dispose()
  }
  // The same outline laid level. Its second axis runs along z, and its foot is at y.
  level(shape: T.Shape, y: number, high: number, color: number, scale = 1) {
    const g = new T.ExtrudeGeometry(shape, { depth: high, bevelEnabled: false, curveSegments: 8 })
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i += 3)
      for (const k of [i, i + 2, i + 1])
        this.index.push(
          this.vertex(
            p.getX(k) * scale,
            y + p.getZ(k),
            p.getY(k) * scale,
            n.getX(k),
            n.getZ(k),
            n.getY(k),
            p.getX(k),
            y + p.getZ(k),
            color,
            Finish.stone,
          ),
        )
    g.dispose()
  }
  // Copy a finished part to where we stand.
  stamp(part: Mass) {
    const first = this.p.length / 3
    for (let i = 0; i < part.p.length; i += 3) {
      v.set(part.p[i], part.p[i + 1], part.p[i + 2]).applyMatrix4(this.frame)
      this.p.push(v.x, v.y, v.z)
      const j = (i / 3) * 4,
        sky = this.open?.(v.x, v.y, v.z) ?? 1
      this.c.push(part.c[j] * sky, part.c[j + 1] * sky, part.c[j + 2] * sky, part.c[j + 3])
      v.set(part.n[j], part.n[j + 1], part.n[j + 2])
        .applyMatrix3(this.normals)
        .normalize()
      this.n.push(v.x * 127, v.y * 127, v.z * 127, 0)
    }
    for (const u of part.uv) this.uv.push(u)
    for (const i of part.index) this.index.push(first + i)
    if (part.fine) this.carving.stamp(part.fine)
  }
  // A draped standing figure, with an arm raised on alternate sides.
  figure(x: number, y: number, z: number, h: number, color: number, finish = Finish.stone) {
    this.at(x, y, z, 0, () => place(this, statue(x < 0), color, finish), h)
  }
  shape() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.n), 4, true))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 4, true))
    g.setIndex(this.index)
    return g
  }
}

const paint = `
  float kind=floor(vColor.a*255./16.+.5);
  float u=vMass.x, y=vMass.y;
  float du=max(length(vec2(dFdx(u),dFdy(u))),.0005), dy=max(length(vec2(dFdx(y),dFdy(y))),.0005);
  vec3 tint=vColor.rgb;
  float gloss=0., metal=0.;
  float grime=noise2(vec2(vSpot.x+vSpot.z,vSpot.y*.45)*.42)*.55+noise2(vec2(vSpot.x-vSpot.z,vSpot.y*.6)*1.9)*.45;
  if(kind==0. || kind==6. || kind==8.) {
    // Soot runs down in streaks, joints are thin and pale, and the cut face of
    // the stone has a fine grain that is lost a few steps away.
    float side=vSpot.x+vSpot.z;
    float streak=noise2(vec2(side*2.6,vSpot.y*.16))*.6+noise2(vec2(side*7.,vSpot.y*.5))*.4;
    // Rain runs down walls. On a footway it would draw planks.
    streak=mix(streak,.5,abs(vUp));
    float near=1.-smoothstep(.004,.03,max(du,dy));
    float grain=noise2(vec2(side*31.,vSpot.y*37.)+vSpot.xz*11.)*.6+noise2(vec2(side*83.,vSpot.y*91.))*.4;
    tint*=.76+.24*grime+.18*streak+near*.16*(grain-.5);
    // Rain keeps the ledges pale, and soot stays on the undersides (A46137S).
    tint*=1.+.14*max(vUp,0.)-.36*max(-vUp,0.);
    float row=floor(y/.52);
    tint*=1.-.10*train(y/.52,0.,.03,dy/.52);
    tint*=1.-.07*train(u/1.25+.5*mod(row,2.),0.,.012,du/1.25);
    tint*=.965+.07*hash2(vec2(floor(u/1.25+.5*mod(row,2.)),row));
    if(kind==6.) {
      // A regular masonry front, 4.3 m bays and 5.3 m storeys.
      float c=u/4.3, l=(y-.6)/5.3;
      float open=train(c,.33,.67,du/4.3)*train(l,.16,.72,dy/5.3);
      float frame=train(c,.27,.73,du/4.3)*train(l,.12,.80,dy/5.3);
      tint*=1.+.12*frame-.30*train(l,.80,.86,dy/5.3)*train(c,.25,.75,du/4.3);
      tint*=1.+.10*train(l,.94,1.,dy/5.3)-.25*train(l,.88,.94,dy/5.3);
      float bars=train((c-.33)/.34*2.,0.,.07,du/4.3/.17)+train(l*9.,0.,.12,dy/5.3*9.);
      vec3 pane=mix(vec3(.022,.026,.029),vec3(.36,.35,.31),min(bars,1.)*.8);
      pane*=1.-.6*train(l,.68,.72,dy/5.3);
      tint=mix(tint,pane,open);
      gloss=open*(1.-min(bars,1.));
    }
    if(kind==8.) {
      // Deep, shaded arches behind an open arcade.
      float c=fract(u/4.3)-.5, head=4.1+sqrt(max(0.,1.9-c*c*18.5));
      float open=pulse(c*4.3,-1.37,1.37,du)*(1.-smoothstep(head-dy,head+dy,y));
      tint=mix(tint,vec3(.05,.046,.04)*(.6+.5*y/6.),open);
    }
  } else if(kind==1.) {
    tint*=(.72+.5*grime)*(1.-.22*train(y/.3,0.,.13,dy/.3));
    gloss=.2;
  } else if(kind==2.) {
    tint*=.80+.35*grime;
    metal=.4; gloss=.3;
  } else if(kind==3.) {
    float bars=train(u/.62,0.,.12,du/.62)+train(y/.9,0.,.08,dy/.9);
    tint=mix(vec3(.020,.025,.028),vec3(.17,.18,.165),min(bars,1.));
    gloss=1.-.8*min(bars,1.);
  } else if(kind==4.) {
    // Patent glazing. Weathered panes in a fine grid of green-grey bars.
    // A73765X shows dark brown-grey sheets in overlapping courses about 2 m deep.
    float bars=.85*train(u/.52,0.,.11,du/.52);
    float lap=train(y/2.05,0.,.1,dy/2.05);
    float pane=hash2(floor(vec2(u/1.56,y/2.05)));
    float dirt=noise2(vec2(u*.23,y*.6))*.6+noise2(vec2(u*1.3,y*.21))*.4;
    vec3 sheet=mix(vec3(.040,.036,.032),vec3(.105,.096,.084),.8*dirt)*(.72+.56*pane);
    // The bars catch the light as fine pale lines (A47920).
    tint=mix(sheet,vec3(.42,.41,.38),bars)*(1.-.5*lap);
    // Old dust keeps the sky from showing in them.
    gloss=mix(.34-.2*dirt,.1,bars);
  } else if(kind==5.) {
    tint*=.85+.25*grime;
    gloss=.15;
  } else if(kind==7.) {
    float seam=train(u/.85,0.,.07,du/.85);
    tint*=(.72+.5*grime)*(1.-.22*seam);
    gloss=.35;
  }
  diffuseColor=vec4(tint,1.);
`
export function massMaterial(name = 'monument', perMetre = 0.0004, tall = false) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.9 })
  mat.name = name
  mat.customProgramCacheKey = () => 'monument'
  mat.onBeforeCompile = (s) => {
    s.uniforms.haze = { value: perMetre }
    s.uniforms.tall = { value: Number(tall) }
    s.vertexShader =
      'attribute vec4 color; varying vec4 vColor; varying vec2 vMass; varying vec3 vSpot; varying float vUp;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n vColor=color; vMass=uv; vUp=normal.y; ${siteOf('vSpot')}`,
      )
    s.fragmentShader =
      'uniform float haze, tall; varying vec4 vColor; varying vec2 vMass; varying vec3 vSpot; varying float vUp;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', paint)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.08,gloss);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
        .replace('#include <opaque_fragment>', distantAir('haze', 'tall'))
  }
  return mat
}
