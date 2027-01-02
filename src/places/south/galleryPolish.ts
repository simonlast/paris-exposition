// The street seen in the polished stone of Plumet's galleries. A45594S and
// A45595S show it plainly: the sunlit pavilions stand white in the lower part
// of every slab, the eave cuts them off in a straight dark line above, and the
// posts cross them as dark bars. A probe cannot hold that, so the shader finds
// what a reflected ray meets: posts, eave, ground, pavilions or sky.
import * as T from 'three'
import { scanGLSL } from '../../renderer/scans.ts'
import { east, line, pitch } from './towerSites.ts'
import { nancy } from './nancySites.ts'
import { roubaix } from './roubaixSites.ts'

const f = (v: number) => v.toFixed(4)
const body = /* glsl */ `
vec3 streetSeen = vec3(0.);
{
  vec3 toEye = (vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz;
  // At a glance a far picture swings with every wave of the polish and tears. A long look
  // along the stone averages them.
  vec3 flat_ = normalize(vNormal);
  vec3 n = (vec4(normalize(mix(flat_, normal, .55 * abs(dot(flat_, normalize(vViewPosition))))), 0.) * viewMatrix).xyz;
  vec3 p = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  float side = sign(p.x);
  // No two slabs were laid quite flat, so the picture breaks at the joints.
  float slab = fract(sin(floor(p.z / 1.06) * 12.9898) * 43758.5453) - .5;
  vec3 r = reflect(-toEye, normalize(n + vec3(0., .5, 1.) * slab * .009));
  float west = side < 0. ? 1. : 0.;
  p.x *= side; r.x *= side;
  if (r.x < -.05) {
    float grain = .002 + .06 * roughness * roughness + DUST;
    float line = mix(${f(line.east.post)}, ${f(-line.west.post)}, west);
    float open = 1.;
    // Posts, one a bay.
    float a = (p.x - line) / -r.x;
    if (a > .3) {
      float s = (p.z + r.z * a - mix(${f(line.east.start)}, ${f(line.west.start)}, west)) / ${f(pitch)};
      float d = abs(fract(s + .5) - .5) * ${f(pitch)};
      float w = grain * a + fwidth(s) * ${f(pitch / 2)};
      open *= mix(1., smoothstep(.18 - w, .18 + w, d), smoothstep(${f(pitch)}, 1., w));
    }
    // Under the eave everything above its lip is dark.
    a = (p.x - line + mix(${f(east.eave.fascia.out)}, .97, west)) / -r.x;
    if (a > 0.) {
      float y = p.y + r.y * a, w = grain * a + .5 * fwidth(y) + .01;
      float lip = mix(${f(east.eave.fascia.foot)}, 4.9, west);
      open *= 1. - smoothstep(lip - w, lip + w, y);
    }
    // Fronts across the walk, by their height at the place the ray arrives.
    a = (p.x - 32.1) / -r.x;
    float z = p.z + r.z * a, y = p.y + r.y * a, w = grain * a + .5 * fwidth(y) + .02;
    float o = abs(z - ${f(nancy.z)}), q = abs(z - ${f(roubaix.z)});
    float top = o < 25.3 ? (o < 8.64 && o > 4.9 ? 6.18 : o < 4.9 ? 7.98 : 4.7)
      : q < 8.2 ? (q < 3.35 ? 9. - q : 4.85) : 5.2;
    float built = 1. - smoothstep(top - w, top + w, y);
    float ground = 1. - smoothstep(-w, w, y);
    vec3 front = (viewMatrix * vec4(side, 0., 0., 0.)).xyz, up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
    vec3 lit = vec3(0.), floorLight = vec3(0.), aloft = vec3(0.);
    #if NUM_DIR_LIGHTS > 0
      // In the morning the gallery's own roof keeps the sun off the walk and off the
      // foot of the fronts across it (A45557S).
      vec3 d = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz;
      float climb = d.x * side > .02 ? d.y / (d.x * side) : 99.;
      float road = p.x + r.x * min(a, -p.y / min(r.y, -.001));
      lit += directionalLights[0].color * max(0., dot(front, directionalLights[0].direction))
        * smoothstep(-.3 - w, .3 + w, y + 6.1 * climb - 6.9);
      floorLight += .6 * directionalLights[0].color * max(0., d.y) * smoothstep(-.4, .4, (38.2 - road) * climb - 6.9);
    #endif
    #if NUM_HEMI_LIGHTS > 0
      // The plates show fronts in the shade shining almost as white as the sky. In the
      // sun they need no such help, and A45557S has only a dull sheen.
      vec3 side_ = getHemisphereLightIrradiance(hemisphereLights[0], front);
      lit += side_ * mix(4.6, 1., clamp(.5 * lit.g / max(side_.g, .01), 0., 1.));
      floorLight += getHemisphereLightIrradiance(hemisphereLights[0], up);
      aloft = getHemisphereLightIrradiance(hemisphereLights[0], up);
      // Low over the roofs the sky is pale.
      aloft = 1.7 * mix(aloft, vec3(dot(aloft, vec3(.3, .59, .11))) * vec3(1.02, 1., .97), .95);
    #endif
    // White walls all along but for the brick octagon, with hedges at their foot.
    vec3 stone = q < 8.2 ? vec3(.34, .30, .25) : z < 343. ? vec3(.3) : vec3(.8, .8, .8);
    // They are white in the plates, whatever colour the ground throws on them.
    lit = dot(lit, vec3(.3, .59, .11)) * vec3(1.02, 1., .97);
    // The line of shade under a cornice.
    stone *= 1. - .3 * smoothstep(-w, w, y - top + .95) * smoothstep(-w, w, top - .7 - y);
    float hedge = (1. - smoothstep(1.4 - w, 1.4 + w, y)) * step(1.9, o) * step(o, 20.);
    // Far away along the walk the hedge and the wall above it run into one tone.
    // Without this the pillars turned green under a strong morning sun.
    hedge = mix(hedge, .2 * step(1.9, o) * step(o, 20.), smoothstep(.25, 1., w));
    stone = mix(stone, vec3(.036, .037, .027), hedge);
    vec3 seen = mix(stone * lit, vec3(.34, .32, .29) * floorLight, ground) * RECIPROCAL_PI;
    float facing = clamp(dot(n, toEye), 0., 1.);
    // As much as wax gives back. Twice that much hid the specks of the pillars.
    // A45594S and A45595S show a clear mirror at a glance, with the eave as a sharp line.
    // In A45557S it is dimmer, so a quarter is lost to hand rubbing and dust.
    float glance = pow(1. - facing, 5.);
    float shine = POLISH + GLANCE * glance;
    // The foot of the wall carries the pale court as a soft lustre, in A46158S
    // plainly more than its bare Fresnel share: light that the slabs throw on it too.
    shine += .05 * plinth * (1. - smoothstep(.0, .16, glance));
    // A round arris turns away within a pixel and would draw a white thread.
    float bent = smoothstep(.12, .5, length(fwidth(n)));
    shine = mix(shine, .1, bent);
    reflectedLight.indirectSpecular *= 1. - .7 * bent;
    reflectedLight.indirectSpecular *= .12;
    // Between the fronts and the eave stands a strip of sky.
    streetSeen = mix(aloft * RECIPROCAL_PI, seen, built) * shine * open;
  }
  // A ray that turns inward meets the ceiling and the back wall, not the open sky.
  // Without this the pillars had a green skin, the trees seen through the wall.
  else reflectedLight.indirectSpecular = .3 * vec3(dot(reflectedLight.indirectSpecular, vec3(.3, .59, .11)));
}`

