import * as T from 'three'
import { keyCasting } from './keyCasting.ts'
import access from './keyAccess.json' with { type: 'json' }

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
        '#include <begin_vertex>\ncastingSite=position;keySky=exposure;',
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
        float surface=.29*stain+.206*mottle+.155*grain;
        // Age and wear vary slowly. Preserve coloured reflections
        // from polished raised metal, approaching bronze in sheltered cuts.
        float wear=smoothstep(.18,.87,keySky+.52*mottle);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.094,.112,.10),.19*(1.-wear)*(1.-gilt));
        diffuseColor.rgb*=1.+surface*mix(1.14,.82,gilt);
        // The exposed foil returns more yellow and red than
        // oxidised edges, especially at the raised edges.
        diffuseColor.rgb=mix(diffuseColor.rgb,
          min(vec3(.97,.79,.395),diffuseColor.rgb*mix(vec3(1.07,1.15,1.18),vec3(1.39,1.55,1.68),wear)),gilt);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(mix(.436,.255,gilt)+.43*surface+.112*(1.-wear),.148,.8);
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor=mix(.674+.162*wear,.977,gilt);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        // At a distance the fine slopes collapse into the wider lobe.
        vec3 micro=vec3(mottle,grain,stain)*.085+vec3(grain,stain,mottle)*.043;
        normal=normalize(normal+mat3(viewMatrix)*micro*(1.+gilt*.4));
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
