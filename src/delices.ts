import * as T from 'three'
import { picture } from './paintings.ts'
// A73765X. Paint on the actual hull panels. Three wavy lines between
// square stops above both the plain port bays and the floral section.
export function delicesFinish(base: T.MeshStandardMaterial) {
  const mat = base.clone()
  // The real flowers, copied from the plate by tools/barge.py. One repeat is
  // three windows, 6 m, so the picture runs on along the whole side.
  const flowers = picture('delices', 0x5d4338)
  flowers.wrapS = T.RepeatWrapping
  mat.color.setScalar(0.73)
  mat.userData.albedo = [0.34, 0.31, 0.27]
  mat.onBeforeCompile = (s) => {
    s.uniforms.flowers = { value: flowers }
    s.vertexShader =
      'attribute float finish; varying vec3 hull;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      // Seen from the river the pattern also reads from left to right.
      hull=vec3(position.z<0.?-position.x:position.x,position.y,finish);
    `,
      )
    s.fragmentShader =
      'uniform sampler2D flowers; varying vec3 hull;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=hull.xy;
      float span=max(.001,length(fwidth(p)));
      float t=mod(p.x,2.)-1.;
      // Read outside the branches, where the picture's sharpness level is defined.
      vec3 paint=texture2D(flowers,vec2((p.x+2.15)/6.,(p.y-.58)/1.741)).rgb;
      vec3 ink=vec3(.048,.052,.051);
      if(hull.z>.5){
        diffuseColor.rgb*=hull.z<1.5?vec3(.88,.814,.687):hull.z<2.5?vec3(.087,.117,.122):vec3(.03,.03,.023);
      }else if(p.y>2.5){
        float dy=abs(p.y-2.672);
        float f=.22-abs(t);
        float phase=(abs(t)-.2)*13.744;
        float y=p.y-2.672+.017*sin(phase);
        float dist=min(abs(y),abs(abs(y)-.067));
        float aa=max(.002,.55*fwidth(y));
        float dark=1.-smoothstep(.011-aa,.011+aa,dist);
        dark=mix(dark,.32,smoothstep(.024,.076,span));
        dark=mix(dark,1.,smoothstep(.124-aa,.124+aa,dy));
        dark=mix(dark,1.-smoothstep(.025-aa,.025+aa,f),smoothstep(-aa,aa,f));
        diffuseColor.rgb*=mix(vec3(.82,.77,.71),ink,dark);
      }else{
        // The picture spans 0.58 to 2.32 m. A dark green moulding covers the
        // strip between it and the rail.
        vec3 color=paint;
        float a=max(.003,.5*fwidth(p.y));
        color=mix(color,vec3(.06,.082,.068),smoothstep(2.318-a,2.318+a,p.y));
        diffuseColor.rgb*=color;
      }
    `,
      )
  }
  return mat
}