// The scan of real stone, set when the pictures are in (streetMaterials.ts).
export const polishScans: { value: T.Texture } = {
  value: new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1),
}
polishScans.value.needsUpdate = true

// What a photograph of a marble cannot give. It holds 3 mm to a pixel, taken
// through haze: this puts back the depth of a waxed slab, crisp grains between the
// blurred ones, a faint wave in the polish, dull crystals and dust at the foot.
const stone = /* glsl */ `
  vec3 polishAt = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  vec3 polishOut = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz);
  vec3 polishAlong = abs(polishOut.x) > abs(polishOut.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
  vec2 polishUv = vec2(dot(polishAt, polishAlong) + floor(polishAt.x) * .37, polishAt.y);
  // Two faces of a post show two cuts of the stone, not one folded round the corner.
  polishUv += polishAlong.z * vec2(5.3, .37);
  vec3 polishX = dFdx(polishAt), polishY = dFdy(polishAt);
  vec2 polishDx = vec2(dot(polishX, polishAlong), polishX.y), polishDy = vec2(dot(polishY, polishAlong), polishY.y);
  float polishPx = max(length(polishX), length(polishY));
  float polishNear = 1. - smoothstep(.003, .012, polishPx);
  vec4 grain = vec4(.5);
  if (polishNear > 0.) grain = scanStone(stoneScans, polishUv * 1.7, polishDx * 1.7, polishDy * 1.7);
  float plinth = 0.;
  float fleck = (grain.r * 2. - 1.) * polishNear;
  float smear = textureGrad(stoneScans, polishUv * vec2(.31, .17) + .4, polishDx * .31, polishDy * .17).a * 2. - 1.;
  float dust = (1. - smoothstep(.0, .22 + .16 * smear, polishAt.y - .1)) * .6;
  vec3 c = diffuseColor.rgb;
  float grey = dot(c, vec3(.3, .59, .11));
`
// The red breccia of posts and plinth. Broken pieces lie in a dark ground, thick in
// one place and thin in the next; each piece has its own tone from brown to cream, and
// a few white threads run through both. `bias` moves the balance, by the plate's picture
// where there is one.
const breccia = /* glsl */ `
vec3 breccia(vec2 at, vec2 dx, vec2 dy, float bias, float fleck, float smear, float white) {
  vec4 a = textureGrad(stoneScans, at * .9 + .31, dx * .9, dy * .9);
  vec4 b = textureGrad(stoneScans, at * .37 + .77, dx * .37, dy * .37);
  vec4 d = textureGrad(stoneScans, at * .21 + .13, dx * .21, dy * .21);
  float v = .62 * a.r + .38 * b.r + .30 * (d.a - .5) + bias + .07 * fleck;
  // From a few metres off the scan is averaged and its pieces drown in one tone. A45557S
  // still shows bright specks on a dark ground there, and A46158S that the ground is red brown, so the spread is given back.
  float off = smoothstep(.0055, .013, min(length(dx), length(dy)));
  v = .46 + (v - .46 - .02 * off) * (1. + .9 * off);
  float soft = max(.055, .75 * fwidth(v));
  float piece = smoothstep(.46 - soft, .46 + soft, v);
  // The heart of a large piece is paler than its rim.
  float heart = smoothstep(.46, .74, v);
  float tone = clamp(.5 + 1.5 * (b.g - .5) + 1.2 * (d.a - .5) + .5 * heart - .25, 0., 1.);
  vec3 ground = mix(vec3(.014, .006, .005), vec3(.108, .048, .036), clamp(.42 + 1.1 * (b.b - .5) + .9 * smear + .25 * fleck, 0., 1.));
  vec3 pale = mix(vec3(.205, .125, .100), vec3(.47, .39, .33), tone) * (1. + .16 * fleck);
  vec3 c = mix(ground, pale, piece * (.72 + .28 * heart));
  // Specks as white as the threads lie in the dark ground, a centimetre or two long.
  c = mix(c, mix(vec3(.115, .062, .050), vec3(.43, .36, .32), smoothstep(.44, .72, v)), white * off);
  float thread = smoothstep(.66, .80, a.r) * (1. - piece * .6);
  return mix(c, vec3(.46, .40, .345), .55 * thread);
}`
// The posts have a picture of their own stone, lifted from A45594S and A45595S. It has every tone
// from a brown ground through dim pieces to a few near white: cut into two, it looked like
// camouflage. The scan breaks up what the picture blurs at 3 mm to a pixel.
const pillar = /* glsl */ `
vec3 pillar(vec2 at, vec2 dx, vec2 dy, float grey, float fleck, float smear) {
  vec4 a = textureGrad(stoneScans, at * .9 + .31, dx * .9, dy * .9);
  vec4 b = textureGrad(stoneScans, at * .37 + .77, dx * .37, dy * .37);
  float t = (grey - .135) / .36 + .81 * (a.r - .5) + .49 * (b.r - .5) + .12 * fleck;
  vec3 ground = mix(vec3(.044, .019, .012), vec3(.170, .082, .054), clamp(.45 + 1.1 * (b.b - .5) + .9 * smear + .25 * fleck, 0., 1.));
  vec3 c = mix(ground, vec3(.220, .138, .112), smoothstep(0., .5, t));
  return mix(c, vec3(.46, .405, .38), smoothstep(.4, 1.05, t));
}`
export function mirrorStreet(material: T.MeshStandardMaterial, kind: 'wall' | 'red post' | 'grey post') {
  material.onBeforeCompile = (s) => {
    s.uniforms.stoneScans = polishScans
    s.fragmentShader =
      `#define POLISH ${kind === 'red post' ? '.042' : '.034'}\n#define GLANCE ${kind === 'wall' ? '.75' : '.955'}\n#define DUST ${kind === 'wall' ? '.003' : '0.'}\nuniform sampler2D stoneScans;\n` +
      scanGLSL +
      '\n' +
      (kind === 'red post' ? pillar : breccia) +
      '\n' +
      s.fragmentShader
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + body)
        // Added last. The traced light of the porch would dim and tint it: it stands for
        // what a mirror meets where nobody has worked out the picture in it.
        .replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\nreflectedLight.indirectSpecular += streetSeen;',
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          ${stone}
          ${
            kind === 'red post'
              ? 'c = pillar(polishUv, polishDx, polishDy, grey, fleck, smear);'
              : kind === 'wall'
                ? // The eastern marbles get back the depth of a waxed slab. The plinth
                  // is a quiet grey red beside the wall (A46158S), not orange.
                  `if (polishAt.x > 0.) {
            // Grey green and grey, not brown: A45557S has as much blue as red in this wall. The
            // plate it was lifted from lay in warm evening shade.
            c = mix(vec3(1.02, 1., .90) * grey, c, .75);
            c = max(vec3(.004), c * smoothstep(-.2, .45, grey));
            // The plinth and the frieze are the stone of the posts (A46158S): the panel
            // named rose in galleryAtlas.json. Its specks are thresholds, crisp from close by.
            float low = plinth = step(.8755, vMapUv.x) * step(vMapUv.x, .9252) * step(.33464, vMapUv.y) * step(vMapUv.y, .6472);
            // Laid from the scan by its place, so no slab repeats another.
            if (low > 0.) c = breccia(polishUv * .8 + floor(polishAt.z / 2.12) * 1.7, polishDx * .8, polishDy * .8, .02, fleck, smear, .2);
            // The pale breccia is quiet in A46158S: the lift from the plate had its veins too strong.
            float quiet = step(.48828, vMapUv.x) * step(vMapUv.x, .58594) * step(.33464, vMapUv.y) * step(vMapUv.y, .64714);
            c = mix(c, c * .42 + vec3(.142, .135, .115), quiet);
            // The mottled panels round the last window: grey brown patches on a pale ground.
            float spots = step(vMapUv.x, .4436) * step(.2705, vMapUv.y) * step(vMapUv.y, .3297);
            c = mix(c, mix(vec3(.150, .112, .080), vec3(.36, .31, .24), smoothstep(.16, .40, grey + .12 * fleck)), spots);
          }
          c *= 1. + .20 * fleck;`
                : 'c *= 1. + .20 * fleck;'
          }
          c *= 1. + .10 * smear;
          // The foot of the wall is wiped with the floor and keeps its polish (A46158S).
          dust *= 1. - .75 * plinth;
          diffuseColor.rgb = mix(c, vec3(.27, .24, .20), .30 * dust);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + .07 * smear + .10 * abs(fleck) + .28 * dust, .08, 1.);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            // A slab rubbed by hand is never a mirror: a slope of a few in a thousand.
            vec2 q = polishUv * .21, gx = polishDx * .21, gy = polishDy * .21;
            float h = textureGrad(stoneScans, q, gx, gy).a;
            vec2 rise = vec2(textureGrad(stoneScans, q + vec2(.008, 0.), gx, gy).a, textureGrad(stoneScans, q + vec2(0., .008), gx, gy).a) - h;
            normal = normalize(normal - mat3(viewMatrix) * (polishAlong * rise.x + vec3(0., rise.y, 0.)) * .10 * (1. - smoothstep(.006, .02, polishPx)));
          }`,
        )
  }
  material.customProgramCacheKey = () => 'gallery-polish ' + kind
  return material
}
