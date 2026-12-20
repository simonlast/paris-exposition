import * as T from 'three'
import { Masonry } from './quayStone.ts'
const pitch = 0.4056
const base = -4.816
const centre = 63.6
const spring = -4.5
const radius = 2.875
const shoulder = 3.337
const step = 0.224
const deg = Math.PI / 180
// Horizontal bed to outer corner, change of direction, groove at the reveal.
// Heights in metres from the four-cap frame. Angles measured from the left foot.
const turns = [3.24, 3.24, 3.23, 3.178, 3.128, 3.041, 2.894, 2.724, 2.504, 2.261, 1.996, 1.654]
const angles = [
  -5, 1.9, 9.3, 16.2, 23, 30.2, 37.1, 43.8, 49.5, 55, 61.3, 66.8, 72.7, 78.5, 83.7, 90.1, 91.54,
]
const arcTop = [1.654, 1.195, 0.798, 0.435, -0.044, -0.106]
const rightAngles = [64.38, 69.715, 76, 81.786, 87.019, 88.46]
const rightHeads = [1.84, 1.49, 1.02, 0.598, 0.155, 0.106]
const relief = (v: number) => Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.64)
const blend = T.MathUtils.lerp
function course(k: number, t: number, side: number) {
  const a = base + pitch * (k + t) - Math.max(0, k + t - 10) * 0.073
  const angle = (i: number) => (i >= 11 && side > 0 ? rightAngles[i - 11] : angles[i])
  const theta = blend(angle(k), angle(k + 1), t) * deg
  const crest = k === 15
  const roll = crest ? 0.15 * Math.sin(t * Math.PI * 0.5) : relief(t)
  const r = radius - 0.054 * roll
  const mouth = r * Math.cos(Math.max(0, theta))
  const end =
    k === 0 ? blend(base, spring + radius * Math.sin(angles[1] * deg), t) : spring + r * Math.sin(theta)
  const head = side > 0 ? rightHeads : arcTop
  const corner = (i: number) => (i >= 11 ? head[i - 11] : turns[i])
  const top = blend(corner(k), corner(k + 1), t)
  return { x: mouth, y: end, joint: top, bed: Math.min(-0.428, a), z: 0.084 * roll, theta, roll }
}
function opening(g: Masonry) {
  for (const side of [-1, 1]) {
    const forward = side > 0
    for (let k = 0; k < angles.length - 1; k++) {
      const tone = (v: number) =>
        (0.92 + 0.03 * Math.sin(k * 3.74)) *
        (k === 15 ? 0.75 : k > 9 ? 0.53 + 0.47 * relief(v) ** 0.37 : 0.19 + 0.81 * relief(v) ** 0.3)
      if (k < 11) {
        // Turn the moulding into the exposed bearing beside the last iron post.
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * 5.43, q.bed, blend(step + q.z, -1.81, u), tone(v) * 0.91]
          },
          !forward,
        )

        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * blend(5.43, shoulder - q.z * 0.84, u), q.bed, q.z + step, tone(v)]
          },
          forward,
        )
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * (shoulder - q.z * 0.84), q.bed, q.z + step * (1 - u), tone(v) * 0.75]
          },
          forward,
        )
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * blend(shoulder - q.z * 0.84, q.joint, u), q.bed, q.z, tone(v)]
          },
          forward,
        )
      }
      g.patch(
        1,
        14,
        (u, v) => {
          const q = course(k, v, side)
          return [side * blend(q.joint, q.x, u), blend(q.bed, q.y, u), q.z, tone(v)]
        },
        forward,
      )
      // The profile continues down the intrados. The first ~1.5 m are visible in Rol.
      const runs = [0, 0.15, 0.38, 0.7, 1, 1.32, 1.38, 1.45, 1.48, 1.54, 1.72, 2, 3.4, 7, 12, 16]
      g.patch(
        runs.length - 1,
        14,
        (u, v) => {
          const q = course(k, v, side)
          const run = runs[Math.round(u * (runs.length - 1))]
          const plain = T.MathUtils.smoothstep(run, 1.38, 1.49)
          const a = q.theta
          const back = plain * 0.054 * q.roll
          return [
            side * (q.x + back * Math.cos(a)),
            q.y + back * Math.sin(a),
            q.z * (1 - T.MathUtils.smoothstep(run, 1.65, 2)) - run,
            blend(tone(v), 0.34, T.MathUtils.smoothstep(run, 1.41, 1.54)),
          ]
        },
        forward,
      )
    }
    for (const [from, to, z] of [
      [radius, shoulder, 0.026],
      [shoulder, 5.4, step + 0.026],
    ]) {
      g.block((side * (from + to)) / 2, -6.1, z - 0.24, to - from + 0.008, 1.285, 0.48, 0.012, 0.84)
      g.block((side * (from + to)) / 2, -5.98, z - 0.214, to - from + 0.028, 0.179, 0.48, 0.015, 0.69)
    }
    g.block(side * (radius + 0.231), -6.1, -0.743, 0.46, 1.286, 1.496, 0.009, 0.84)
    g.block(side * 4.36, -6.1, -0.982, 2.14, 1.285, 1.71, 0.012, 0.81)
    g.block(side * 4.36, -8.9, -0.81, 2.14, 2.83, 2.08, 0.013, 0.52)
    // Broad beveled sill, a visible return at the bottom of the plain plinth.
    g.block(side * (radius + 0.161), -5.983, -0.721, 0.362, 0.182, 1.541, 0.017, 0.69)
    g.block(side * (shoulder - 0.012), -5.985, 0.109, 0.087, 0.184, 0.302, 0.014, 0.69)
    g.block(side * (radius + 0.23), -6.1, -8.734, 0.46, 1.285, 14.56, 0.002, 0.34)
    // Inner sill turns underneath the jamb, closing the narrow seam at the bed.
    g.block(side * (radius + 0.013), -4.856, -8.74, 0.058, 0.041, 14.54, 0.002, 0.38)
    g.block(side * 4.15, -6.15, -8.83, 2.22, 5.75, 14.65, 0.014, 0.065)
  }
}
function cornice(g: Masonry) {
  const top = -0.439
  for (const [h, t, d, r] of [
    [0, 0.192, 0.008, 0.004],
    [0.186, 0.068, 0.3, 0.009],
    [0.25, 0.089, 0.225, 0.012],
    [0.335, 0.242, 0.385, 0.074],
    [0.57, 0.138, 0.255, 0.016],
  ]) {
    g.block(0, top + h, d - 1, shoulder * 2 + 0.03, t, 2, r, 0.94)
    for (const s of [-1, 1]) g.block(s * (shoulder + 1.05), top + h, d - 1 + step, 2.109, t, 2, r, 0.94)
  }
  g.block(0, 0.25, -0.31, 10.5, 0.15, 0.8, 0.016, 0.78)
  for (const side of [-1, 1]) {
    g.block(side * 4.39, 0.169, -0.5935, 2.11, 1.04, 1.693, 0.016, 0.84)
    for (let i = 0; i < 9; i++) {
      const x = side * (3 - 0.25 * i)
      g.block(x, 0.345, -0.145, 0.23, 0.085, 0.23, 0.008, 0.88)
      g.turned(x, 0.43, -0.145, [
        [0, 0.112],
        [0.055, 0.11],
        [0.062, 0.078],
        [0.1, 0.071],
        [0.208, 0.108],
        [0.262, 0.11],
        [0.36, 0.08],
        [0.467, 0.048],
        [0.5, 0.06],
        [0.522, 0.075],
        [0.55, 0.074],
        [0.583, 0.11],
      ])
      g.block(x, 1.008, -0.145, 0.23, 0.068, 0.23, 0.008, 0.92)
    }
  }
  g.block(0, 0.34, -0.18, 1.68, 0.74, 0.48, 0.018, 0.84)
  g.block(0, 1.07, -0.16, 7, 0.143, 0.55, 0.018, 0.94)
}
export function portal(scene: T.Scene, scan: T.MeshStandardMaterial, additional?: (g: Masonry) => void) {
  const g = new Masonry()
  const root = new T.Group()
  root.position.set(-23.647, 0, centre)
  root.rotation.y = -Math.PI / 2
  scene.add(root)
  opening(g)
  cornice(g)
  additional?.(g)
  const mat = scan.clone()
  mat.vertexColors = true
  mat.color.setRGB(0.96, 0.95, 0.925)
  mat.normalScale.setScalar(0.42)
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localPosition;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPosition=position;',
      )
    s.fragmentShader =
      'varying vec3 localPosition;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.r;')
        .replace(
          '#include <map_fragment>',
          `
   vec3 p=localPosition;
   float stone=texture2D(map,vMapUv).g;
   float pores=texture2D(map,vMapUv*3.29).g;
   float wear=texture2D(map,vMapUv*vec2(.42,.21)).g;
   float drip=texture2D(map,vec2(p.x*.86+p.z*.53,p.y*.099)).r;
   float wash=texture2D(map,vMapUv*vec2(.63,.093)).g;
   float stain=smoothstep(.16,.5,drip*wash);
   diffuseColor.rgb*=clamp(.05+.71*stone+.35*pores+.27*wear+.28*stain,.27,1.);
   float level=floor((p.y+4.816)/.4056);
   float stagger=mod(level,2.);
   float side=step(abs(p.z),1.51)*step(2.76,abs(p.x))*step(abs(p.x),2.9)*step(p.y,-3.45);
   float joint=mix((abs(p.x)-4.915+.46*stagger)*.82,(-p.z-.61+.32*stagger)*1.15,side);
   float span=max(.001,fwidth(joint));
   float reveal=smoothstep(.0,.006+span,min(fract(joint),1.-fract(joint)));
   float edge=step(3.35,abs(p.x))*step(.174,p.z)+side;
   edge*=step(-4.816,p.y);
   float seam=1.-smoothstep(.003,.016,abs(abs(p.x)-4.906));
   diffuseColor.rgb*=1.+.19*seam*step(.21,p.z)*step(-5.91,p.y)*step(p.y,-4.816);
   diffuseColor.rgb*=1.+.43*(1.-reveal)*min(1.,.02/span)*edge*step(p.y,-.44); `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
   #include <lights_fragment_end>
   vec3 normalWorld=transformDirectionByInverseViewMatrix(geometryNormal,viewMatrix);
   // A pair of projected apertures. Keep one field through every block and the floor.
   float depth=max(0.,-p.z);
   float opp=max(0.,16.-depth);
   float h=clamp((-p.y-1.55)/4.4,0.,1.);
   float sky=min(1.,.033+1./(1.+depth*depth*.62)+.04/(1.+opp*opp*.46));
   float low=smoothstep(-5.95,-5.79,p.y);
   float beyond=max(0.,max(p.z,-16.-p.z));
   float floorShade=smoothstep(.0,.17,length(vec2(abs(p.x)-2.875,beyond)));
   float floorWeight=step(.87,normalWorld.y)*step(p.y,-5.93);
   float footShade=mix(low,floorShade,floorWeight);
   // At the reveals, the sky above the crown is hidden by the arch.
   float vault=smoothstep(.02,.55,depth)*(1.-smoothstep(1.,3.2,depth));
   float sideExposure=clamp(.08+1.22*h,0.,1.);
   float visibility=sky*(.36+.64*footShade)*mix(1.,sideExposure*sideExposure,vault);
   reflectedLight.indirectDiffuse*=visibility;
   reflectedLight.indirectSpecular*=visibility;
   // Ground bounce falls toward the ceiling and grows as the side turns to the paving.
   float groundBounce=clamp(.24-normalWorld.y*.31,0.,1.)*(.22+1.45*h);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.12+.53*abs(normalWorld.z))*groundBounce*visibility;
   float jamb=abs(normalWorld.z)*smoothstep(.1,.38,depth)*(1.-smoothstep(1.33,1.6,depth));
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*.45*jamb*smoothstep(.37,.67,h)*low;
   // Sky occultation under the projecting drip.
   vec3 local=localPosition;
   float run=.30+step(3.337,abs(local.x))*.224-local.z;
   float height=-.24-local.y;
   if(height>0. && local.z>-.08 && run>0.){
     float ledge=height/length(vec2(height,run));
     reflectedLight.indirectDiffuse*=.12+.88*ledge*ledge;
     reflectedLight.indirectSpecular*=ledge;
   }`,
        )
  }
  return g.finish(root, mat)
}
export function support(g: Masonry) {
  // Visible inner square support on the left. No inference about the hidden top.
  for (const [y, w, h] of [
    [0, 0.42, 0.1],
    [0.097, 0.38, 0.06],
    [0.154, 0.428, 0.035],
    [0.188, 0.326, 0.09],
    [0.274, 0.354, 0.048],
    [0.321, 0.227, 3.52],
  ])
    g.block(-2.75, -5.25 + y, -2.13, w, h, w, 0.007, y < 0.3 ? 0.47 : 0.058)
  g.block(-2.75, -6, -2.13, 0.425, 0.77, 0.43, 0.014, 0.125)
}
