// The street seen in the polished stone of Plumet's galleries. A45594S and
// A45595S show it plainly: the sunlit pavilions stand white in the lower part
// of every slab, the eave cuts them off in a straight dark line above, and the
// posts cross them as dark bars. A probe cannot hold that, so the shader finds
// what a reflected ray meets: posts, eave, ground, pavilions or sky.
import type * as T from 'three'
import { east, line, pitch } from './towerSites.ts'
import { nancy } from './nancySites.ts'
import { roubaix } from './roubaixSites.ts'

const f = (v: number) => v.toFixed(4)
const body = /* glsl */ `
{
  vec3 toEye = (vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz;
  vec3 n = (vec4(normal, 0.) * viewMatrix).xyz;
  vec3 p = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  float side = sign(p.x);
  // No two slabs were laid quite flat, so the picture breaks at the joints.
  float slab = fract(sin(floor(p.z / 1.06) * 12.9898) * 43758.5453) - .5;
  vec3 r = reflect(-toEye, normalize(n + vec3(0., .5, 1.) * slab * .009));
  float west = side < 0. ? 1. : 0.;
  p.x *= side; r.x *= side;
  if (r.x < -.05) {
    float grain = .002 + .06 * roughness * roughness;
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
    vec3 lit = vec3(0.), floorLight = vec3(0.);
    #if NUM_DIR_LIGHTS > 0
      lit += directionalLights[0].color * max(0., dot(front, directionalLights[0].direction));
      floorLight += .6 * directionalLights[0].color * max(0., dot(up, directionalLights[0].direction));
    #endif
    #if NUM_HEMI_LIGHTS > 0
      // The plates show fronts in the shade shining almost as white as the sky.
      lit += 3.4 * getHemisphereLightIrradiance(hemisphereLights[0], front);
      floorLight += getHemisphereLightIrradiance(hemisphereLights[0], up);
    #endif
    // White walls all along but for the brick octagon, with hedges at their foot.
    vec3 stone = q < 8.2 ? vec3(.5, .42, .33) : z < 343. ? vec3(.3) : vec3(.8, .8, .77);
    // They are white in the plates, whatever colour the ground throws on them.
    lit = mix(lit, vec3(dot(lit, vec3(.3, .59, .11))), .75);
    // The line of shade under a cornice.
    stone *= 1. - .3 * smoothstep(-w, w, y - top + .95) * smoothstep(-w, w, top - .7 - y);
    float hedge = (1. - smoothstep(1.4 - w, 1.4 + w, y)) * step(1.9, o) * step(o, 20.);
    stone = mix(stone, vec3(.07, .09, .04), hedge);
    vec3 seen = mix(1.4 * stone * lit, vec3(.34, .32, .29) * floorLight, ground) * RECIPROCAL_PI;
    float facing = clamp(dot(n, toEye), 0., 1.);
    // A little above bare stone: these slabs were waxed.
    float shine = .08 + .92 * pow(1. - facing, 3.);
    reflectedLight.indirectSpecular *= mix(.12, 1. - built, open);
    reflectedLight.indirectSpecular += seen * shine * built * open;
  }
}`

export function mirrorStreet(material: T.MeshStandardMaterial, deepen = true) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n' + body,
    )
    if (!deepen) return
    // The plates were taken through haze and glare off the stone itself, so the
    // eastern marbles get back the depth which a wet or waxed slab shows.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      if (cameraPosition.x - (vec4(vViewPosition, 0.) * viewMatrix).x > 0.) {
        vec3 c = diffuseColor.rgb;
        float grey = dot(c, vec3(.3, .59, .11));
        diffuseColor.rgb = max(vec3(.004), c * vec3(1.03, 1., .97) * smoothstep(-.2, .45, grey));
      }`,
    )
  }
  material.customProgramCacheKey = () => 'gallery-polish' + deepen
  return material
}
