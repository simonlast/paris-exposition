/**
 * GLSL for old gilding out of doors, twenty-five winters after the leaf was laid. In
 * A73764X it is a pale khaki in the sun, a little over half as bright as the sky, and
 * brown in the hollows and under the wings. In A73765X the shaded side still tells wet
 * leaf from dust: faces turned to the sky are grey, and undersides brown.
 *
 * `at` is the place in the world in metres, `open` how much sky the spot sees, `up` how
 * far it is turned upwards and `px` the width of a pixel in metres.
 */
export const agedMetal = `
  struct AgedMetal { vec3 colour; float metal, rough, relief; };
  float agedHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float agedNoise(vec3 p){
    vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    vec4 a=vec4(agedHash(i),agedHash(i+vec3(1,0,0)),agedHash(i+vec3(0,1,0)),agedHash(i+vec3(1,1,0)));
    vec4 b=vec4(agedHash(i+vec3(0,0,1)),agedHash(i+vec3(1,0,1)),agedHash(i+vec3(0,1,1)),agedHash(i+vec3(1,1,1)));
    vec4 c=mix(a,b,f.z); vec2 d=mix(c.xy,c.zw,f.y); return mix(d.x,d.y,f.x)-.5;
  }
  AgedMetal agedGilt(vec3 at,float open,float up,float px){
    // Turned off the axes, so that flat faces show stains and not squares.
    vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*at;
    float broad=agedNoise(q*1.7);
    float mid=agedNoise(q*7.)*(1.-smoothstep(.05,.14,px));
    float fine=agedNoise(q*29.)*(1.-smoothstep(.012,.034,px));
    float grit=agedNoise(q*131.)*(1.-smoothstep(.0026,.0076,px));
    // Rain washes the sides in threads.
    float run=(.6*agedNoise(at*vec3(11.,.8,11.)+broad)+.4*agedNoise(at*vec3(37.,2.1,37.)))*(1.-smoothstep(.01,.05,px));
    float side=1.-abs(up);
    // Where the leaf still lies bare, and where a dull film covers it.
    float leaf=smoothstep(.22,.78,.16+.5*open+.35*broad+.45*mid+.6*fine+.4*grit+1.6*side*run);
    // Dust settles on what faces the sky.
    float dust=.5*smoothstep(.15,1.,up+.6*mid+.4*fine+.3*broad)*smoothstep(.2,.7,open);
    // Soot stays where no rain comes: in the hollows and underneath.
    float soot=clamp(1.-smoothstep(.04,.46,open+.2*mid+.2*fine)+.3*smoothstep(-.1,-.9,up+.5*mid),0.,.85);
    AgedMetal m;
    m.colour=mix(vec3(.33,.262,.155),vec3(.72,.56,.31),leaf)*(1.+.3*grit+.16*fine);
    m.colour=mix(m.colour,vec3(.43,.36,.24),dust);
    m.colour=mix(m.colour,vec3(.082,.068,.046),soot);
    m.metal=mix(.4,.82,leaf)*(1.-.8*dust)*(1.-.7*soot);
    m.rough=clamp(mix(.62,.43,leaf)+.35*dust+.25*soot+.3*fine+.35*grit,.25,1.);
    m.relief=.004*mid+.0011*fine+.00022*grit;
    return m;
  }
`
/** GLSL that tilts `normal` by the slope of a height in metres, for a view-space normal. */
export const agedSlope = (height: string) => `{
  vec3 agedX=dFdx(-vViewPosition), agedY=dFdy(-vViewPosition);
  vec3 agedU=cross(agedY,normal), agedV=cross(normal,agedX);
  float agedDet=dot(agedX,agedU);
  normal=normalize(abs(agedDet)*normal-sign(agedDet)*(dFdx(${height})*agedU+dFdy(${height})*agedV));
}`
