// Amber cathedral glass with a hexagonal wire mesh cast into it, as in the
// hoods of the Diamantaires. A47092S shows the frieze through the leaves, gold
// where they stand against the light and taupe where they catch it. The uv is
// in metres across the leaf. Leaves far off the chart (v below -50) are plain
// window glass, which only adds its gleam.
import * as T from 'three'

export const surface = 'cathedral glass'
// Across the flats of a cell, measured on A47092S.
const cell = 0.155

export function cathedralGlass() {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.2,
    envMapIntensity: 1.1,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  m.customProgramCacheKey = () => surface
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 leaf;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nleaf=uv;')
    s.fragmentShader =
      'varying vec2 leaf;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `bool plain=leaf.y<-50.;
           vec2 q=leaf/${cell};
           const vec2 grid=vec2(1.7320508,1.);
           vec4 at=floor(vec4(q,q-grid*.5)/grid.xyxy)+.5;
           vec4 to=vec4(q-at.xy*grid,q-(at.zw+.5)*grid);
           vec2 near=abs(dot(to.xy,to.xy)<dot(to.zw,to.zw)?to.xy:to.zw);
           float gap=(.5-max(near.y,dot(near,vec2(.8660254,.5))))*${cell};
           float soft=max(.0008,.7*(fwidth(leaf.x)+fwidth(leaf.y)));
           // A strand three millimetres either side, thinned once it is finer than a pixel.
           float wire=plain?0.:(1.-smoothstep(.003,.003+soft,gap))*min(1.,.006/soft+.25);
           // Rolled glass is thicker in places.
           float body=.5+.25*sin(leaf.x*9.+2.*sin(leaf.y*7.))+.25*sin(leaf.y*13.+leaf.x*5.);
           diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.28*body),vec3(.62,.59,.5),wire);
           diffuseColor.a=plain?.05:mix(.4+.12*body,.95,wire);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
           if(!plain){
             float fine=1.-smoothstep(.004,.02,soft);
             normal=normalize(normal+fine*.05*vec3(sin(leaf.x*140.+3.*sin(leaf.y*90.)),sin(leaf.y*155.+3.*sin(leaf.x*70.)),0.));
           }`,
        )
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
           #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
             // Sky from behind comes through the leaf.
             if(!plain) reflectedLight.indirectDiffuse+=(1.-wire)*BRDF_Lambert(diffuseColor.rgb*vec3(1.,.93,.66))*getIBLIrradiance(-geometryNormal);
           #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float gleam=min(1.,dot(totalSpecular,vec3(.3,.5,.2)));
           float cover=diffuseColor.a+(1.-diffuseColor.a)*gleam;
           outgoingLight=(totalDiffuse*diffuseColor.a+totalSpecular)/max(cover,.02);
           diffuseColor.a=cover;
           #include <opaque_fragment>`,
        )
  }
  return m
}

// The leaves let about half the sun through. Dropping every other texel of
// their shadow does that once the shadow is filtered. Clear panes cast none.
export function paleShadow() {
  const m = new T.MeshDepthMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float chart;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchart=uv.y;')
    s.fragmentShader =
      'varying float chart;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        'if(chart<-50.||mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;\n#include <map_fragment>',
      )
  }
  return m
}
