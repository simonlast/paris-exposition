import * as T from 'three'
// A73765X. Paint on the actual hull panels. Three wavy lines between
// square stops above both the plain port bays and the floral section.
export function delicesFinish(base: T.MeshStandardMaterial) {
  const mat = base.clone()
  mat.color.setScalar(0.73)
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float finish; varying vec3 hull;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      hull=vec3(position.xy,finish);
    `,
      )
    s.fragmentShader =
      'varying vec3 hull;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=hull.xy;
      float span=max(.001,length(fwidth(p)));
      float t=mod(p.x,2.)-1.;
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
        // A73765X x300–1210. Large concentric blooms straddle the
        // alternate uprights. Narrow, pale petals interrupt the discs.
        vec2 q=vec2(mod(p.x-1.,4.)-2.,p.y-2.08);
        float a=max(.004,.44*span);
        vec3 ground=vec3(.325,.174,.178);
        vec3 color=ground;
        for(int i=0;i<2;i++){
          vec2 b=i==0?q-vec2(.18,.04):vec2(mod(p.x-3.,4.)-2.,p.y-.84);
          float r=length(b);
          color=mix(color,vec3(.084,.028,.019),1.-smoothstep(.555-a,.555+a,r));
          color=mix(color,vec3(.33,.088,.026),1.-smoothstep(.436-a,.436+a,r));
          color=mix(color,vec3(.636,.367,.061),1.-smoothstep(.255-a,.255+a,r));
          color=mix(color,ink,1.-smoothstep(.088-a,.088+a,r));
        }
        // A smaller head grazes the upper edge. Green leaves break
        // the ground in the low strip over the window shoulders.
        vec2 pk=vec2(mod(p.x-2.38,4.)-2.,p.y-2.31);
        float r=length(pk);
        color=mix(color,mix(vec3(.58,.32,.065),vec3(.236,.056,.018),smoothstep(.18,.33,r)),1.-smoothstep(.44-a,.44+a,r));
        color=mix(color,ink,1.-smoothstep(.07-a,.07+a,r));
        vec2 g=q+vec2(1.21,-.09);
        float leaf=abs(g.y+.15*g.x)+.18*abs(g.x)+.26*g.x*g.x;
        vec2 petal=vec2(q.x+.075,q.y+.51);
        vec2 lobes=vec2(abs(petal.x)-.135-.27*petal.y,petal.y*.56);
        color=mix(color,vec3(.236,.115,.166),1.-smoothstep(.169-a,.169+a,length(lobes)));
        color=mix(color,vec3(.104,.19,.096),1.-smoothstep(.125-a,.125+a,leaf));
        for(int i=0;i<2;i++){
           vec2 b=i==0?q-vec2(-.03,-.875):vec2(mod(p.x-3.42,4.)-2.,p.y-2.066);
           float stem=abs(b.x-.11*b.y);
           if(b.y<0.) color=mix(color,ink,1.-smoothstep(.02-a,.02+a,stem));
           vec2 l=vec2(b.x-.075,b.y+.262);
           float blade=abs(l.x-.58*l.y)+.12*abs(l.y)+.59*l.y*l.y;
           color=mix(color,vec3(.012,.029,.02),1.-smoothstep(.054-a,.054+a,blade));
           vec2 d=vec2(b.x+.19*b.y,b.y*1.27);
           float angle=atan(d.y,d.x+.00001);
           float sharp=cos(19.*angle+1.2*sin(4.*angle));
           float star=length(d)+.072*sharp*(1.-smoothstep(.018,.08,span));
           color=mix(color,vec3(.85,.79,.72),1.-smoothstep(.198-a,.198+a,star));
           color=mix(color,ink,1.-smoothstep(.083-a,.083+a,length(d)));
        }
        diffuseColor.rgb*=color;
      }
    `,
      )
  }
  return mat
}
