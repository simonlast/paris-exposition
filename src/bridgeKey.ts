import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import type { Gilding } from './gilding.ts'
import { seineFrame } from './bridgeSurvey.ts'
import { keyCasting } from './keyCasting.ts'
import access from './keyAccess.json' with { type: 'json' }
import { siteOf } from './renderer/site.ts'

export function bridgeKey(scene: T.Scene, includeShip = true) {
  const g = keyCasting(includeShip)
  const bytes = atob(access.exposure)
  const count = g.attributes.position.count
  if ((includeShip && bytes.length !== count) || count > bytes.length)
    throw Error('Stale key visibility')
  const visibility = new Uint8Array(count)
  for (let i = 0; i < count; i++) visibility[i] = bytes.charCodeAt(i)
  g.setAttribute('exposure', new T.BufferAttribute(visibility, 1, true))
  const material = new T.MeshStandardMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    const common = 'varying vec3 castingSite; centroid varying float keySky;\n'
    shader.vertexShader =
      common +
      'attribute float exposure;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${siteOf('castingSite')}keySky=exposure;`,
      )
    shader.fragmentShader =
      common +
      `
      float keyHash(vec2 a){
        vec3 h=fract(a.xyx*.1031);
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float keyNoise(vec2 a){
        vec2 i=floor(a),u=fract(a);
        u=u*u*(3.-2.*u);
        return mix(mix(keyHash(i),keyHash(i+vec2(1,0)),u.x),
          mix(keyHash(i+vec2(0,1)),keyHash(i+1.),u.x),u.y)-.5;
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 mark=castingSite.zy+vec2(.673,.234)*castingSite.x;
        vec2 px=fwidth(mark);
        float footprint=max(px.x,px.y);
        float stain=keyNoise(8.*mark)*(1.-smoothstep(.04,.16,footprint));
        float mottle=keyNoise(37.*mark)*(1.-smoothstep(.012,.046,footprint));
        float grain=keyNoise(171.*mark)*(1.-smoothstep(.002,.009,footprint));
        float gilt=step(vColor.b*2.3,vColor.r);
        float surface=.265*stain+.19*mottle+.21*grain;
        float hollow=1.-smoothstep(.08,.77,keySky);
        // Age and wear vary slowly. Preserve coloured reflections
        // from polished raised metal, approaching bronze in sheltered cuts.
        float wear=smoothstep(.18,.87,keySky+.52*mottle);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.054,.049),(.24+.2*mottle)*(1.-wear)*(1.-gilt));
        diffuseColor.rgb*=1.+surface*mix(1.14,.82,gilt);
        // The exposed foil returns more yellow and red than
        // oxidised edges, especially at the raised edges.
        diffuseColor.rgb=mix(diffuseColor.rgb,
          min(vec3(.966,.724,.33),diffuseColor.rgb*mix(vec3(1.01,.91,.86),vec3(1.34,1.35,1.49),wear)),gilt);
        // Approximate thin oxide in the recesses and bright raised metal.
        // The bronze holds broad polished patches on exposed planes.
        float exposed=smoothstep(.36,.96,keySky+stain*.48+mottle*.32);
        vec3 patina=vec3(.063,.073,.068);
        vec3 metal=mix(patina,vec3(.318,.249,.19),exposed);
        diffuseColor.rgb=mix(mix(diffuseColor.rgb*vec3(.81,.79,.78),metal,.55)*
          (1.+surface*1.7),diffuseColor.rgb,gilt)*(1.-hollow*vec3(.31,.37,.39));
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(mix(.45,.175,gilt)+.44*surface+.22*(1.-wear),.113,.8);
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor=mix(.48+.41*exposed,.957,gilt);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        // At a distance the fine slopes collapse into the wider lobe.
        vec3 micro=vec3(mottle,grain,stain)*.1+vec3(grain,stain,mottle)*.065;
        normal=normalize(normal+mat3(viewMatrix)*micro*(1.+gilt*.55));
        // The pendant's shallow beading follows the physical dome. Fade
        // both angular and radial relief as the marks become subpixel.
        vec2 boss=castingSite.zy-vec2(2.18,.043);
        float radius=length(boss),depth=-castingSite.x-20.468;
        vec3 screen=fwidth(castingSite);
        if(radius>.038&&radius<.18&&depth>0.&&depth<.157){
          float arc=atan(radius,depth);
          float pixel=max(length(screen),.00001);
          float cut=(1.-smoothstep(.18,.58,pixel*max(3.82/radius,27.)));
          vec2 a=boss/radius;
          vec2 wave=vec2(24.*atan(boss.y,boss.x),31.*arc);
          vec2 slope=sin(wave)*(.54+.46*cos(wave.yx));
          vec3 across=vec3(0.,a.x,-a.y);
          vec3 down=vec3(sin(arc),a.yx*cos(arc));
          float edge=smoothstep(.038,.055,radius)*smoothstep(.0,.018,depth);
          normal=normalize(normal+mat3(viewMatrix)*(across*slope.x+down*slope.y)*cut*edge*.34*(1.-smoothstep(.146,.159,radius)));
        }
      `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse*=keySky;
        reflectedLight.indirectSpecular*=computeSpecularOcclusion(
          saturate(dot(geometryNormal,geometryViewDir)),keySky,material.roughness);
      `,
        )
  }
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Paris · downstream cartouche'
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

// The central shield uses world metres. Its flanking allegories share the
// finish, but use normalized coordinates in the downstream survey frame.
export function attachAllegories(scene: T.Scene, material: T.Material, figures: Gilding['nymphs']) {
  const { main, reduced } = figures
  // The packer places the torches and fillets first and checks this boundary.
  // Keep the same pigment values used for the galley and the surround.
  const count = main.attributes.position.count
  const colors = new T.Uint8BufferAttribute(new Uint8Array(count * 3), 3, true)
  const bronze = new T.Color(0x453e3d),
    gold = new T.Color(0xddaf56)
  for (let i = 0; i < count; i++) {
    const tone = i < 1351 ? gold : bronze
    colors.setXYZ(i, tone.r, tone.g, tone.b)
  }
  for (const g of [main, reduced]) {
    g.setAttribute('color', colors)
    const mesh = new T.Mesh(g, material)
    mesh.name = 'Paris · Nymphes de la Seine'
    mesh.position.copy(seineFrame)
    mesh.scale.setScalar(seineFrame.scale)
    mesh.layers.set(g === main ? closeCity : reflectedCity)
    mesh.castShadow = g === main
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}
