import * as T from 'three'

// World metres keep the grains and polish consistent along bends, between
// neighbouring stones and across independently batched sections of the site.
export function mineral(
  mat: T.MeshStandardMaterial,
  grain: T.Texture,
  wearMap: T.Texture,
  gutterX: number,
  kind: 'road' | 'walk' | 'edge' | 'bank',
) {
  const road = kind === 'road',
    bank = kind === 'bank',
    edge = kind === 'edge'
  const cast = bank || edge
  mat.color.set(road ? 0x9d9285 : edge ? 0xc1b6a5 : bank ? 0xdad2c0 : 0xc9c0ae)
  mat.vertexColors = !cast
  mat.roughness = road ? 0.67 : bank ? 0.87 : edge ? 1.2 : 0.96
  mat.normalScale.setScalar(road ? 1.26 : edge ? 1.61 : bank ? 0.63 : 1.45)
  mat.aoMapIntensity = 0.72
  mat.customProgramCacheKey = () => kind
  mat.onBeforeCompile = (s) => {
    s.uniforms.aggregate = { value: grain }
    s.uniforms.wearMap = { value: wearMap }
    s.vertexShader =
      'varying vec3 surfacePoint;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
     #include <uv_vertex>
     surfacePoint=(modelMatrix*${cast ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz;
     vec2 metres=surfacePoint.xz*vec2(1.,-1.)${cast ? '+surfacePoint.y*vec2(.73,.47)' : ''};
     ${edge ? 'surfacePoint.y=position.y;' : ''}
     vMapUv=metres/${road || bank ? '4.04' : edge ? '1.42' : '3.'};
     vNormalMapUv=vMapUv; vRoughnessMapUv=vMapUv; vAoMapUv=vMapUv;
   `,
      )
    s.fragmentShader =
      'uniform sampler2D aggregate,wearMap; varying vec3 surfacePoint;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     float base=texture2D(map,vMapUv).g;
     vec2 pt=${cast ? 'vMapUv*2.14' : 'surfacePoint.xz'};
     float scuff=texture2D(wearMap,pt*.273).r;
     float soil=texture2D(wearMap,pt*1.09+vec2(.119,.81)).r;
     float wear=texture2D(aggregate,mat2(.079,.041,-.041,.079)*pt).g;
     float chips=texture2D(aggregate,vMapUv*1.87).g;
     float broad=texture2D(aggregate,pt*vec2(.195,.072)+.31).g;
     float patina=clamp((wear-.216)*2.1+(broad-.216)*1.6+(.213-scuff)*.55+(.213-soil)*.44,-.34,.31);
     float lime=${road || bank ? '(base-.216)*2.15' : '(base-.094)*8.2'};
     float grain=(chips-.216)*${road ? '1.69' : '1.15'};
     float gutter=${road ? `1.-smoothstep(.0,.18+abs(patina),abs(abs(pt.x)-${gutterX.toFixed(4)}))` : '0.'};
     float tone=clamp(1.+lime+grain+patina,.28,1.86);
     ${edge ? `tone*=mix(.45,1.06,smoothstep(.027,.15+patina*.04,surfacePoint.y));` : ''}
     diffuseColor.rgb*=tone*(1.-(.52+.16*scuff)*gutter);
     diffuseColor.rgb+=vec3(.049,.027,.003)*patina;
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+.41*patina+.2*grain-.09*gutter,.35,1.);
   `,
        )
  }
  return mat
}
